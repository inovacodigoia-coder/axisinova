import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Maximize2, Minimize2 } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/context/AuthContext'
import { useCompanyContext } from '@/context/CompanyContext'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { materialPorNome, useMateriaisTubos } from '@/lib/tubos'
import { tubosDoPedido } from '@/lib/soroteca'
import { duracaoTexto, minutosRestantes, nivelEstab, pctEstabTubo, pctRejeitados, situacaoMalote } from '@/lib/triagemPainel'
import { erroTexto } from './MalotesTab'

const db = supabase as any
const CHAVE_TV = 'triagem-painel-destino-tv' // só a escolha de unidade da TV, preferência do aparelho
const hora = (d: Date | string | null) => d ? new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '—'

export function PainelTab() {
  const { user } = useAuth()
  const { activeOrigin } = useCompanyContext()
  const companyId: string | undefined = (user as any)?.companyId || activeOrigin?.company_id
  const isAdmin = user?.role === 'company_admin' || user?.role === 'super_admin' || (user as any)?.isAdmin === true
  useMateriaisTubos(companyId)
  const [tv, setTv] = useState(false)
  const [destino, setDestino] = useState<string>('')
  const [agora, setAgora] = useState(Date.now())
  const [aberto, setAberto] = useState<any>(null)
  const caixa = useRef<HTMLDivElement>(null)

  const origens = useQuery({
    queryKey: ['triagem-painel-origens', companyId], enabled: !!companyId,
    queryFn: async () => (await db.from('origins').select('id,name,papel_laboratorio').eq('company_id', companyId).order('name')).data || [],
  })
  const labs = (origens.data || []).filter((o: any) => o.papel_laboratorio)
  useEffect(() => {
    if (destino) return
    const tvSalvo = typeof window !== 'undefined' ? window.localStorage.getItem(CHAVE_TV) : null
    setDestino(tvSalvo && labs.some((l: any) => l.id === tvSalvo) ? tvSalvo : activeOrigin?.id || labs[0]?.id || '')
  }, [labs.length, activeOrigin?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (tv && destino) window.localStorage.setItem(CHAVE_TV, destino) }, [tv, destino])
  useEffect(() => { const t = setInterval(() => setAgora(Date.now()), 1000); return () => clearInterval(t) }, [])
  useEffect(() => {
    const sair = () => { if (!document.fullscreenElement) setTv(false) }
    document.addEventListener('fullscreenchange', sair); return () => document.removeEventListener('fullscreenchange', sair)
  }, [])

  const painel = useQuery({
    queryKey: ['triagem-painel', companyId, destino], enabled: !!companyId && !!destino, refetchInterval: 30_000, retry: 1,
    queryFn: async () => { const { data, error } = await db.rpc('triagem_painel', { p_destino: destino }); if (error) throw error; return data as any },
  })
  const p = painel.data
  const semConexao = painel.isError || (painel.dataUpdatedAt > 0 && agora - painel.dataUpdatedAt > 75_000)

  const esperando = useMemo(() => (p?.esperando || []).map((t: any) => {
    const { horas, pct } = pctEstabTubo(t.coletado_em, t.condicao, materialPorNome(t.material) as any, agora)
    return { ...t, pct, nivel: nivelEstab(pct), falta: minutosRestantes(t.coletado_em, horas, agora) }
  }), [p, agora])
  const urgentes = esperando.filter((t: any) => t.urgente)
  const vencendo = esperando.filter((t: any) => t.nivel).sort((a: any, b: any) => (b.pct ?? 0) - (a.pct ?? 0))
  const maisAntigo = esperando.reduce((m: any, t: any) => (!m || (t.recebido_em && t.recebido_em < m.recebido_em) ? t : m), null)
  const faltantesPorUnidade = useMemo(() => {
    const g: Record<string, any[]> = {}
    for (const f of p?.faltantes || []) (g[f.origem] ||= []).push(f)
    return Object.entries(g)
  }, [p])
  const unidades = useMemo(() => (p?.unidades || []).map((u: any) => {
    const emMalote = new Set<string>(u.em_malote || [])
    let coletados = 0; let pendentes = 0
    for (const ped of u.pedidos || []) for (const t of tubosDoPedido({ protocolo: ped.protocolo, empresa_seq: ped.empresa_seq, lab_guides: ped.lab_guides || [], resultados: {}, guardados: [] } as any)) {
      if (!t.coletado) continue
      coletados++; if (!emMalote.has(t.hash)) pendentes++
    }
    return { nome: u.nome, coletados, recebidos: u.recebidos, pendentes }
  }), [p])
  const atrasados = (p?.transito || []).filter((m: any) => situacaoMalote(m.despachado_em, m.transito_max_min, agora).atrasado).length

  // Som opcional (configuração do painel): bipe quando surge atraso/urgente novo, só no modo TV.
  const ultimoAlerta = useRef(0)
  useEffect(() => {
    const n = atrasados + urgentes.length
    if (tv && p?.som && n > ultimoAlerta.current) {
      try { const ctx = new AudioContext(); const o = ctx.createOscillator(); o.frequency.value = 880; o.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.4) } catch { /* sem áudio */ }
    }
    ultimoAlerta.current = n
  }, [atrasados, urgentes.length, tv, p?.som])

  const alternarTv = async () => {
    if (!tv) { setTv(true); try { await caixa.current?.requestFullscreen?.() } catch { /* sem tela cheia */ } }
    else { setTv(false); if (document.fullscreenElement) await document.exitFullscreen().catch(() => undefined) }
  }
  const clicar = (item: any) => { if (!tv) setAberto(item) }
  const definirSom = async (v: boolean) => { const { error } = await db.rpc('triagem_painel_som_definir', { p_som: v }); if (error) alert(erroTexto(error)); else void painel.refetch() }

  const T = tv ? 'text-2xl' : 'text-base'
  const H = tv ? 'text-3xl' : 'text-lg'
  const N = tv ? 'text-6xl' : 'text-4xl'
  const bloco = 'p-4 space-y-2'
  const h = p?.hoje || {}

  return (
    <div ref={caixa} className={tv ? 'min-h-screen overflow-auto bg-background p-6' : 'space-y-4'}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="min-w-[220px]">
          <Select value={destino} onValueChange={setDestino}><SelectTrigger aria-label="Unidade de destino"><SelectValue placeholder="Laboratório" /></SelectTrigger>
            <SelectContent>{labs.map((o: any) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}</SelectContent></Select>
        </div>
        <span className={`${T} font-semibold ${semConexao ? 'text-destructive' : 'text-muted-foreground'}`}>
          {semConexao ? 'Sem conexão · ' : ''}Atualizado às {painel.dataUpdatedAt ? new Date(painel.dataUpdatedAt).toLocaleTimeString('pt-BR') : '—'}
        </span>
        <div className="ml-auto flex items-center gap-3">
          {isAdmin && !tv && <div className="flex items-center gap-2"><Switch id="som-painel" checked={!!p?.som} onCheckedChange={definirSom} /><Label htmlFor="som-painel">Som em atrasado/urgente</Label></div>}
          <Button variant="outline" onClick={() => void alternarTv()}>{tv ? <Minimize2 className="mr-2 h-4 w-4" /> : <Maximize2 className="mr-2 h-4 w-4" />}{tv ? 'Sair da tela cheia' : 'Tela cheia (TV)'}</Button>
        </div>
      </div>
      {painel.isError && !p && <Card className="p-6 text-destructive">{erroTexto(painel.error)}</Card>}
      {p && (
        <div className="grid gap-4 lg:grid-cols-3">
          {urgentes.length > 0 && (
            <Card className={`${bloco} border-destructive bg-destructive/10 lg:col-span-3`}>
              <p className={`${H} font-bold text-destructive`}>Urgentes não triados ({urgentes.length})</p>
              {urgentes.map((t: any) => <button key={t.hash} onClick={() => clicar(t)} className={`${T} block w-full text-left text-destructive`}><span className="font-mono">{t.hash}</span> · {t.paciente} · {t.origem}</button>)}
            </Card>)}
          <Card className={`${bloco} lg:col-span-2`}>
            <p className={`${H} font-bold`}>Malotes a caminho ({p.transito.length})</p>
            {p.transito.length === 0 && <p className={`${T} text-muted-foreground`}>Nenhum malote em trânsito.</p>}
            {p.transito.map((m: any) => {
              const s = situacaoMalote(m.despachado_em, m.transito_max_min, agora)
              return (
                <button key={m.id} onClick={() => clicar({ ...m, tipo: 'malote' })} className={`w-full rounded-md border p-3 text-left ${s.atrasado ? 'animate-pulse border-destructive bg-destructive/10' : ''}`}>
                  <div className={`${T} flex flex-wrap justify-between gap-2`}>
                    <span className="font-semibold">Nº {m.numero} · {m.origem} → {m.destino}</span>
                    <span className={s.atrasado ? 'font-bold text-destructive' : ''}>{s.atrasado ? 'ATRASADO · ' : ''}previsão {hora(s.previsao)}</span>
                  </div>
                  <div className="text-sm text-muted-foreground">{m.rota || 'Sem rota'} · despachado às {hora(m.despachado_em)} · {m.tubos} tubo(s)</div>
                  <div className="mt-2 h-2 rounded bg-muted"><div className={`h-2 rounded ${s.atrasado ? 'bg-destructive' : 'bg-primary'}`} style={{ width: `${Math.min(100, Math.round((s.pct ?? 0) * 100))}%` }} /></div>
                </button>)
            })}
          </Card>
          <Card className={bloco}>
            <p className={`${H} font-bold`}>Esperando triagem</p>
            <p className={`${N} font-bold`}>{esperando.length}</p>
            <p className={`${T} text-muted-foreground`}>{maisAntigo?.recebido_em ? `Mais antigo há ${duracaoTexto((agora - new Date(maisAntigo.recebido_em).getTime()) / 60_000)}` : 'Nenhum tubo esperando'}</p>
          </Card>
          <Card className={`${bloco} lg:col-span-2`}>
            <p className={`${H} font-bold`}>Estabilidade vencendo ({vencendo.length})</p>
            {vencendo.length === 0 && <p className={`${T} text-muted-foreground`}>Nenhum tubo acima de 80%.</p>}
            {vencendo.slice(0, tv ? 8 : 20).map((t: any) => (
              <button key={t.hash} onClick={() => clicar(t)} className={`${T} flex w-full justify-between gap-2 text-left ${t.nivel === 'vermelho' ? 'text-destructive' : 'text-amber-600'}`}>
                <span><span className="font-mono">{t.hash}</span> · {t.paciente} · {(t.exames || []).join(', ')}</span>
                <span className="font-semibold">{t.falta == null ? '' : t.falta < 0 ? `vencido há ${duracaoTexto(t.falta)}` : `faltam ${duracaoTexto(t.falta)}`}</span>
              </button>))}
          </Card>
          <Card className={bloco}>
            <p className={`${H} font-bold`}>Faltantes do dia ({p.faltantes.length})</p>
            {faltantesPorUnidade.length === 0 && <p className={`${T} text-muted-foreground`}>Nenhum faltante.</p>}
            {faltantesPorUnidade.map(([u, fs]) => (
              <div key={u}><p className={`${T} font-semibold`}>{u}: {fs.length}</p>
                {!tv && fs.map((f: any) => <button key={f.hash} onClick={() => clicar(f)} className="block text-sm font-mono">{f.hash} · malote Nº {f.malote}</button>)}</div>))}
          </Card>
          <Card className={`${bloco} lg:col-span-3`}>
            <p className={`${H} font-bold`}>Hoje</p>
            <div className={`grid grid-cols-2 gap-3 md:grid-cols-6 ${T}`}>
              {[['Recebidos', h.recebidos], ['Triados', h.triados], ['Rejeitados', `${h.rejeitados ?? 0} (${pctRejeitados(h.rejeitados ?? 0, h.triados ?? 0)}%)`],
                ['Aceitos c/ ressalva', h.ressalva], ['Alíquotas', h.aliquotas], ['Temperatura fora', h.temp_fora]].map(([r, v]) => (
                <div key={r as string}><p className="text-muted-foreground text-sm">{r}</p><p className={`${tv ? 'text-4xl' : 'text-2xl'} font-bold`}>{v ?? 0}</p></div>))}
            </div>
          </Card>
          <Card className={`${bloco} lg:col-span-3`}>
            <p className={`${H} font-bold`}>Por unidade</p>
            <table className={`w-full ${T}`}><thead className="text-left text-sm text-muted-foreground"><tr><th>Unidade</th><th>Coletados hoje</th><th>Recebidos</th><th>Pendentes de malote</th></tr></thead>
              <tbody>{unidades.map((u: any) => <tr key={u.nome} className="border-t"><td className="py-1 font-semibold">{u.nome}</td><td>{u.coletados}</td><td>{u.recebidos}</td><td className={u.pendentes ? 'text-amber-600 font-semibold' : ''}>{u.pendentes}</td></tr>)}</tbody></table>
          </Card>
        </div>)}
      <Dialog open={!!aberto} onOpenChange={o => !o && setAberto(null)}>
        <DialogContent><DialogHeader><DialogTitle>{aberto?.tipo === 'malote' ? `Malote Nº ${aberto?.numero}` : `Tubo ${aberto?.hash || ''}`}</DialogTitle></DialogHeader>
          {aberto?.tipo === 'malote' ? (
            <div className="space-y-1 text-sm"><p>{aberto.origem} → {aberto.destino}</p><p>Rota: {aberto.rota || '—'} · tempo máximo {aberto.transito_max_min ?? '—'} min</p><p>Despachado às {hora(aberto.despachado_em)} · {aberto.tubos} tubo(s)</p></div>
          ) : (
            <div className="space-y-1 text-sm"><p>Código: {aberto?.codigo || '—'}</p><p>Paciente: {aberto?.paciente || '—'}</p><p>Exames: {(aberto?.exames || []).join?.(', ') || '—'}</p>
              <p>Malote Nº {aberto?.malote} · {aberto?.origem}</p>{aberto?.coletado_em && <p>Coletado às {hora(aberto.coletado_em)}</p>}
              <p className="text-muted-foreground">Para triar, bipe o tubo na aba Triagem.</p></div>)}
        </DialogContent>
      </Dialog>
    </div>
  )
}
