import { useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Download, FileText, Settings2 } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/context/AuthContext'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { montarCsv } from '@/lib/csvSeguro'
import { exportarElementoPdf, exportarPlanilha } from '@/lib/exportarRelatorio'
import { tubosDoPedido } from '@/lib/soroteca'
import {
  agrupar, CONFIG_PADRAO, diaSP, duracao, estatisticas, maloteAtrasado, minutosEntre, nomeColetor, pctTexto,
  situacaoFaltante, tempFora, turnoDe, TURNOS, type ConfigRel, type Turno,
} from '@/lib/triagemRelatorios'

const db = supabase as any
type Item = { codigo: string; descricao: string }
type Celula = string | number | { t: string; itens: Item[] }
type Tabela = { titulo: string; colunas: string[]; linhas: Celula[][] }
type Relatorio = { tabelas: Tabela[]; grafico?: { dados: any[]; series: string[] } }

const RELATORIOS = [
  ['volume', '1. Volume'], ['tat', '2. Tempos pré-analíticos (TAT)'], ['rejeicoes', '3. Rejeições'], ['recoletas', '4. Recoletas'],
  ['ressalvas', '5. Aceitos com ressalva'], ['faltantes', '6. Faltantes e extraviados'], ['temperatura', '7. Temperatura e lacres'],
  ['estabilidade', '8. Estabilidade'], ['produtividade', '9. Produtividade da triagem'], ['pendencias', '10. Pendências agora'],
] as const
type Rel = typeof RELATORIOS[number][0]

const TODOS = '__todos'
const ymd = (d: Date) => diaSP(d.toISOString())
const inicioMes = () => { const h = ymd(new Date()); return `${h.slice(0, 8)}01` }
const fmtData = (iso?: string | null) => iso ? new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'
const textoCel = (c: Celula) => typeof c === 'object' ? c.t : String(c)
const num = (itens: Item[]): Celula => ({ t: itens.length.toLocaleString('pt-BR'), itens })
const pct = (parte: Item[], total: number): Celula => ({ t: pctTexto(parte.length, total), itens: parte })

