import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AlertTriangle, Package, Plus, Printer, Truck, Lock, Unlock, X, ScanBarcode, FileText } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'
import { useCompanyContext } from '@/context/CompanyContext'
import { useAuth } from '@/context/AuthContext'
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
  STATUS_MALOTE, STATUS_TUBO, avisoEstabilidade, fmtDataHora, horasEstabilidade, imprimirEtiquetaMalote,
  proximaSaida, temperaturaForaDaFaixa, tempoDesde, tipoCondicao, type Condicao, type StatusMalote,
} from '@/lib/triagemMalote'

const db = supabase as any
interface OrigemT { id: string; name: string; papel_laboratorio: boolean; laboratorio_destino_id: string | null }
interface Rota { id: string; nome: string; origem_ids: string[]; destino_id: string; horarios: string[]; dias_semana: number[]; transportador: string | null; transito_max_min: number }
interface TuboRow { id: string; malote_id: string; codigo_amostra: string; codigo_alfanumerico: string; status: string; ativo: boolean; dados: any; coletado_em: string | null; aviso: string | null; incluido_por_nome: string | null; incluido_em: string; removido_por_nome: string | null; removido_em: string | null }
interface Malote { id: string; numero: number; origem_id: string; destino_id: string; rota_id: string | null; saida_prevista: string | null; condicao_id: string; lacre: string | null; status: StatusMalote; transportador: string | null; temp_saida: number | null; temp_saida_fora_faixa: boolean; temp_saida_justificativa: string | null; fechado_por_nome: string | null; fechado_em: string | null; despachado_em: string | null; created_at: string }

export function bip(ok: boolean) {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    const o = ctx.createOscillator(); const g = ctx.createGain()
    o.frequency.value = ok ? 880 : 220; o.type = ok ? 'sine' : 'square'
    g.gain.value = 0.15; o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + (ok ? 0.12 : 0.35))
  } catch { /* sem som */ }
}
export const erroTexto = (e: any) => String(e?.message || e || 'Não foi possível concluir.').replace(/^.*?ERROR:\s*/, '')

/** Dados do tubo para exibir/gravar: exames, material, coleta e bancada, na mesma ordem das etiquetas. */
export function resolverTubo(l: any) {
  const exams: any[] = (l.lab_guides || []).flatMap((g: any) => g?.exams || [])
  const tubos = tubosDoPedido({ protocolo: l.protocolo, empresa_seq: l.empresa_seq, lab_guides: l.lab_guides, resultados: {}, guardados: [] } as any)
  const t = tubos[l.tubo_indice - 1]
  if (!t) return null
  const doTubo = exams.filter(e => t.exameIds.includes(String(e?.examId ?? e?.id ?? '')))
  const coletas = doTubo.map(e => e?.collectedAt).filter(Boolean).map((x: string) => new Date(x).getTime()).filter(n => !Number.isNaN(n))
  return {
    tubo: t, exames: doTubo,
    material: String(doTubo[0]?.material || t.nome || ''),
    coletadoEm: coletas.length ? new Date(Math.min(...coletas)).toISOString() : null,
  }
}

