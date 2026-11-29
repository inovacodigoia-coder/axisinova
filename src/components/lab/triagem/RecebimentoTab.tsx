import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AlertTriangle, CheckCircle2, PackageOpen, ScanBarcode } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/context/AuthContext'
import { useCompanyContext } from '@/context/CompanyContext'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useMateriaisTubos } from '@/lib/tubos'
import { STATUS_MALOTE, atrasado, fmtDataHora, previsaoChegada, temperaturaForaDaFaixa } from '@/lib/triagemMalote'
import { bip, erroTexto, resolverTubo } from './MalotesTab'

const db = supabase as any

export function RecebimentoTab() {
  const { activeOrigin } = useCompanyContext()
  const { user } = useAuth()
  const companyId: string | undefined = (user as any)?.companyId || activeOrigin?.company_id
  useMateriaisTubos(companyId)
  const qc = useQueryClient()
  const [unidade, setUnidade] = useState<string>(activeOrigin?.id || '')
  const [codigo, setCodigo] = useState('')
  const [aberto, setAberto] = useState<string | null>(null)
  useEffect(() => { if (!unidade && activeOrigin?.id) setUnidade(activeOrigin.id) }, [activeOrigin?.id, unidade])

  const q = useQuery({
    queryKey: ['triagem-receber', companyId, unidade],
    enabled: !!companyId && !!unidade,
    queryFn: async () => {
      const [o, c, r, m] = await Promise.all([
        db.from('origins').select('id,name,papel_laboratorio').eq('company_id', companyId).order('name'),
        db.from('triagem_condicao_transporte').select('id,nome,temp_min,temp_max,cor').eq('company_id', companyId),
        db.from('triagem_rota').select('id,nome,transito_max_min').eq('company_id', companyId),
        db.from('triagem_malote').select('*').eq('company_id', companyId).eq('destino_id', unidade)
          .or('status.eq.em_transito,and(status.eq.recebido,conferencia_fechada_em.is.null)').order('despachado_em').limit(300),
      ])
      const ids = (m.data || []).map((x: any) => x.id)
      const { data: t } = ids.length ? await db.from('triagem_malote_tubo').select('*').in('malote_id', ids) : { data: [] }
      return { origens: o.data || [], condicoes: c.data || [], rotas: r.data || [], malotes: m.data || [], tubos: t || [] }
    },
  })
  const d = q.data
  const nome = (id: string) => d?.origens.find((x: any) => x.id === id)?.name || '—'
  const recarregar = () => void qc.invalidateQueries({ queryKey: ['triagem-receber'] })
  const malote = d?.malotes.find((m: any) => m.id === aberto) || null

  const biparMalote = () => {
    const n = Number(codigo.trim().toUpperCase().replace(/^MAL/, ''))
    const m = d?.malotes.find((x: any) => x.numero === n)
    if (!m) { bip(false); toast.error(`Malote ${codigo.trim()} não está a caminho desta unidade.`); setCodigo(''); return }
    bip(true); setCodigo(''); setAberto(m.id)
  }

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[220px] space-y-1"><Label>Laboratório que recebe</Label>
          <Select value={unidade} onValueChange={setUnidade}><SelectTrigger><SelectValue placeholder="Escolha" /></SelectTrigger>
            <SelectContent>{(d?.origens || []).filter((o: any) => o.papel_laboratorio).map((o: any) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}</SelectContent></Select></div>
        <div className="flex-1 space-y-1"><Label htmlFor="bip-malote">Bipe o código do malote</Label>
          <div className="flex gap-2"><ScanBarcode className="mt-2 h-5 w-5 text-muted-foreground" />
            <Input id="bip-malote" autoFocus value={codigo} onChange={e => setCodigo(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); biparMalote() } }} /></div></div>
      </Card>
      <Card className="overflow-x-auto">
        <p className="px-4 pt-4 text-sm font-semibold">A caminho</p>
        <table className="w-full text-sm"><thead className="text-left text-xs uppercase text-muted-foreground">
          <tr><th className="p-3">Nº</th><th className="p-3">Origem</th><th className="p-3">Rota</th><th className="p-3">Despachado às</th><th className="p-3">Previsão</th><th className="p-3">Tubos</th><th className="p-3">Status</th></tr></thead>
          <tbody>{(d?.malotes || []).map((m: any) => {
            const rota = d.rotas.find((r: any) => r.id === m.rota_id)
            const prev = previsaoChegada(m.despachado_em, rota?.transito_max_min)
            const atr = m.status === 'em_transito' && atrasado(prev)
            return (
              <tr key={m.id} className={`cursor-pointer border-t hover:bg-muted/30 ${atr ? 'text-destructive' : ''}`} onClick={() => setAberto(m.id)}>
                <td className="p-3 font-semibold">{m.numero}</td><td className="p-3">{nome(m.origem_id)}</td><td className="p-3">{rota?.nome || 'Avulso'}</td>
                <td className="p-3">{fmtDataHora(m.despachado_em)}</td><td className="p-3">{prev ? fmtDataHora(prev.toISOString()) : '—'}{atr && ' · ATRASADO'}</td>
                <td className="p-3">{d.tubos.filter((t: any) => t.malote_id === m.id && (t.ativo || t.fora_do_malote)).length}</td>
                <td className="p-3"><Badge variant="outline">{m.status === 'recebido' ? 'Em conferência' : STATUS_MALOTE[m.status as keyof typeof STATUS_MALOTE]}</Badge></td>
              </tr>)
          })}
            {!d?.malotes.length && <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">{q.isLoading ? 'Carregando…' : 'Nenhum malote a caminho.'}</td></tr>}
          </tbody></table>
      </Card>
      {malote && <ChegadaDialog malote={malote} tubos={d.tubos.filter((t: any) => t.malote_id === malote.id)}
        condicao={d.condicoes.find((c: any) => c.id === malote.condicao_id)} rota={d.rotas.find((r: any) => r.id === malote.rota_id)}
        origem={nome(malote.origem_id)} onClose={() => setAberto(null)} onMudou={recarregar} />}
    </div>
  )
}