/** Relatórios da Triagem e do Transporte (T06): só leitura, números vindos de triagem_relatorio. */
export function TriagemRelatoriosView() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'company_admin' || user?.role === 'super_admin' || (user as any)?.isAdmin === true
  const [de, setDe] = useState(inicioMes())
  const [ate, setAte] = useState(ymd(new Date()))
  const [rel, setRel] = useState<Rel>('volume')
  const [f, setF] = useState({ origem: TODOS, destino: TODOS, rota: TODOS, turno: TODOS, bancada: TODOS, coletor: TODOS, exame: '' })
  const [lista, setLista] = useState<{ titulo: string; itens: Item[] } | null>(null)
  const [cfgAberta, setCfgAberta] = useState(false)
  const area = useRef<HTMLDivElement>(null)

  const q = useQuery({
    queryKey: ['triagem-relatorio', user?.companyId, de, ate], enabled: !!user?.companyId && !!de && !!ate,
    queryFn: async () => {
      const { data, error } = await db.rpc('triagem_relatorio', { p_de: new Date(`${de}T00:00:00-03:00`).toISOString(), p_ate: new Date(`${ate}T23:59:59.999-03:00`).toISOString() })
      if (error) throw error
      return data as any
    },
  })
  const d = q.data
  const cfg: ConfigRel = { ...CONFIG_PADRAO, ...(d?.config || {}) }

  const base = useMemo(() => {
    if (!d) return null
    const agora = new Date(d.agora).getTime()
    const deMs = new Date(`${de}T00:00:00-03:00`).getTime(); const ateMs = new Date(`${ate}T23:59:59.999-03:00`).getTime()
    const noPeriodo = (iso?: string | null) => !!iso && new Date(iso).getTime() >= deMs && new Date(iso).getTime() <= ateMs
    const origem = new Map<string, any>((d.origens || []).map((o: any) => [o.id, o]))
    const rota = new Map<string, any>((d.rotas || []).map((r: any) => [r.id, r]))
    const cond = new Map<string, any>((d.condicoes || []).map((c: any) => [c.id, c]))
    const malote = new Map<string, any>((d.malotes || []).map((m: any) => [m.id, m]))
    const mtById = new Map<string, any>((d.malote_tubos || []).map((t: any) => [t.id, t]))
    const nomeOrig = (id?: string | null) => (id && origem.get(id)?.nome) || 'Sem unidade'
    // tubo em malote enriquecido
    const mts = (d.malote_tubos || []).map((t: any) => {
      const m = malote.get(t.malote_id) || {}
      return { ...t, m, origem_id: m.origem_id, destino_id: m.destino_id, rota_id: m.rota_id, exames: t.exames || [] }
    })
    const triados = (d.triados || []).filter((t: any) => !t.desfeito).map((t: any) => {
      const mt = t.malote_tubo_id ? mtById.get(t.malote_tubo_id) : null
      const m = mt ? malote.get(mt.malote_id) || {} : {}
      const exames = (Array.isArray(t.exames) && t.exames.length ? t.exames.map((e: any) => typeof e === 'string' ? e : e?.name).filter(Boolean) : mt?.exames) || []
      return { ...t, mt, m, destino_id: m.destino_id || t.origem_id, rota_id: m.rota_id, exames, material: t.material || mt?.material, bancada: mt?.bancada,
        coletado_em: t.coletado_em || mt?.coletado_em, paciente: t.paciente || mt?.paciente }
    })
    const passa = (x: any, quando?: string | null) => (f.origem === TODOS || (x.origem_id || x.m?.origem_id) === f.origem)
      && (f.destino === TODOS || x.destino_id === f.destino) && (f.rota === TODOS || x.rota_id === f.rota)
      && (f.turno === TODOS || turnoDe(x.coletado_em || quando, cfg) === f.turno)
      && (f.bancada === TODOS || x.bancada === f.bancada) && (f.coletor === TODOS || nomeColetor(x.coletor) === f.coletor)
      && (!f.exame.trim() || (x.exames || []).some((e: string) => e.toLowerCase().includes(f.exame.trim().toLowerCase())))
    const passaMalote = (m: any) => (f.origem === TODOS || m.origem_id === f.origem) && (f.destino === TODOS || m.destino_id === f.destino) && (f.rota === TODOS || m.rota_id === f.rota)
      && (f.turno === TODOS || turnoDe(m.despachado_em || m.created_at, cfg) === f.turno)
    const itemTubo = (t: any, extra = ''): Item => ({ codigo: t.hash, descricao: [t.paciente, (t.exames || []).join(', '), extra].filter(Boolean).join(' · ') })
    const itemMalote = (m: any, extra = ''): Item => ({ codigo: `Malote Nº ${m.numero}`, descricao: [`${nomeOrig(m.origem_id)} → ${nomeOrig(m.destino_id)}`, m.rota_id ? rota.get(m.rota_id)?.nome : '', extra].filter(Boolean).join(' · ') })
    return { agora, noPeriodo, origem, rota, cond, malote, mts, triados, passa, passaMalote, nomeOrig, itemTubo, itemMalote }
  }, [d, de, ate, f, cfg.manha, cfg.tarde, cfg.noite]) // eslint-disable-line react-hooks/exhaustive-deps

  const opcoes = useMemo(() => {
    if (!base) return { bancadas: [] as string[], coletores: [] as string[] }
    return { bancadas: [...new Set(base.mts.map((t: any) => t.bancada).filter(Boolean))].sort() as string[],
      coletores: [...new Set(base.triados.map((t: any) => nomeColetor(t.coletor)))].sort() as string[] }
  }, [base])

  const relatorio: Relatorio | null = useMemo(() => {
    if (!base || !d) return null
    const { noPeriodo, mts, triados, passa, passaMalote, nomeOrig, itemTubo, itemMalote, rota, cond, agora } = base
    const tri = triados.filter((t: any) => noPeriodo(t.triado_em) && passa(t, t.triado_em))
    const triPrincipais = tri.filter((t: any) => !t.aliquota)
    const maloteTubos = mts.filter((t: any) => passa(t, t.incluido_em))
    const malotes = (d.malotes || []).filter(passaMalote)
    const unidadeDe = (x: any) => nomeOrig(x.origem_id || x.m?.origem_id)

    if (rel === 'volume') {
      type Ev = { tipo: 'Coletados' | 'Despachados' | 'Recebidos' | 'Triados'; quando: string; t: any }
      const ev: Ev[] = []
      const coletVistos = new Set<string>()
      for (const t of maloteTubos) {
        if (t.coletado_em && noPeriodo(t.coletado_em) && !coletVistos.has(t.hash)) { coletVistos.add(t.hash); ev.push({ tipo: 'Coletados', quando: t.coletado_em, t }) }
        if (t.m.despachado_em && noPeriodo(t.m.despachado_em)) ev.push({ tipo: 'Despachados', quando: t.m.despachado_em, t })
        if (t.status === 'recebido' && (t.recebido_em || t.m.recebido_em) && noPeriodo(t.recebido_em || t.m.recebido_em)) ev.push({ tipo: 'Recebidos', quando: t.recebido_em || t.m.recebido_em, t })
      }
      for (const t of triPrincipais) {
        if (t.coletado_em && noPeriodo(t.coletado_em) && !coletVistos.has(t.hash)) { coletVistos.add(t.hash); ev.push({ tipo: 'Coletados', quando: t.coletado_em, t }) }
        ev.push({ tipo: 'Triados', quando: t.triado_em, t })
      }
      const tipos = ['Coletados', 'Despachados', 'Recebidos', 'Triados'] as const
      const linhasPor = (chave: (e: Ev) => string) => agrupar(ev, chave).sort((a, b) => a[0].localeCompare(b[0])).map(([k, es]) =>
        [k, ...tipos.map(tp => num(es.filter(e => e.tipo === tp).map(e => itemTubo(e.t, fmtData(e.quando)))))])
      const dias = agrupar(ev, e => diaSP(e.quando)).sort((a, b) => a[0].localeCompare(b[0]))
      return {
        grafico: { series: [...tipos], dados: dias.map(([dia, es]) => ({ dia: dia.split('-').reverse().slice(0, 2).join('/'), ...Object.fromEntries(tipos.map(tp => [tp, es.filter(e => e.tipo === tp).length])) })) },
        tabelas: [
          { titulo: 'Por unidade', colunas: ['Unidade', ...tipos], linhas: linhasPor(e => unidadeDe(e.t)) },
          { titulo: 'Por dia', colunas: ['Dia', ...tipos], linhas: linhasPor(e => diaSP(e.quando)).map(l => [String(l[0]).split('-').reverse().join('/'), ...l.slice(1)]) },
          { titulo: 'Por turno', colunas: ['Turno', ...tipos], linhas: linhasPor(e => TURNOS[turnoDe(e.quando, cfg) as Turno]) },
        ],
      }
    }

    if (rel === 'tat') {
      const etapas: [string, (t: any) => number | null][] = [
        ['Coleta → fechamento', t => minutosEntre(t.coletado_em, t.m.fechado_em)],
        ['Fechamento → despacho', t => minutosEntre(t.m.fechado_em, t.m.despachado_em)],
        ['Despacho → chegada', t => minutosEntre(t.m.despachado_em, t.m.recebido_em)],
        ['Chegada → triagem', t => { const tr = triados.find((x: any) => x.malote_tubo_id === t.id && !x.aliquota); return tr ? minutosEntre(t.m.recebido_em, tr.triado_em) : null }],
        ['Coleta → triagem (total)', t => { const tr = triados.find((x: any) => x.malote_tubo_id === t.id && !x.aliquota); return tr ? minutosEntre(t.coletado_em, tr.triado_em) : null }],
      ]
      const recebidos = maloteTubos.filter((t: any) => t.m.recebido_em && noPeriodo(t.m.recebido_em))
      const linhas = (grupos: [string, any[]][]) => grupos.flatMap(([g, ts]) => etapas.map(([nome, fn]) => {
        const v = ts.map(t => ({ t, m: fn(t) })).filter(x => x.m != null)
        const s = estatisticas(v.map(x => x.m as number))
        return [g, nome, { t: String(s.n), itens: v.map(x => itemTubo(x.t, duracao(x.m))) }, duracao(s.media), duracao(s.mediana), duracao(s.p90)] as Celula[]
      }))
      const atrasados = malotes.filter((m: any) => m.despachado_em && noPeriodo(m.despachado_em) && maloteAtrasado(m, rota.get(m.rota_id)?.transito_max_min, agora))
      return { tabelas: [
        { titulo: 'Por unidade', colunas: ['Unidade', 'Etapa', 'Tubos', 'Média', 'Mediana', 'P90'], linhas: linhas(agrupar(recebidos, unidadeDe)) },
        { titulo: 'Por rota', colunas: ['Rota', 'Etapa', 'Tubos', 'Média', 'Mediana', 'P90'], linhas: linhas(agrupar(recebidos, (t: any) => rota.get(t.rota_id)?.nome || 'Sem rota')) },
        { titulo: 'Malotes acima do tempo máximo da rota', colunas: ['Malote', 'Rota', 'Despacho', 'Chegada', 'Trânsito', 'Máximo'],
          linhas: atrasados.map((m: any) => { const r = rota.get(m.rota_id); const tr = m.transito_min ?? minutosEntre(m.despachado_em, m.recebido_em || new Date(agora).toISOString())
            return [{ t: `Nº ${m.numero}`, itens: [itemMalote(m)] }, r?.nome || '—', fmtData(m.despachado_em), m.recebido_em ? fmtData(m.recebido_em) : 'Em trânsito', duracao(tr), duracao(r?.transito_max_min)] }) },
      ] }
    }

    if (rel === 'rejeicoes') {
      const total = triPrincipais.length
      const rej = triPrincipais.filter((t: any) => t.resultado === 'rejeitado')
      const por = (titulo: string, chave: (t: any) => string, multi?: (t: any) => string[]) => {
        const g = new Map<string, { rej: any[]; tot: number }>()
        for (const t of triPrincipais) for (const k of (multi ? multi(t) : [chave(t)])) {
          const e = g.get(k || '—') || { rej: [], tot: 0 }; e.tot++; if (t.resultado === 'rejeitado') e.rej.push(t); g.set(k || '—', e)
        }
        return { titulo, colunas: [titulo.replace('Por ', ''), 'Rejeitados'], linhas: [...g.entries()].filter(([, v]) => v.rej.length).sort((a, b) => b[1].rej.length - a[1].rej.length)
          .map(([k, v]) => [k, pct(v.rej.map((t: any) => itemTubo(t, t.motivo || '')), v.tot)]) } as Tabela
      }
      const motivos = agrupar(rej, (t: any) => t.motivo || 'Sem motivo').slice(0, 10)
      const meses = agrupar(triPrincipais, (t: any) => diaSP(t.triado_em).slice(0, 7)).sort((a, b) => a[0].localeCompare(b[0]))
      return { tabelas: [
        { titulo: 'Geral', colunas: ['Triados', 'Rejeitados'], linhas: [[num(triPrincipais.map((t: any) => itemTubo(t))), pct(rej.map((t: any) => itemTubo(t, t.motivo || '')), total)]] },
        { titulo: 'Top 10 motivos', colunas: ['Motivo', 'Rejeitados'], linhas: motivos.map(([k, ts]) => [k, pct(ts.map((t: any) => itemTubo(t)), rej.length)]) },
        por('Por categoria', (t: any) => t.categoria || 'Sem categoria'),
        por('Por unidade', unidadeDe),
        por('Por coletor', (t: any) => nomeColetor(t.coletor)),
        por('Por exame', () => '', (t: any) => t.exames.length ? t.exames : ['Sem exame']),
        por('Por material', (t: any) => t.material || 'Sem material'),
        { titulo: 'Evolução mês a mês', colunas: ['Mês', 'Rejeitados'], linhas: meses.map(([mes, ts]) => [mes.split('-').reverse().join('/'), pct(ts.filter((t: any) => t.resultado === 'rejeitado').map((t: any) => itemTubo(t, t.motivo || '')), ts.length)]) },
      ] }
    }

    if (rel === 'recoletas') {
      const todas = triados.filter((t: any) => t.recoleta_estado && passa(t, t.triado_em) && (noPeriodo(t.triado_em) || t.recoleta_estado === 'pendente'))
      const feitas = todas.filter((t: any) => t.recoleta_estado === 'realizada')
      const tempos = feitas.map((t: any) => ({ t, m: minutosEntre(t.triado_em, t.recoletado_em) })).filter((x: any) => x.m != null)
      const s = estatisticas(tempos.map((x: any) => x.m))
      const pend = todas.filter((t: any) => t.recoleta_estado === 'pendente')
      return { tabelas: [
        { titulo: 'Resumo', colunas: ['Recoletas', 'Realizadas', 'Pendentes', 'Desfeitas', 'Tempo médio até recoletar', 'Mediana', 'P90'], linhas: [[
          num(todas.map((t: any) => itemTubo(t, t.motivo || ''))), num(feitas.map((t: any) => itemTubo(t))), num(pend.map((t: any) => itemTubo(t, `desde ${fmtData(t.triado_em)}`))),
          num(todas.filter((t: any) => t.recoleta_estado === 'desfeita').map((t: any) => itemTubo(t))), duracao(s.media), duracao(s.mediana), duracao(s.p90)]] },
        { titulo: 'Pendentes agora', colunas: ['Tubo', 'Paciente', 'Unidade', 'Motivo', 'Desde'], linhas: pend.map((t: any) => [t.hash, t.paciente || '—', unidadeDe(t), t.motivo || '—', fmtData(t.triado_em)]) },
      ] }
    }

    if (rel === 'ressalvas') {
      const r = triPrincipais.filter((t: any) => t.resultado === 'aceito_ressalva')
      return { tabelas: [
        { titulo: 'Por motivo', colunas: ['Motivo', 'Tubos'], linhas: agrupar(r, (t: any) => t.motivo || 'Sem motivo').map(([k, ts]) => [k, pct(ts.map((t: any) => itemTubo(t)), triPrincipais.length)]) },
        { titulo: 'Lista auditável', colunas: ['Tubo', 'Paciente', 'Motivo', 'Justificativa', 'Aceito por', 'Quando'],
          linhas: r.map((t: any) => [t.hash, t.paciente || '—', t.motivo || '—', t.justificativa || '—', t.triado_por || '—', fmtData(t.triado_em)]) },
      ] }
    }

    if (rel === 'faltantes') {
      const falt = maloteTubos.filter((t: any) => t.status === 'faltante' && t.m.recebido_em && noPeriodo(t.m.recebido_em))
      const ach = falt.filter((t: any) => situacaoFaltante(t) === 'achado'); const ext = falt.filter((t: any) => situacaoFaltante(t) === 'extraviado')
      const linha = (k: string, ts: any[]) => [k, num(ts.map((t: any) => itemTubo(t))), num(ts.filter((t: any) => t.baixado_em).map((t: any) => itemTubo(t, t.baixado_obs || ''))), num(ts.filter((t: any) => !t.baixado_em).map((t: any) => itemTubo(t)))]
      return { tabelas: [
        { titulo: 'Resumo', colunas: ['', 'Faltantes', 'Achados depois', 'Extraviados (sem baixa)'], linhas: [['Total', num(falt.map((t: any) => itemTubo(t))), num(ach.map((t: any) => itemTubo(t, t.baixado_obs || ''))), num(ext.map((t: any) => itemTubo(t)))]] },
        { titulo: 'Por malote', colunas: ['Malote', 'Faltantes', 'Achados depois', 'Extraviados'], linhas: agrupar(falt, (t: any) => `Nº ${t.m.numero} · ${nomeOrig(t.m.origem_id)}`).map(([k, ts]) => linha(k, ts)) },
        { titulo: 'Por rota', colunas: ['Rota', 'Faltantes', 'Achados depois', 'Extraviados'], linhas: agrupar(falt, (t: any) => rota.get(t.rota_id)?.nome || 'Sem rota').map(([k, ts]) => linha(k, ts)) },
      ] }
    }

    if (rel === 'temperatura') {
      const rec = malotes.filter((m: any) => (m.despachado_em && noPeriodo(m.despachado_em)) || (m.recebido_em && noPeriodo(m.recebido_em)))
      const fora = rec.filter((m: any) => m.temp_saida_fora_faixa || tempFora(m.temp_saida, cond.get(m.condicao_id)) || tempFora(m.temp_chegada, cond.get(m.condicao_id)))
      const violados = rec.filter((m: any) => m.lacre_chegada === 'violado')
      const temp = (m: any) => `saída ${m.temp_saida ?? '—'} °C · chegada ${m.temp_chegada ?? '—'} °C`
      const por = (titulo: string, chave: (m: any) => string) => ({ titulo, colunas: [titulo.replace('Por ', ''), 'Fora da faixa'],
        linhas: agrupar(rec, chave).map(([k, ms]) => [k, pct(ms.filter(m => fora.includes(m)).map(m => itemMalote(m, temp(m))), ms.length)]) }) as Tabela
      return { tabelas: [
        { titulo: 'Malotes fora da faixa', colunas: ['Malote', 'Rota', 'Condição', 'Transportador', 'Saída', 'Chegada'],
          linhas: fora.map((m: any) => { const c = cond.get(m.condicao_id); const faixa = c ? ` (faixa ${c.temp_min ?? '—'} a ${c.temp_max ?? '—'})` : ''
            return [{ t: `Nº ${m.numero}`, itens: [itemMalote(m, temp(m))] }, rota.get(m.rota_id)?.nome || '—', (c?.nome || '—') + faixa, m.transportador || '—',
              m.temp_saida == null ? '—' : `${m.temp_saida} °C${m.temp_saida_fora_faixa || tempFora(m.temp_saida, c) ? ' ⚠' : ''}`,
              m.temp_chegada == null ? '—' : `${m.temp_chegada} °C${tempFora(m.temp_chegada, c) ? ' ⚠' : ''}`] }) },
        por('Por rota', (m: any) => rota.get(m.rota_id)?.nome || 'Sem rota'),
        por('Por condição', (m: any) => cond.get(m.condicao_id)?.nome || 'Sem condição'),
        por('Por transportador', (m: any) => m.transportador || 'Sem transportador'),
        { titulo: 'Lacres violados', colunas: ['Malotes recebidos', 'Lacre violado'], linhas: [[num(rec.filter((m: any) => m.recebido_em).map((m: any) => itemMalote(m))), pct(violados.map((m: any) => itemMalote(m)), rec.filter((m: any) => m.recebido_em).length)]] },
      ] }
    }

    if (rel === 'estabilidade') {
      const alerta = triPrincipais.filter((t: any) => t.estabilidade === 'amarelo' || t.estabilidade === 'vermelho')
      const rotulo = (t: any) => t.estabilidade === 'vermelho' ? 'vencido' : 'acima de 80%'
      const por = (titulo: string, chave: (t: any) => string, multi?: (t: any) => string[]) => {
        const g = new Map<string, { am: any[]; vm: any[] }>()
        for (const t of alerta) for (const k of (multi ? multi(t) : [chave(t)])) { const e = g.get(k) || { am: [], vm: [] }; (t.estabilidade === 'vermelho' ? e.vm : e.am).push(t); g.set(k, e) }
        return { titulo, colunas: [titulo.replace('Por ', ''), 'Perto de vencer (>80%)', 'Vencidos'], linhas: [...g.entries()].sort((a, b) => (b[1].am.length + b[1].vm.length) - (a[1].am.length + a[1].vm.length))
          .map(([k, v]) => [k, num(v.am.map((t: any) => itemTubo(t, rotulo(t)))), num(v.vm.map((t: any) => itemTubo(t, rotulo(t))))]) } as Tabela
      }
      return { tabelas: [
        { titulo: 'Resumo', colunas: ['Triados', 'Perto de vencer (>80%)', 'Vencidos'], linhas: [[num(triPrincipais.map((t: any) => itemTubo(t))),
          pct(alerta.filter((t: any) => t.estabilidade === 'amarelo').map((t: any) => itemTubo(t)), triPrincipais.length), pct(alerta.filter((t: any) => t.estabilidade === 'vermelho').map((t: any) => itemTubo(t)), triPrincipais.length)]] },
        por('Por exame', () => '', (t: any) => t.exames.length ? t.exames : ['Sem exame']), por('Por material', (t: any) => t.material || 'Sem material'), por('Por unidade', unidadeDe),
      ] }
    }

    if (rel === 'produtividade') {
      const pessoas = agrupar(tri, (t: any) => t.triado_por || 'Sem nome')
      return { tabelas: [
        { titulo: 'Por pessoa', colunas: ['Pessoa', 'Tubos triados', 'Horas com triagem', 'Tubos por hora'], linhas: pessoas.map(([p, ts]) => {
          const horas = new Set(ts.map((t: any) => `${diaSP(t.triado_em)} ${new Date(t.triado_em).toLocaleString('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false })}`)).size
          return [p, num(ts.map((t: any) => itemTubo(t, fmtData(t.triado_em)))), String(horas), (horas ? ts.length / horas : 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })] }) },
        { titulo: 'Por hora do dia', colunas: ['Hora', 'Tubos triados'], linhas: agrupar(tri, (t: any) => `${new Date(t.triado_em).toLocaleString('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false })}h`)
          .sort((a, b) => a[0].localeCompare(b[0])).map(([h, ts]) => [h, num(ts.map((t: any) => itemTubo(t, t.triado_por || '')))]) },
      ] }
    }

    // pendências agora
    const limMalote = cfg.sem_malote_h * 3_600_000; const limTriar = cfg.nao_triado_h * 3_600_000
    const emMalote = new Set<string>(d.em_malote_recentes || [])
    const triadosHash = new Set<string>((d.triados || []).map((t: any) => t.hash))
    const semMalote: Item[] = []
    for (const p of d.pedidos_recentes || []) {
      if (f.origem !== TODOS && p.origem_id !== f.origem) continue
      if (f.destino !== TODOS && base.origem.get(p.origem_id)?.destino_id !== f.destino) continue
      for (const t of tubosDoPedido({ protocolo: p.protocolo, empresa_seq: p.empresa_seq, lab_guides: p.lab_guides || [], resultados: {}, guardados: [] } as any)) {
        if (!t.coletado || emMalote.has(t.hash) || triadosHash.has(t.hash)) continue
        const col = (p.lab_guides || []).flatMap((g: any) => g.exams || []).find((e: any) => t.exameIds?.includes?.(String(e.examId || e.id)))?.collectedAt
        if (col && agora - new Date(col).getTime() > limMalote) semMalote.push({ codigo: t.hash, descricao: `${p.paciente || ''} · ${nomeOrig(p.origem_id)} · coletado ${fmtData(col)}` })
      }
    }
    const transitoAtras = (d.malotes || []).filter((m: any) => m.status === 'em_transito' && passaMalote(m) && maloteAtrasado(m, rota.get(m.rota_id)?.transito_max_min, agora))
    const naoTriados = mts.filter((t: any) => t.status === 'recebido' && !triadosHash.has(t.hash) && passa(t, t.recebido_em) && (t.recebido_em || t.m.recebido_em) && agora - new Date(t.recebido_em || t.m.recebido_em).getTime() > limTriar)
    return { tabelas: [{ titulo: `Pendências agora (sem malote > ${cfg.sem_malote_h} h · não triados > ${cfg.nao_triado_h} h)`, colunas: ['Pendência', 'Quantidade'], linhas: [
      [`Tubos coletados sem malote há mais de ${cfg.sem_malote_h} h (últimos 3 dias)`, num(semMalote)],
      ['Malotes em trânsito atrasados', num(transitoAtras.map((m: any) => itemMalote(m, `despachado ${fmtData(m.despachado_em)}`)))],
      [`Tubos recebidos e não triados há mais de ${cfg.nao_triado_h} h`, num(naoTriados.map((t: any) => itemTubo(t, `recebido ${fmtData(t.recebido_em || t.m.recebido_em)}`)))],
    ] }] }
  }, [base, d, rel, f, cfg.sem_malote_h, cfg.nao_triado_h]) // eslint-disable-line react-hooks/exhaustive-deps

  const nomeRel = RELATORIOS.find(r => r[0] === rel)?.[1] || ''
  const arquivo = `triagem-${rel}-${de}-a-${ate}`
  const exportarCsv = () => {
    if (!relatorio) return
    const linhas: unknown[][] = [[nomeRel], [`Período ${de.split('-').reverse().join('/')} a ${ate.split('-').reverse().join('/')}`]]
    for (const t of relatorio.tabelas) { linhas.push([], [t.titulo], t.colunas); for (const l of t.linhas) linhas.push(l.map(textoCel)) }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([montarCsv(linhas)], { type: 'text/csv;charset=utf-8' })); a.download = `${arquivo}.csv`; a.click()
  }
  const exportarExcel = () => relatorio && exportarPlanilha(relatorio.tabelas.map(t => ({ nome: t.titulo.replace(/[\\/?*[\]:]/g, ' '),
    linhas: t.linhas.map(l => Object.fromEntries(t.colunas.map((c, i) => [c || 'Item', textoCel(l[i] ?? '')]))) })), `${arquivo}.xlsx`)
  const exportarPdf = async () => { if (area.current) await exportarElementoPdf(area.current, `${arquivo}.pdf`).catch(() => toast.error('Não foi possível gerar o PDF')) }

  const sel = (rotulo: string, valor: string, mudar: (v: string) => void, itens: [string, string][]) => (
    <div className="min-w-[150px] space-y-1"><Label>{rotulo}</Label>
      <Select value={valor} onValueChange={mudar}><SelectTrigger aria-label={rotulo}><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value={TODOS}>Todos</SelectItem>{itens.map(([v, t]) => <SelectItem key={v} value={v}>{t}</SelectItem>)}</SelectContent></Select></div>)
  const origens: any[] = d?.origens || []

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[230px] space-y-1"><Label>Relatório</Label>
          <Select value={rel} onValueChange={v => setRel(v as Rel)}><SelectTrigger aria-label="Relatório"><SelectValue /></SelectTrigger>
            <SelectContent>{RELATORIOS.map(([v, t]) => <SelectItem key={v} value={v}>{t}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1"><Label htmlFor="rel-de">De</Label><Input id="rel-de" type="date" value={de} onChange={e => setDe(e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor="rel-ate">Até</Label><Input id="rel-ate" type="date" value={ate} onChange={e => setAte(e.target.value)} /></div>
        {sel('Unidade de origem', f.origem, v => setF({ ...f, origem: v }), origens.filter(o => !o.papel_laboratorio).map(o => [o.id, o.nome]))}
        {sel('Unidade de destino', f.destino, v => setF({ ...f, destino: v }), origens.filter(o => o.papel_laboratorio).map(o => [o.id, o.nome]))}
        {sel('Rota', f.rota, v => setF({ ...f, rota: v }), (d?.rotas || []).map((r: any) => [r.id, r.nome]))}
        {sel('Turno', f.turno, v => setF({ ...f, turno: v }), Object.entries(TURNOS) as [string, string][])}
        {sel('Bancada', f.bancada, v => setF({ ...f, bancada: v }), opcoes.bancadas.map(b => [b, b]))}
        {sel('Coletor', f.coletor, v => setF({ ...f, coletor: v }), opcoes.coletores.map(c => [c, c]))}
        <div className="space-y-1"><Label htmlFor="rel-exame">Exame</Label><Input id="rel-exame" placeholder="Nome do exame" value={f.exame} onChange={e => setF({ ...f, exame: e.target.value })} /></div>
        <div className="ml-auto flex flex-wrap gap-2">
          {isAdmin && <Button variant="ghost" size="sm" onClick={() => setCfgAberta(true)}><Settings2 className="mr-1 h-4 w-4" />Turnos e pendências</Button>}
          <Button variant="outline" size="sm" disabled={!relatorio} onClick={exportarExcel}><Download className="mr-1 h-4 w-4" />Excel</Button>
          <Button variant="outline" size="sm" disabled={!relatorio} onClick={exportarCsv}><Download className="mr-1 h-4 w-4" />CSV</Button>
          <Button variant="outline" size="sm" disabled={!relatorio} onClick={() => void exportarPdf()}><FileText className="mr-1 h-4 w-4" />PDF</Button>
        </div>
      </Card>
      {q.isLoading ? <Skeleton className="h-64 rounded-2xl" />
        : q.error ? <Card className="p-4 text-sm text-destructive">{String((q.error as any)?.message || 'Não foi possível carregar o relatório agora.')}</Card>
        : relatorio && (
          <div ref={area} className="space-y-4 bg-background">
            <h2 className="text-lg font-semibold">{nomeRel} · {de.split('-').reverse().join('/')} a {ate.split('-').reverse().join('/')}</h2>
            {relatorio.grafico && relatorio.grafico.dados.length > 0 && (
              <Card className="h-72 p-4"><ResponsiveContainer width="100%" height="100%"><BarChart data={relatorio.grafico.dados}>
                <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="dia" /><YAxis allowDecimals={false} /><Tooltip /><Legend />
                {relatorio.grafico.series.map((s, i) => <Bar key={s} dataKey={s} fill={['#00D4FF', '#3B82F6', '#7B2FF7', '#10B981'][i % 4]} />)}
              </BarChart></ResponsiveContainer></Card>)}
            {relatorio.tabelas.map(t => (
              <Card key={t.titulo} className="overflow-x-auto">
                <p className="px-4 pt-4 text-sm font-semibold">{t.titulo}</p>
                {t.linhas.length === 0 ? <p className="p-4 text-sm text-muted-foreground">Sem registros no período.</p> : (
                  <table className="w-full text-sm"><thead className="text-left text-xs uppercase text-muted-foreground"><tr>{t.colunas.map(c => <th key={c} className="p-3">{c}</th>)}</tr></thead>
                    <tbody>{t.linhas.map((l, i) => <tr key={i} className="border-t">{l.map((c, j) => <td key={j} className="p-3">
                      {typeof c === 'object' ? (c.itens.length ? <button className="font-medium text-primary underline-offset-2 hover:underline" onClick={() => setLista({ titulo: `${t.titulo} · ${textoCel(l[0])} · ${t.colunas[j]}`, itens: c.itens })}>{c.t}</button> : c.t) : c}
                    </td>)}</tr>)}</tbody></table>)}
              </Card>))}
          </div>)}
      <Dialog open={!!lista} onOpenChange={o => !o && setLista(null)}>
        <DialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto"><DialogHeader><DialogTitle>{lista?.titulo} ({lista?.itens.length})</DialogTitle></DialogHeader>
          <ul className="divide-y text-sm">{lista?.itens.map((it, i) => <li key={i} className="py-2"><span className="font-mono font-semibold">{it.codigo}</span> <span className="text-muted-foreground">{it.descricao}</span></li>)}</ul>
        </DialogContent>
      </Dialog>
      {cfgAberta && <ConfigDialog atual={cfg} fechar={() => setCfgAberta(false)} salvo={() => { setCfgAberta(false); void q.refetch() }} />}
    </div>
  )
}