export function MalotesTab() {
  const { activeOrigin } = useCompanyContext()
  const { user } = useAuth()
  const companyId: string | undefined = (user as any)?.companyId || activeOrigin?.company_id
  useMateriaisTubos(companyId)
  const qc = useQueryClient()
  const [unidade, setUnidade] = useState<string>(activeOrigin?.id || '')
  const [fStatus, setFStatus] = useState<string>('ativos')
  const [fRota, setFRota] = useState<string>('todas')
  const [fData, setFData] = useState<string>('')
  const [aberto, setAberto] = useState<string | null>(null)
  const [novo, setNovo] = useState(false)
  const [verPendentes, setVerPendentes] = useState(false)
  useEffect(() => { if (!unidade && activeOrigin?.id) setUnidade(activeOrigin.id) }, [activeOrigin?.id, unidade])

  const cad = useQuery({
    queryKey: ['triagem-cadastros', companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const [o, c, r] = await Promise.all([
        db.from('origins').select('id,name,papel_laboratorio,laboratorio_destino_id').eq('company_id', companyId).order('name'),
        db.from('triagem_condicao_transporte').select('id,nome,temp_min,temp_max,cor').eq('company_id', companyId).eq('ativo', true).order('ordem'),
        db.from('triagem_rota').select('id,nome,origem_ids,destino_id,horarios,dias_semana,transportador,transito_max_min').eq('company_id', companyId).eq('ativo', true).order('nome'),
      ])
      return { origens: (o.data || []) as OrigemT[], condicoes: (c.data || []) as Condicao[], rotas: (r.data || []) as Rota[] }
    },
  })
  const origens = cad.data?.origens || []; const condicoes = cad.data?.condicoes || []; const rotas = cad.data?.rotas || []
  const nomeOrigem = (id: string | null) => origens.find(o => o.id === id)?.name || '—'

  const malotes = useQuery({
    queryKey: ['triagem-malotes', companyId, unidade],
    enabled: !!companyId && !!unidade,
    queryFn: async () => {
      const { data, error } = await db.from('triagem_malote').select('*').eq('company_id', companyId).eq('origem_id', unidade)
        .order('created_at', { ascending: false }).order('id').limit(300)
      if (error) throw error
      const ms = (data || []) as Malote[]
      const ids = ms.map(m => m.id)
      const tubos: TuboRow[] = []
      for (let i = 0; i < ids.length; i += 100) {
        const { data: t } = await db.from('triagem_malote_tubo').select('*').in('malote_id', ids.slice(i, i + 100))
        tubos.push(...(t || []))
      }
      return { malotes: ms, tubos }
    },
  })

  // Tubos coletados nesta unidade, com destino fora dela, ainda sem malote (últimos 7 dias)
  const pendentes = useQuery({
    queryKey: ['triagem-pendentes', companyId, unidade],
    enabled: !!companyId && !!unidade,
    queryFn: async () => {
      const desde = new Date(Date.now() - 7 * 86_400_000).toISOString()
      const { data, error } = await db.from('attendance_orders').select('id,order_number,protocol,empresa_seq,lab_guides,patient_name,created_at')
        .eq('company_id', companyId).eq('origin_id', unidade).gte('created_at', desde).not('status', 'in', '(deleted,cancelled)')
        .order('created_at', { ascending: false }).order('id').limit(1000)
      if (error) throw error
      const { data: ativos } = await db.from('triagem_malote_tubo').select('codigo_alfanumerico').eq('company_id', companyId).eq('ativo', true).limit(5000)
      const dentro = new Set((ativos || []).map((a: any) => a.codigo_alfanumerico))
      const lista: { codigo: string; hash: string; paciente: string; exames: string; coletadoEm: string | null }[] = []
      for (const o of data || []) {
        const ts = tubosDoPedido({ protocolo: o.order_number || o.protocol, empresa_seq: o.empresa_seq, lab_guides: o.lab_guides || [], resultados: {}, guardados: [] } as any)
        for (const t of ts) {
          if (!t.coletado || dentro.has(t.hash)) continue
          const r = resolverTubo({ lab_guides: o.lab_guides, protocolo: o.order_number || o.protocol, empresa_seq: o.empresa_seq, tubo_indice: t.indice })
          lista.push({ codigo: t.codigo, hash: t.hash, paciente: o.patient_name || '', exames: t.examesNomes.join(', '), coletadoEm: r?.coletadoEm || null })
        }
      }
      return lista
    },
  })

  const origemAtual = origens.find(o => o.id === unidade)
  const semTransporte = !!origemAtual && (!origemAtual.laboratorio_destino_id || origemAtual.laboratorio_destino_id === origemAtual.id)
  const recarregar = () => { void qc.invalidateQueries({ queryKey: ['triagem-malotes'] }); void qc.invalidateQueries({ queryKey: ['triagem-pendentes'] }) }

  const lista = useMemo(() => {
    let ms = malotes.data?.malotes || []
    if (fStatus === 'ativos') ms = ms.filter(m => ['aberto', 'fechado', 'em_transito'].includes(m.status))
    else if (fStatus !== 'todos') ms = ms.filter(m => m.status === fStatus)
    if (fRota === 'avulso') ms = ms.filter(m => !m.rota_id)
    else if (fRota !== 'todas') ms = ms.filter(m => m.rota_id === fRota)
    if (fData) ms = ms.filter(m => new Date(m.created_at).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }) === fData)
    return ms
  }, [malotes.data, fStatus, fRota, fData])
  const tubosDe = (id: string) => (malotes.data?.tubos || []).filter(t => t.malote_id === id)

  const malote = (malotes.data?.malotes || []).find(m => m.id === aberto) || null

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[220px] space-y-1"><Label>Unidade</Label>
          <Select value={unidade} onValueChange={setUnidade}><SelectTrigger><SelectValue placeholder="Escolha a unidade" /></SelectTrigger>
            <SelectContent>{origens.map(o => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}</SelectContent></Select></div>
        <div className="min-w-[180px] space-y-1"><Label>Status</Label>
          <Select value={fStatus} onValueChange={setFStatus}><SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="ativos">Abertos, fechados e em trânsito</SelectItem><SelectItem value="todos">Todos</SelectItem>
              {Object.entries(STATUS_MALOTE).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent></Select></div>
        <div className="min-w-[160px] space-y-1"><Label>Rota</Label>
          <Select value={fRota} onValueChange={setFRota}><SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="todas">Todas</SelectItem><SelectItem value="avulso">Avulso (sem rota)</SelectItem>
              {rotas.map(r => <SelectItem key={r.id} value={r.id}>{r.nome}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1"><Label htmlFor="f-data">Data</Label><Input id="f-data" type="date" value={fData} onChange={e => setFData(e.target.value)} /></div>
        <Button className="ml-auto" disabled={!unidade || semTransporte} onClick={() => setNovo(true)}><Plus className="mr-1 h-4 w-4" />Novo malote</Button>
      </Card>

      {semTransporte ? (
        <Card className="p-4 text-sm text-muted-foreground">Esta unidade é o próprio laboratório: os tubos não precisam de malote e aparecem direto na triagem como <b>"Sem transporte"</b>.</Card>
      ) : (
        <Card className="flex items-center justify-between gap-3 border-amber-300 bg-amber-50 p-4 dark:bg-amber-950/30">
          <p className="text-sm"><b>{pendentes.data?.length ?? '…'}</b> tubos coletados nesta unidade ainda fora de malote</p>
          <Button variant="outline" size="sm" onClick={() => setVerPendentes(true)}>Ver</Button>
        </Card>
      )}

      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
            <tr><th className="p-3">Nº</th><th className="p-3">Rota</th><th className="p-3">Horário previsto</th><th className="p-3">Condição</th><th className="p-3">Tubos</th><th className="p-3">Status</th><th className="p-3">Desde a coleta mais antiga</th></tr>
          </thead>
          <tbody>
            {lista.map(m => {
              const ts = tubosDe(m.id).filter(t => t.ativo || t.status !== 'removido')
              const cond = condicoes.find(c => c.id === m.condicao_id)
              const antigo = ts.map(t => t.coletado_em).filter(Boolean).sort()[0] as string | undefined
              return (
                <tr key={m.id} className="cursor-pointer border-t hover:bg-muted/30" onClick={() => setAberto(m.id)}>
                  <td className="p-3 font-semibold">{m.numero}</td>
                  <td className="p-3">{rotas.find(r => r.id === m.rota_id)?.nome || 'Avulso'}</td>
                  <td className="p-3">{fmtDataHora(m.saida_prevista)}</td>
                  <td className="p-3"><span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full" style={{ background: cond?.cor }} />{cond?.nome || '—'}</span></td>
                  <td className="p-3">{ts.length}</td>
                  <td className="p-3"><Badge variant={m.status === 'cancelado' ? 'secondary' : 'outline'}>{STATUS_MALOTE[m.status]}</Badge></td>
                  <td className="p-3">{tempoDesde(antigo)}</td>
                </tr>
              )
            })}
            {!lista.length && <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">{malotes.isLoading ? 'Carregando…' : 'Nenhum malote neste filtro.'}</td></tr>}
          </tbody>
        </table>
      </Card>

      {novo && origemAtual && (
        <NovoMaloteDialog origem={origemAtual} origens={origens} rotas={rotas} condicoes={condicoes}
          onClose={() => setNovo(false)} onCriado={id => { setNovo(false); recarregar(); setAberto(id) }} />
      )}
      {malote && (
        <MaloteDialog malote={malote} tubos={tubosDe(malote.id)} condicao={condicoes.find(c => c.id === malote.condicao_id) || null}
          rota={rotas.find(r => r.id === malote.rota_id) || null} nomeOrigem={nomeOrigem} pendentes={pendentes.data || []}
          onClose={() => setAberto(null)} onMudou={recarregar} />
      )}
      <Dialog open={verPendentes} onOpenChange={setVerPendentes}>
        <DialogContent className="max-w-3xl"><DialogHeader><DialogTitle>Tubos pendentes desta unidade</DialogTitle></DialogHeader>
          <ListaPendentes itens={pendentes.data || []} /></DialogContent>
      </Dialog>
    </div>
  )
}

function ListaPendentes({ itens }: { itens: { codigo: string; hash: string; paciente: string; exames: string; coletadoEm: string | null }[] }) {
  if (!itens.length) return <p className="py-6 text-center text-sm text-muted-foreground">Nenhum tubo coletado fora de malote.</p>
  return (
    <div className="max-h-[50vh] overflow-y-auto">
      <table className="w-full text-sm"><thead className="text-left text-xs uppercase text-muted-foreground"><tr><th className="p-2">Tubo</th><th className="p-2">Paciente</th><th className="p-2">Exames</th><th className="p-2">Coleta</th></tr></thead>
        <tbody>{itens.map(i => (
          <tr key={i.hash} className="border-t"><td className="p-2 font-mono">{i.hash}<div className="text-xs text-muted-foreground">{i.codigo}</div></td>
            <td className="p-2">{i.paciente}</td><td className="p-2">{i.exames}</td><td className="p-2">{fmtDataHora(i.coletadoEm)}</td></tr>))}
        </tbody></table>
    </div>
  )
}

function NovoMaloteDialog({ origem, origens, rotas, condicoes, onClose, onCriado }: {
  origem: OrigemT; origens: OrigemT[]; rotas: Rota[]; condicoes: Condicao[]; onClose: () => void; onCriado: (id: string) => void
}) {
  const laboratorios = origens.filter(o => o.papel_laboratorio && o.id !== origem.id)
  const daOrigem = rotas.filter(r => r.origem_ids.includes(origem.id))
  const [rota, setRota] = useState<string>(daOrigem[0]?.id || 'avulso')
  const [destino, setDestino] = useState<string>(daOrigem[0]?.destino_id || origem.laboratorio_destino_id || laboratorios[0]?.id || '')
  const [condicao, setCondicao] = useState<string>('')
  const [obs, setObs] = useState('')
  const [salvando, setSalvando] = useState(false)
  const rotaSel = rotas.find(r => r.id === rota) || null
  const saida = rotaSel ? proximaSaida(rotaSel.horarios, rotaSel.dias_semana) : null
  const criar = async () => {
    if (!condicao) { toast.error('Escolha a condição de transporte.'); return }
    setSalvando(true)
    const { data, error } = await db.rpc('triagem_malote_criar', { p_origem: origem.id, p_destino: destino, p_rota: rotaSel?.id || null,
      p_saida_prevista: saida?.toISOString() || null, p_condicao: condicao, p_observacao: obs })
    setSalvando(false)
    if (error) { toast.error(erroTexto(error)); return }
    toast.success(`Malote Nº ${data.numero} criado.`)
    onCriado(data.id)
  }
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent><DialogHeader><DialogTitle>Novo malote</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Origem</Label><p className="text-sm font-medium">{origem.name}</p></div>
          <div className="space-y-1"><Label>Rota</Label>
            <Select value={rota} onValueChange={v => { setRota(v); const r = rotas.find(x => x.id === v); if (r) setDestino(r.destino_id) }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="avulso">Avulso (sem rota)</SelectItem>{daOrigem.map(r => <SelectItem key={r.id} value={r.id}>{r.nome}</SelectItem>)}</SelectContent></Select>
            {rotaSel && <p className="text-xs text-muted-foreground">Próxima saída: {saida ? fmtDataHora(saida.toISOString()) : 'sem horário cadastrado'}</p>}</div>
          <div className="space-y-1"><Label>Destino</Label>
            <Select value={destino} onValueChange={setDestino}><SelectTrigger><SelectValue placeholder="Laboratório" /></SelectTrigger>
              <SelectContent>{laboratorios.map(o => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1"><Label>Condição de transporte *</Label>
            <Select value={condicao} onValueChange={setCondicao}><SelectTrigger><SelectValue placeholder="Escolha" /></SelectTrigger>
              <SelectContent>{condicoes.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}{c.temp_min != null || c.temp_max != null ? ` (${c.temp_min ?? '…'} a ${c.temp_max ?? '…'} °C)` : ''}</SelectItem>)}</SelectContent></Select>
            {!condicoes.length && <p className="text-xs text-destructive">Cadastre as condições em Configurações do Laboratório › Unidades e Rotas.</p>}</div>
          <div className="space-y-1"><Label htmlFor="obs-mal">Observação</Label><Textarea id="obs-mal" value={obs} onChange={e => setObs(e.target.value)} /></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancelar</Button><Button disabled={salvando || !destino} onClick={criar}>Criar malote</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

type Pendente = { codigo: string; hash: string; paciente: string; exames: string; coletadoEm: string | null }

function MaloteDialog({ malote: m, tubos, condicao, rota, nomeOrigem, pendentes, onClose, onMudou }: {
  malote: Malote; tubos: TuboRow[]; condicao: Condicao | null; rota: Rota | null; nomeOrigem: (id: string | null) => string
  pendentes: Pendente[]; onClose: () => void; onMudou: () => void
}) {
  const [codigo, setCodigo] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null)
  const [confirmar, setConfirmar] = useState<{ avisos: string[]; incluir: () => Promise<void> } | null>(null)
  const [acao, setAcao] = useState<null | 'fechar' | 'despachar' | 'reabrir' | 'cancelar'>(null)
  const [ocupado, setOcupado] = useState(false)
  const ref = useRef<HTMLInputElement>(null)
  const ativos = tubos.filter(t => t.ativo || t.status !== 'removido')
  const removidos = tubos.filter(t => !t.ativo && t.status === 'removido')
  const podeMontar = m.status === 'aberto'
  useEffect(() => { if (podeMontar) ref.current?.focus() }, [podeMontar, tubos.length])

  const recusar = (texto: string) => { bip(false); setMsg({ ok: false, texto }); setCodigo('') }

  const bipar = async () => {
    const c = codigo.trim()
    if (!c || ocupado) return
    setOcupado(true)
    try {
      const { data: l, error } = await db.rpc('triagem_malote_localizar', { p_codigo: c })
      if (error) return recusar(erroTexto(error))
      if (!l) return recusar(`Código não encontrado: ${c.toUpperCase()}`)
      if (l.malote_atual) return recusar(`Tubo já está no malote Nº ${l.malote_atual.numero}`)
      if (l.origin_id !== m.origem_id) return recusar(`Tubo de outra unidade (${l.origin_name || 'sem origem'})`)
      if (l.laboratorio_destino_id !== m.destino_id) return recusar('O destino deste tubo não é esse laboratório')
      const r = resolverTubo(l)
      if (!r) return recusar('Tubo não encontrado no pedido')
      if (!r.coletadoEm || !r.tubo.coletado) return recusar('Tubo sem coleta registrada')

      const avisos: string[] = []
      const mat = materialPorNome(r.material)
      const tipoMal = tipoCondicao(condicao?.nome)
      if (mat?.condicao_transporte_id && mat.condicao_transporte_id !== m.condicao_id) {
        const { data: cm } = await db.from('triagem_condicao_transporte').select('nome').eq('id', mat.condicao_transporte_id).maybeSingle()
        avisos.push(`Este tubo pede ${String(cm?.nome || 'outra condição').toUpperCase()}; o malote é ${String(condicao?.nome || '').toUpperCase()}`)
      }
      const ids = r.tubo.exameIds
      const { data: ex } = ids.length ? await db.from('exams').select('estab_ambiente_h,estab_refrigerado_h,estab_congelado_h').in('id', ids) : { data: [] }
      const nivel = avisoEstabilidade(r.coletadoEm, horasEstabilidade(tipoMal, mat, ex || []))
      if (nivel) avisos.push(nivel === 'vermelho' ? `Estabilidade VENCIDA na condição ${condicao?.nome}` : `Estabilidade acima de 80% na condição ${condicao?.nome}`)

      const incluir = async () => {
        const dados = { paciente: l.paciente, exames: r.tubo.examesNomes, material: r.material, bancada: r.tubo.bancadaNome, tubo: r.tubo.nome }
        const { error: e2 } = await db.rpc('triagem_malote_incluir_tubo', { p_malote: m.id, p_order: l.order_id, p_tubo: l.tubo_indice,
          p_dados: dados, p_coletado_em: r.coletadoEm, p_aviso: avisos.join(' · ') || null })
        if (e2) return recusar(erroTexto(e2))
        bip(true); setMsg({ ok: true, texto: `${r.tubo.hash} · ${l.paciente || ''} incluído` }); setCodigo(''); onMudou()
      }
      if (avisos.length) { bip(false); setConfirmar({ avisos, incluir }); return }
      await incluir()
    } finally { setOcupado(false) }
  }

  const remover = async (t: TuboRow) => {
    const { error } = await db.rpc('triagem_malote_remover_tubo', { p_tubo: t.id })
    if (error) { toast.error(erroTexto(error)); return }
    toast.success('Tubo removido do malote.'); onMudou()
  }

  const etiqueta = async () => {
    try {
      const r = await imprimirEtiquetaMalote({ numero: m.numero, origem: nomeOrigem(m.origem_id), destino: nomeOrigem(m.destino_id), rota: rota?.nome || null,
        saida_prevista: m.saida_prevista, condicao: condicao?.nome || '', tubos: ativos.length, fechado_em: m.fechado_em })
      toast.success(r)
    } catch (e) { toast.error(erroTexto(e)) }
  }

  const romaneio = () => {
    const w = window.open('', '_blank', 'width=900,height=700')
    if (!w) { toast.error('Permita janelas pop-up para imprimir o romaneio.'); return }
    const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch] as string))
    const linhas = ativos.map((t, i) => `<tr><td>${i + 1}</td><td>${esc(t.codigo_alfanumerico)}<br><small>${esc(t.codigo_amostra)}</small></td><td>${esc(t.dados?.paciente)}</td><td>${esc((t.dados?.exames || []).join(', '))}</td><td>${esc(t.dados?.material)}</td><td>${esc(fmtDataHora(t.coletado_em))}</td></tr>`).join('')
    w.document.write(`<html><head><title>Romaneio malote ${m.numero}</title><style>body{font-family:Arial,sans-serif;font-size:12px;margin:24px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:4px;text-align:left}h1{font-size:18px}.ass{margin-top:48px;display:flex;gap:48px}.ass div{flex:1;border-top:1px solid #000;padding-top:4px;text-align:center}</style></head><body>
      <h1>Romaneio do malote Nº ${m.numero}</h1>
      <p><b>Origem:</b> ${esc(nomeOrigem(m.origem_id))} → <b>Destino:</b> ${esc(nomeOrigem(m.destino_id))} · <b>Rota:</b> ${esc(rota?.nome || 'Avulso')} · <b>Saída prevista:</b> ${esc(fmtDataHora(m.saida_prevista))}</p>
      <p><b>Condição:</b> ${esc(condicao?.nome)} · <b>Temperatura na saída:</b> ${m.temp_saida ?? '—'} °C${m.temp_saida_fora_faixa ? ' (FORA DA FAIXA — ' + esc(m.temp_saida_justificativa) + ')' : ''} · <b>Lacre:</b> ${esc(m.lacre || '—')}</p>
      <p><b>Fechado por:</b> ${esc(m.fechado_por_nome || '—')} em ${esc(fmtDataHora(m.fechado_em))} · <b>Tubos:</b> ${ativos.length}</p>
      <table><thead><tr><th>#</th><th>Tubo</th><th>Paciente</th><th>Exames</th><th>Material</th><th>Coleta</th></tr></thead><tbody>${linhas}</tbody></table>
      <div class="ass"><div>Responsável pelo fechamento</div><div>Transportador${m.transportador ? ': ' + esc(m.transportador) : ''}</div></div>
      <script>window.onload=()=>window.print()</script></body></html>`)
    w.document.close()
  }

  const foraDeMalote = pendentes.length
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto">
        <DialogHeader><DialogTitle className="flex flex-wrap items-center gap-2"><Package className="h-5 w-5" />Malote Nº {m.numero}
          <Badge variant="outline">{STATUS_MALOTE[m.status]}</Badge>
          <span className="text-sm font-normal text-muted-foreground">{nomeOrigem(m.origem_id)} → {nomeOrigem(m.destino_id)} · {rota?.nome || 'Avulso'} · {condicao?.nome}</span></DialogTitle></DialogHeader>

        {podeMontar && (
          <div className="space-y-2">
            <Label htmlFor="bipar">Bipe o tubo (código de barras ou código da amostra)</Label>
            <div className="flex gap-2"><ScanBarcode className="mt-2 h-5 w-5 text-muted-foreground" />
              <Input id="bipar" ref={ref} value={codigo} autoComplete="off" onChange={e => setCodigo(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void bipar() } }} />
              <Button onClick={() => void bipar()} disabled={ocupado}>Incluir</Button></div>
            {msg && <p className={`text-sm font-medium ${msg.ok ? 'text-emerald-600' : 'text-destructive'}`}>{msg.texto}</p>}
          </div>
        )}
        {m.temp_saida_fora_faixa && (
          <p className="flex items-center gap-2 rounded-md bg-destructive/10 p-2 text-sm text-destructive"><AlertTriangle className="h-4 w-4" />Não conformidade: Temperatura de transporte fora da faixa ({m.temp_saida} °C). {m.temp_saida_justificativa}</p>
        )}

        <div className="overflow-x-auto rounded-md border">
          <table className="w-full text-sm"><thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
            <tr><th className="p-2">Tubo</th><th className="p-2">Paciente</th><th className="p-2">Exames</th><th className="p-2">Material</th><th className="p-2">Coleta</th><th className="p-2">Bancada</th><th className="p-2">Status</th><th /></tr></thead>
            <tbody>{ativos.map(t => (
              <tr key={t.id} className="border-t align-top">
                <td className="p-2 font-mono">{t.codigo_alfanumerico}<div className="text-xs text-muted-foreground">{t.codigo_amostra}</div></td>
                <td className="p-2">{t.dados?.paciente}</td><td className="p-2">{(t.dados?.exames || []).join(', ')}</td>
                <td className="p-2">{t.dados?.material}</td><td className="p-2">{fmtDataHora(t.coletado_em)}</td><td className="p-2">{t.dados?.bancada || '—'}</td>
                <td className="p-2">{STATUS_TUBO[t.status]}{t.aviso && <div className="text-xs text-amber-600">{t.aviso}</div>}</td>
                <td className="p-2">{podeMontar && <Button size="sm" variant="ghost" aria-label="Remover tubo" onClick={() => void remover(t)}><X className="h-4 w-4" /></Button>}</td>
              </tr>))}
              {!ativos.length && <tr><td colSpan={8} className="p-6 text-center text-muted-foreground">Nenhum tubo no malote.</td></tr>}
            </tbody></table>
        </div>
        {removidos.length > 0 && <p className="text-xs text-muted-foreground">Removidos: {removidos.map(t => `${t.codigo_alfanumerico} (${t.removido_por_nome || ''} ${fmtDataHora(t.removido_em)})`).join(' · ')}</p>}
        {podeMontar && (
          <details className="rounded-md border p-2"><summary className="cursor-pointer text-sm font-medium">Tubos pendentes desta unidade ({foraDeMalote})</summary><ListaPendentes itens={pendentes} /></details>
        )}

        <DialogFooter className="flex-wrap gap-2">
          {m.status === 'aberto' && <><Button variant="outline" onClick={() => setAcao('cancelar')}>Cancelar malote</Button>
            <Button disabled={!ativos.length} onClick={() => setAcao('fechar')}><Lock className="mr-1 h-4 w-4" />Fechar malote</Button></>}
          {m.status === 'fechado' && <><Button variant="outline" onClick={() => setAcao('cancelar')}>Cancelar malote</Button>
            <Button variant="outline" onClick={() => setAcao('reabrir')}><Unlock className="mr-1 h-4 w-4" />Reabrir</Button>
            <Button variant="outline" onClick={() => void etiqueta()}><Printer className="mr-1 h-4 w-4" />Etiqueta</Button>
            <Button variant="outline" onClick={romaneio}><FileText className="mr-1 h-4 w-4" />Romaneio</Button>
            <Button onClick={() => setAcao('despachar')}><Truck className="mr-1 h-4 w-4" />Despachar</Button></>}
          {['em_transito', 'recebido', 'recebido_divergencia'].includes(m.status) && <><Button variant="outline" onClick={() => void etiqueta()}><Printer className="mr-1 h-4 w-4" />Etiqueta</Button>
            <Button variant="outline" onClick={romaneio}><FileText className="mr-1 h-4 w-4" />Romaneio</Button></>}
        </DialogFooter>

        {confirmar && (
          <Dialog open onOpenChange={o => !o && setConfirmar(null)}>
            <DialogContent><DialogHeader><DialogTitle>Confirmar inclusão</DialogTitle></DialogHeader>
              {confirmar.avisos.map(a => <p key={a} className={`rounded-md p-2 text-sm ${a.includes('VENCIDA') ? 'bg-destructive/10 text-destructive' : 'bg-amber-100 text-amber-800'}`}>{a}</p>)}
              <DialogFooter><Button variant="outline" onClick={() => { setConfirmar(null); setCodigo('') }}>Não incluir</Button>
                <Button onClick={async () => { const c = confirmar; setConfirmar(null); await c.incluir() }}>Incluir mesmo assim</Button></DialogFooter>
            </DialogContent></Dialog>
        )}
        {acao && <AcaoMaloteDialog acao={acao} malote={m} condicao={condicao} rota={rota} onClose={() => setAcao(null)} onFeito={() => { setAcao(null); onMudou() }} />}
      </DialogContent>
    </Dialog>
  )
}