function ChegadaDialog({ malote: m, tubos, condicao, rota, origem, onClose, onMudou }: any) {
  const [lacre, setLacre] = useState('')
  const [temp, setTemp] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null)
  const [sobra, setSobra] = useState<any>(null)
  const ref = useRef<HTMLInputElement>(null)
  const conferindo = m.status === 'recebido' && !m.conferencia_fechada_em
  useEffect(() => { if (conferindo) ref.current?.focus() }, [conferindo, tubos.length])
  const t = Number(temp.replace(',', '.'))
  const tempFora = temp !== '' && !Number.isNaN(t) && condicao && temperaturaForaDaFaixa(t, condicao)
  const transito = m.despachado_em ? Math.floor((Date.now() - new Date(m.despachado_em).getTime()) / 60_000) : null
  const excedido = rota?.transito_max_min && transito != null && transito > rota.transito_max_min
  const esperados = tubos.filter((x: any) => !x.fora_do_malote && (x.ativo || x.status === 'faltante' || x.status === 'recebido'))
  const sobras = tubos.filter((x: any) => x.fora_do_malote)
  const recebidos = esperados.filter((x: any) => x.status === 'recebido').length

  const receber = async () => {
    if (!lacre) { toast.error('Informe a situação do lacre.'); return }
    if (temp === '' || Number.isNaN(t)) { toast.error('Informe a temperatura na chegada (°C).'); return }
    setSalvando(true)
    const { data, error } = await db.rpc('triagem_malote_receber', { p_malote: m.id, p_lacre: lacre, p_temp: t })
    setSalvando(false)
    if (error) { toast.error(erroTexto(error)); return }
    const nc: string[] = data?.nao_conformidades || []
    if (nc.length) toast.warning(`Malote recebido com não conformidade: ${nc.join('; ')}.`)
    else toast.success('Malote recebido. Confira os tubos.')
    onMudou()
  }

  const falha = (texto: string) => { bip(false); setMsg({ ok: false, texto }); setCodigo('') }
  const biparTubo = async () => {
    const c = codigo.trim(); if (!c) return
    const { data: l, error } = await db.rpc('triagem_malote_localizar', { p_codigo: c })
    if (error) return falha(erroTexto(error))
    if (!l) return falha(`Código não encontrado: ${c.toUpperCase()}`)
    const { data: r, error: e2 } = await db.rpc('triagem_conferir_tubo', { p_malote: m.id, p_order: l.order_id, p_tubo: l.tubo_indice })
    if (e2) return falha(erroTexto(e2))
    if (r.situacao === 'recebido') { bip(true); setMsg({ ok: true, texto: `${r.hash} recebido` }); setCodigo(''); onMudou(); return }
    if (r.situacao === 'ja_recebido') return falha(`${r.hash} já foi recebido`)
    if (r.situacao === 'outro_malote') return falha(`Atenção: ${r.hash} é do malote Nº ${r.numero} (${STATUS_MALOTE[r.status as keyof typeof STATUS_MALOTE] || r.status})`)
    bip(false); setCodigo(''); setSobra({ l, hash: r.hash })
  }
  const incluirSobra = async () => {
    const { l } = sobra; setSobra(null)
    const rt = resolverTubo(l)
    const { error } = await db.rpc('triagem_conferir_incluir_sobra', { p_malote: m.id, p_order: l.order_id, p_tubo: l.tubo_indice,
      p_dados: { paciente: l.paciente, exames: rt?.tubo.examesNomes || [], material: rt?.material, bancada: rt?.tubo.bancadaNome }, p_coletado_em: rt?.coletadoEm || null })
    if (error) return falha(erroTexto(error))
    toast.success('Incluído como "Recebido fora do malote".'); onMudou()
  }
  const fechar = async () => {
    const { data, error } = await db.rpc('triagem_conferencia_fechar', { p_malote: m.id })
    if (error) { toast.error(erroTexto(error)); return }
    if (data.faltantes || data.sobras) toast.warning(`Conferência fechada com divergência: ${data.faltantes} faltante(s), ${data.sobras} fora do malote. A unidade de origem foi avisada.`)
    else toast.success('Conferência fechada sem divergência.')
    onMudou(); onClose()
  }

  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><PackageOpen className="h-5 w-5" />Malote Nº {m.numero} · {origem} · {condicao?.nome}</DialogTitle></DialogHeader>
        {m.status === 'em_transito' && (
          <div className="space-y-3">
            <div className="space-y-1"><Label>Lacre *</Label>
              <Select value={lacre} onValueChange={setLacre}><SelectTrigger><SelectValue placeholder="Escolha" /></SelectTrigger>
                <SelectContent><SelectItem value="integro">Íntegro</SelectItem><SelectItem value="violado">Violado</SelectItem><SelectItem value="sem_lacre">Sem lacre</SelectItem></SelectContent></Select>
              {m.lacre && <p className="text-xs text-muted-foreground">Lacre informado na saída: {m.lacre}</p>}</div>
            <div className="space-y-1"><Label htmlFor="temp-cheg">Temperatura na chegada (°C) *</Label><Input id="temp-cheg" inputMode="decimal" value={temp} onChange={e => setTemp(e.target.value)} />
              {condicao && <p className="text-xs text-muted-foreground">Faixa de {condicao.nome}: {condicao.temp_min ?? '…'} a {condicao.temp_max ?? '…'} °C</p>}</div>
            <p className="text-sm">Tempo de trânsito: <b>{transito ?? '—'} min</b>{rota?.transito_max_min ? ` (máximo ${rota.transito_max_min} min)` : ''}</p>
            {(lacre === 'violado' || tempFora || excedido) && <div className="space-y-1 rounded-md bg-destructive/10 p-2 text-sm text-destructive">
              {lacre === 'violado' && <p className="flex items-center gap-1"><AlertTriangle className="h-4 w-4" />Não conformidade: Lacre violado</p>}
              {tempFora && <p className="flex items-center gap-1"><AlertTriangle className="h-4 w-4" />Não conformidade: Temperatura de transporte fora da faixa</p>}
              {excedido && <p className="flex items-center gap-1"><AlertTriangle className="h-4 w-4" />Não conformidade: Tempo de transporte excedido</p>}</div>}
            <DialogFooter><Button variant="outline" onClick={onClose}>Voltar</Button><Button disabled={salvando} onClick={receber}>Confirmar chegada</Button></DialogFooter>
          </div>
        )}
        {conferindo && (
          <div className="space-y-3">
            {m.nao_conformidades?.length > 0 && <p className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">Não conformidades: {m.nao_conformidades.join('; ')}</p>}
            <p className="text-sm">Recebido por {m.recebido_por_nome} em {fmtDataHora(m.recebido_em)} · {recebidos} de {esperados.length} tubos conferidos</p>
            <div className="flex gap-2"><ScanBarcode className="mt-2 h-5 w-5 text-muted-foreground" />
              <Input aria-label="Bipe cada tubo" ref={ref} value={codigo} onChange={e => setCodigo(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void biparTubo() } }} /></div>
            {msg && <p className={`text-sm font-medium ${msg.ok ? 'text-emerald-600' : 'text-destructive'}`}>{msg.texto}</p>}
            <table className="w-full text-sm"><thead className="text-left text-xs uppercase text-muted-foreground"><tr><th className="p-2">Tubo</th><th className="p-2">Paciente</th><th className="p-2">Exames</th><th className="p-2">Situação</th></tr></thead>
              <tbody>{[...esperados, ...sobras].map((x: any) => (
                <tr key={x.id} className="border-t"><td className="p-2 font-mono">{x.codigo_alfanumerico}<div className="text-xs text-muted-foreground">{x.codigo_amostra}</div></td>
                  <td className="p-2">{x.dados?.paciente}</td><td className="p-2">{(x.dados?.exames || []).join(', ')}</td>
                  <td className="p-2">{x.status === 'recebido' ? <span className="inline-flex items-center gap-1 text-emerald-600"><CheckCircle2 className="h-4 w-4" />{x.fora_do_malote ? 'Recebido fora do malote' : 'Recebido'}</span> : 'Aguardando bipe'}</td></tr>))}
              </tbody></table>
            <DialogFooter><Button onClick={fechar}>Fechar conferência</Button></DialogFooter>
          </div>
        )}
        {sobra && (
          <Dialog open onOpenChange={o => !o && setSobra(null)}>
            <DialogContent><DialogHeader><DialogTitle>Tubo não estava no malote</DialogTitle></DialogHeader>
              <p className="text-sm">{sobra.hash} · {sobra.l.paciente} ({sobra.l.origin_name}). Incluir como "Recebido fora do malote" ou separar?</p>
              <DialogFooter><Button variant="outline" onClick={() => setSobra(null)}>Separar</Button><Button onClick={() => void incluirSobra()}>Incluir</Button></DialogFooter>
            </DialogContent></Dialog>
        )}
      </DialogContent>
    </Dialog>
  )
}
