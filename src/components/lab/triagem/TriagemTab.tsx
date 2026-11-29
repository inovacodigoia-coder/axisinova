import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AlertTriangle, ScanBarcode, Scissors } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/context/AuthContext'
import { useCompanyContext } from '@/context/CompanyContext'
import { useTriagemPermissions } from '@/hooks/useTriagem'
import { useMotivosColeta } from '@/hooks/useMotivosColeta'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { materialPorNome, useMateriaisTubos } from '@/lib/tubos'
import { tubosDoPedido } from '@/lib/soroteca'
import {
  avisoEstabilidade, corDestino, destinosDoTubo, fmtDataHora, horasEstabilidade, idadeTexto, ordenarFila,
  pctEstabilidade, precisaAliquota, tempoDesde, tipoCondicao,
} from '@/lib/triagemMalote'
import { bip, erroTexto, resolverTubo } from './MalotesTab'

const db = supabase as any
type Resultado = 'aceito' | 'aceito_ressalva' | 'rejeitado'

export function TriagemTab() {
  const { activeOrigin } = useCompanyContext()
  const { user } = useAuth()
  const companyId: string | undefined = (user as any)?.companyId || activeOrigin?.company_id
  const tubosStore = useMateriaisTubos(companyId)
  const qc = useQueryClient()
  const [unidade, setUnidade] = useState<string>(activeOrigin?.id || '')
  const [codigo, setCodigo] = useState('')
  const [cartao, setCartao] = useState<any>(null)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { if (!unidade && activeOrigin?.id) setUnidade(activeOrigin.id) }, [activeOrigin?.id, unidade])

  const fila = useQuery({
    queryKey: ['triagem-fila', companyId, unidade, tubosStore.carregado],
    enabled: !!companyId && !!unidade,
    queryFn: async () => {
      const desde = new Date(Date.now() - 3 * 86_400_000).toISOString()
      const [o, c, ms, tt] = await Promise.all([
        db.from('origins').select('id,name,papel_laboratorio,laboratorio_destino_id').eq('company_id', companyId).order('name'),
        db.from('triagem_condicao_transporte').select('id,nome').eq('company_id', companyId),
        db.from('triagem_malote').select('id,numero,condicao_id').eq('company_id', companyId).eq('destino_id', unidade).in('status', ['recebido', 'recebido_divergencia']).limit(500),
        db.from('triagem_tubo').select('codigo_alfanumerico').eq('company_id', companyId).gte('triado_em', new Date(Date.now() - 30 * 86_400_000).toISOString()).limit(5000),
      ])
      const triados = new Set((tt.data || []).map((x: any) => x.codigo_alfanumerico))
      const mIds = (ms.data || []).map((m: any) => m.id)
      const { data: mt } = mIds.length ? await db.from('triagem_malote_tubo').select('*').in('malote_id', mIds).eq('status', 'recebido') : { data: [] }
      const condNome = (id: string) => (c.data || []).find((x: any) => x.id === id)?.nome
      const itens: any[] = []
      const vistos = new Set<string>()
      for (const t of mt || []) {
        if (triados.has(t.codigo_alfanumerico) || vistos.has(t.codigo_alfanumerico)) continue
        vistos.add(t.codigo_alfanumerico)
        const mal = (ms.data || []).find((m: any) => m.id === t.malote_id)
        const mat = materialPorNome(t.dados?.material)
        itens.push({ hash: t.codigo_alfanumerico, codigo: t.codigo_amostra, paciente: t.dados?.paciente, exames: (t.dados?.exames || []).join(', '),
          origem: `Malote Nº ${mal?.numero}`, coletadoEm: t.coletado_em, urgente: false,
          pctEstab: pctEstabilidade(t.coletado_em, horasEstabilidade(tipoCondicao(condNome(mal?.condicao_id)), mat, [])) })
      }
      // Sem transporte: tubos coletados no próprio laboratório (últimos 3 dias)
      const labs = (o.data || []).filter((x: any) => x.id === unidade && (x.papel_laboratorio || !x.laboratorio_destino_id)).map((x: any) => x.id)
      if (labs.length) {
        const { data: ped } = await db.from('attendance_orders').select('id,order_number,protocol,empresa_seq,lab_guides,patient_name,is_urgent')
          .eq('company_id', companyId).in('origin_id', labs).gte('created_at', desde).not('status', 'in', '(deleted,cancelled)').order('created_at').order('id').limit(1000)
        for (const p of ped || []) {
          const prot = p.order_number || p.protocol
          for (const t of tubosDoPedido({ protocolo: prot, empresa_seq: p.empresa_seq, lab_guides: p.lab_guides || [], resultados: {}, guardados: [] } as any)) {
            if (!t.coletado || triados.has(t.hash) || vistos.has(t.hash)) continue
            vistos.add(t.hash)
            const r = resolverTubo({ lab_guides: p.lab_guides, protocolo: prot, empresa_seq: p.empresa_seq, tubo_indice: t.indice })
            const mat = materialPorNome(r?.material)
            itens.push({ hash: t.hash, codigo: t.codigo, paciente: p.patient_name, exames: t.examesNomes.join(', '), origem: 'Sem transporte',
              coletadoEm: r?.coletadoEm, urgente: !!p.is_urgent, pctEstab: pctEstabilidade(r?.coletadoEm || null, horasEstabilidade('ambiente', mat, [])) })
          }
        }
      }
      return { origens: o.data || [], condicoes: c.data || [], itens: ordenarFila(itens) }
    },
  })

  const abrir = async (c: string) => {
    if (!c.trim()) return
    const { data: l, error } = await db.rpc('triagem_malote_localizar', { p_codigo: c.trim() })
    setCodigo('')
    if (error) { bip(false); toast.error(erroTexto(error)); return }
    if (!l) { bip(false); toast.error(`Código não encontrado: ${c.trim().toUpperCase()}`); return }
    const r = resolverTubo(l)
    if (!r) { bip(false); toast.error('Tubo não encontrado no pedido'); return }
    const [{ data: ja }, { data: mt }, { data: ex }] = await Promise.all([
      db.from('triagem_tubo').select('resultado,triado_por_nome,triado_em').eq('codigo_alfanumerico', r.tubo.hash).maybeSingle(),
      db.from('triagem_malote_tubo').select('malote_id,status,triagem_malote(numero,condicao_id)').eq('codigo_alfanumerico', r.tubo.hash).eq('status', 'recebido').order('recebido_em', { ascending: false }).limit(1),
      r.tubo.exameIds.length ? db.from('exams').select('estab_ambiente_h,estab_refrigerado_h,estab_congelado_h').in('id', r.tubo.exameIds) : Promise.resolve({ data: [] }),
    ])
    const recMal = mt?.[0]?.triagem_malote
    const condicao = recMal ? (fila.data?.condicoes || []).find((x: any) => x.id === recMal.condicao_id) : null
    const mat = materialPorNome(r.material)
    const tipo = condicao ? tipoCondicao(condicao.nome) : 'ambiente'
    const horas = horasEstabilidade(tipo, mat, ex || [])
    const avisos: string[] = []
    if (mat?.condicao_transporte_id && condicao && mat.condicao_transporte_id !== condicao.id) {
      const pedida = (fila.data?.condicoes || []).find((x: any) => x.id === mat.condicao_transporte_id)?.nome
      avisos.push(`Material pede ${String(pedida || 'outra condição').toUpperCase()}; veio ${String(condicao.nome).toUpperCase()}`)
    }
    if (r.exames.some((e: any) => e?.cancelled === true)) avisos.push('Há exame já cancelado neste tubo')
    if (ja) avisos.push(`Tubo já triado em ${fmtDataHora(ja.triado_em)} por ${ja.triado_por_nome}`)
    if (!mt?.length && !(l.papel_laboratorio || !l.laboratorio_destino_id)) avisos.push('Tubo ainda não recebido em malote: receba o malote primeiro')
    bip(!ja)
    setCartao({ l, r, horas, condicao, avisos, ja, estab: avisoEstabilidade(r.coletadoEm, horas) || 'ok', pct: pctEstabilidade(r.coletadoEm, horas),
      destinos: destinosDoTubo(r.exames), origem: recMal ? `Malote Nº ${recMal.numero}` : 'Sem transporte' })
  }

  const fechado = () => { setCartao(null); void qc.invalidateQueries({ queryKey: ['triagem-fila'] }); setTimeout(() => ref.current?.focus(), 50) }

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[220px] space-y-1"><Label>Laboratório</Label>
          <Select value={unidade} onValueChange={setUnidade}><SelectTrigger><SelectValue placeholder="Escolha" /></SelectTrigger>
            <SelectContent>{(fila.data?.origens || []).filter((o: any) => o.papel_laboratorio).map((o: any) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}</SelectContent></Select></div>
        <div className="flex-1 space-y-1"><Label htmlFor="bip-triagem">Bipe o tubo</Label>
          <div className="flex gap-2"><ScanBarcode className="mt-2 h-5 w-5 text-muted-foreground" />
            <Input id="bip-triagem" ref={ref} autoFocus value={codigo} onChange={e => setCodigo(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void abrir(codigo) } }} /></div></div>
      </Card>
      <Card className="overflow-x-auto">
        <p className="px-4 pt-4 text-sm font-semibold">Fila da triagem ({fila.data?.itens.length ?? '…'})</p>
        <table className="w-full text-sm"><thead className="text-left text-xs uppercase text-muted-foreground">
          <tr><th className="p-3">Tubo</th><th className="p-3">Paciente</th><th className="p-3">Exames</th><th className="p-3">Chegou por</th><th className="p-3">Desde a coleta</th><th className="p-3">Estabilidade</th></tr></thead>
          <tbody>{(fila.data?.itens || []).map((i: any) => (
            <tr key={i.hash} className="cursor-pointer border-t hover:bg-muted/30" onClick={() => void abrir(i.hash)}>
              <td className="p-3 font-mono">{i.hash}{i.urgente && <Badge className="ml-2" variant="destructive">Urgente</Badge>}<div className="text-xs text-muted-foreground">{i.codigo}</div></td>
              <td className="p-3">{i.paciente}</td><td className="p-3">{i.exames}</td><td className="p-3">{i.origem}</td><td className="p-3">{tempoDesde(i.coletadoEm)}</td>
              <td className="p-3">{i.pctEstab == null ? '—' : <span className={i.pctEstab > 1 ? 'text-destructive' : i.pctEstab > 0.8 ? 'text-amber-600' : 'text-emerald-600'}>{Math.round(i.pctEstab * 100)}%</span>}</td>
            </tr>))}
            {!fila.data?.itens.length && <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">{fila.isLoading ? 'Carregando…' : 'Nenhum tubo aguardando triagem.'}</td></tr>}
          </tbody></table>
      </Card>
      {cartao && <CartaoTriagem c={cartao} onClose={fechado} />}
    </div>
  )
}