function AcaoMaloteDialog({ acao, malote: m, condicao, rota, onClose, onFeito }: {
  acao: 'fechar' | 'despachar' | 'reabrir' | 'cancelar'; malote: Malote; condicao: Condicao | null; rota: Rota | null; onClose: () => void; onFeito: () => void
}) {
  const [lacre, setLacre] = useState('')
  const [temp, setTemp] = useState('')
  const [texto, setTexto] = useState(acao === 'despachar' ? (rota?.transportador || '') : '')
  const [salvando, setSalvando] = useState(false)
  const t = Number(temp.replace(',', '.'))
  const fora = acao === 'fechar' && temp !== '' && !Number.isNaN(t) && !!condicao && temperaturaForaDaFaixa(t, condicao)
  const titulo = { fechar: 'Fechar malote', despachar: 'Despachar malote', reabrir: 'Reabrir malote', cancelar: 'Cancelar malote' }[acao]
  const executar = async () => {
    setSalvando(true)
    let r
    if (acao === 'fechar') {
      if (temp === '' || Number.isNaN(t)) { setSalvando(false); toast.error('Informe a temperatura na saída (°C).'); return }
      r = await db.rpc('triagem_malote_fechar', { p_malote: m.id, p_lacre: lacre, p_temp: t, p_justificativa: texto })
    } else if (acao === 'despachar') r = await db.rpc('triagem_malote_despachar', { p_malote: m.id, p_transportador: texto })
    else if (acao === 'reabrir') r = await db.rpc('triagem_malote_reabrir', { p_malote: m.id, p_motivo: texto })
    else r = await db.rpc('triagem_malote_cancelar', { p_malote: m.id, p_motivo: texto })
    setSalvando(false)
    if (r.error) { toast.error(erroTexto(r.error)); return }
    if (acao === 'fechar' && r.data?.fora_faixa) toast.warning('Malote fechado com não conformidade: temperatura de transporte fora da faixa.')
    else toast.success({ fechar: 'Malote fechado.', despachar: 'Malote em trânsito.', reabrir: 'Malote reaberto.', cancelar: 'Malote cancelado; os tubos voltaram para fora de malote.' }[acao])
    onFeito()
  }
  return (
    <Dialog open onOpenChange={o => !o && onClose()}>
      <DialogContent><DialogHeader><DialogTitle>{titulo} Nº {m.numero}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          {acao === 'fechar' && <>
            <div className="space-y-1"><Label htmlFor="lacre">Lacre (opcional)</Label><Input id="lacre" value={lacre} onChange={e => setLacre(e.target.value)} /></div>
            <div className="space-y-1"><Label htmlFor="temp">Temperatura na saída (°C) *</Label><Input id="temp" inputMode="decimal" value={temp} onChange={e => setTemp(e.target.value)} />
              {condicao && <p className="text-xs text-muted-foreground">Faixa de {condicao.nome}: {condicao.temp_min ?? '…'} a {condicao.temp_max ?? '…'} °C</p>}</div>
            {fora && <><p className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">Temperatura de transporte fora da faixa: será registrada uma não conformidade.</p>
              <div className="space-y-1"><Label htmlFor="just">Justificativa *</Label><Textarea id="just" value={texto} onChange={e => setTexto(e.target.value)} /></div></>}
          </>}
          {acao === 'despachar' && <div className="space-y-1"><Label htmlFor="transp">Transportador *</Label><Input id="transp" value={texto} onChange={e => setTexto(e.target.value)} /></div>}
          {(acao === 'reabrir' || acao === 'cancelar') && <div className="space-y-1"><Label htmlFor="motivo">Motivo *</Label><Textarea id="motivo" value={texto} onChange={e => setTexto(e.target.value)} /></div>}
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Voltar</Button><Button disabled={salvando} onClick={executar}>{titulo}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