function ConfigDialog({ atual, fechar, salvo }: { atual: ConfigRel; fechar: () => void; salvo: () => void }) {
  const [c, setC] = useState(atual)
  const salvar = async () => {
    const { error } = await db.rpc('triagem_relatorio_config_definir', { p_config: c })
    if (error) { toast.error(error.message || 'Não foi possível salvar'); return }
    toast.success('Configuração salva'); salvo()
  }
  const campo = (k: keyof ConfigRel, rotulo: string, tipo: 'time' | 'number') => (
    <div className="space-y-1"><Label htmlFor={`cfg-${k}`}>{rotulo}</Label>
      <Input id={`cfg-${k}`} type={tipo} min={tipo === 'number' ? 0.5 : undefined} step={tipo === 'number' ? 0.5 : undefined} value={String(c[k])}
        onChange={e => setC({ ...c, [k]: tipo === 'number' ? Number(e.target.value) : e.target.value })} /></div>)
  return (
    <Dialog open onOpenChange={o => !o && fechar()}>
      <DialogContent><DialogHeader><DialogTitle>Turnos e pendências</DialogTitle></DialogHeader>
        <div className="grid grid-cols-3 gap-3">{campo('manha', 'Manhã começa', 'time')}{campo('tarde', 'Tarde começa', 'time')}{campo('noite', 'Noite começa', 'time')}</div>
        <div className="grid grid-cols-2 gap-3">{campo('sem_malote_h', 'Sem malote há mais de (h)', 'number')}{campo('nao_triado_h', 'Não triado há mais de (h)', 'number')}</div>
        <DialogFooter><Button variant="outline" onClick={fechar}>Cancelar</Button><Button onClick={() => void salvar()}>Salvar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