function CartaoTriagem({ c, onClose }: { c: any; onClose: () => void }) {
  const { has } = useTriagemPermissions()
  const { motivos } = useMotivosColeta('triagem')
  const [modo, setModo] = useState<null | 'rejeitado' | 'aceito_ressalva' | 'vencida'>(null)
  const [motivo, setMotivo] = useState('')
  const [just, setJust] = useState('')
  const [salvando, setSalvando] = useState(false)
  const lista = useMemo(() => motivos.filter(m => m.tipo === (modo === 'rejeitado' ? 'rejeitar' : 'ressalva')), [motivos, modo])
  const cor = c.estab === 'vermelho' ? 'bg-destructive' : c.estab === 'amarelo' ? 'bg-amber-500' : 'bg-emerald-600'

  const gravar = async (resultado: Resultado) => {
    setSalvando(true)
    const { error } = await db.rpc('triagem_triar', { p_order: c.l.order_id, p_tubo: c.l.tubo_indice, p_resultado: resultado,
      p_motivo: resultado === 'aceito' ? null : motivo || null, p_justificativa: just,
      p_destinos: c.destinos, p_exame_ids: c.r.tubo.exameIds, p_estabilidade: c.estab })
    setSalvando(false)
    if (error) { bip(false); toast.error(erroTexto(error)); return }
    bip(true)
    toast.success(resultado === 'aceito' ? 'Tubo triado.' : resultado === 'rejeitado' ? 'Rejeição registrada.' : 'Aceito com ressalva.')
    onClose()
  }
  const aceitar = () => { if (c.estab === 'vermelho') { setModo('vencida'); return } void gravar('aceito') }

  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-3xl" onKeyDown={e => { if (e.key === 'Enter' && !modo && !c.ja && !salvando && (e.target as HTMLElement).tagName !== 'BUTTON') { e.preventDefault(); aceitar() } }}>
        <DialogHeader><DialogTitle>{c.l.paciente} {idadeTexto(c.l.nascimento) && <span className="text-sm font-normal text-muted-foreground">· {idadeTexto(c.l.nascimento)}</span>}
          {c.l.urgente && <Badge className="ml-2" variant="destructive">Urgente</Badge>}</DialogTitle></DialogHeader>
        <p className="font-mono text-sm">{c.r.tubo.hash} · {c.r.tubo.codigo} · {c.origem}</p>
        <p className="text-sm"><b>Exames:</b> {c.r.tubo.examesNomes.join(', ')} · <b>Material:</b> {c.r.material} · <b>Coleta:</b> {fmtDataHora(c.r.coletadoEm)}</p>
        <div className="flex flex-wrap gap-2">{c.destinos.map((d: any) => (
          <span key={d.chave} className="rounded-lg px-4 py-3 text-2xl font-bold text-white" style={{ background: corDestino(d.chave) }}>{d.nome}</span>))}</div>
        {precisaAliquota(c.destinos) && <p className="flex items-center gap-2 text-sm font-semibold text-amber-700"><Scissors className="h-4 w-4" />Precisa alíquota</p>}
        <div className="flex items-center gap-3">
          <span className={`rounded-md px-3 py-1 text-sm font-semibold text-white ${cor}`}>{c.pct == null ? 'Sem estabilidade cadastrada' : `${Math.round(c.pct * 100)}% da estabilidade`}</span>
          <span className="text-sm text-muted-foreground">{tempoDesde(c.r.coletadoEm)} desde a coleta{c.horas ? ` · estável por ${c.horas} h` : ''}{c.condicao ? ` (${c.condicao.nome})` : ''}</span></div>
        {c.avisos.map((a: string) => <p key={a} className="flex items-center gap-2 rounded-md bg-amber-100 p-2 text-sm text-amber-800"><AlertTriangle className="h-4 w-4" />{a}</p>)}

        {modo === 'vencida' && <p className="rounded-md bg-destructive/10 p-2 text-sm font-semibold text-destructive">Estabilidade vencida. Rejeitar ou aceitar com ressalva?</p>}
        {(modo === 'rejeitado' || modo === 'aceito_ressalva') && (
          <div className="space-y-2">
            <Label>Motivo *</Label>
            <Select value={motivo} onValueChange={setMotivo}><SelectTrigger><SelectValue placeholder="Escolha" /></SelectTrigger>
              <SelectContent>{lista.map(m => <SelectItem key={m.id} value={m.id}>{m.descricao}</SelectItem>)}</SelectContent></Select>
            {!lista.length && <p className="text-xs text-destructive">Nenhum motivo ativo com "Aparece em: Triagem Lab".</p>}
            <Label htmlFor="just-tri">Justificativa{modo === 'aceito_ressalva' ? ' *' : ''}</Label>
            <Textarea id="just-tri" value={just} onChange={e => setJust(e.target.value)} />
          </div>
        )}
        <DialogFooter className="flex-wrap gap-2">
          {(modo === 'rejeitado' || modo === 'aceito_ressalva') ? <>
            <Button variant="outline" onClick={() => { setModo(null); setMotivo('') }}>Voltar</Button>
            <Button disabled={salvando || !motivo} onClick={() => void gravar(modo)}>{modo === 'rejeitado' ? 'Confirmar rejeição' : 'Confirmar ressalva'}</Button>
          </> : <>
            <Button variant="outline" size="lg" disabled={!!c.ja || !has('triagem.rejeitar')} onClick={() => setModo('rejeitado')}>Rejeitar</Button>
            <Button variant="outline" size="lg" disabled={!!c.ja || !has('triagem.ressalva')} onClick={() => setModo('aceito_ressalva')}>Aceitar com ressalva</Button>
            {modo !== 'vencida' && <Button size="lg" disabled={!!c.ja || salvando} onClick={aceitar}>Aceitar (Enter)</Button>}
          </>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
