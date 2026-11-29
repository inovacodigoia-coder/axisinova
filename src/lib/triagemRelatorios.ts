/** Regras dos relatórios da Triagem Lab (T06). Tudo vem dos registros reais devolvidos por triagem_relatorio. */
export interface ConfigRel { manha: string; tarde: string; noite: string; sem_malote_h: number; nao_triado_h: number }
export const CONFIG_PADRAO: ConfigRel = { manha: '06:00', tarde: '12:00', noite: '18:00', sem_malote_h: 2, nao_triado_h: 2 }
export type Turno = 'manha' | 'tarde' | 'noite'
export const TURNOS: Record<Turno, string> = { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' }

const TZ = 'America/Sao_Paulo'
/** Dia (aaaa-mm-dd) e hora (HH:MM) no fuso do laboratório. */
export function diaSP(iso: string | null | undefined): string {
  if (!iso) return ''
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso))
}
export function horaSP(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso))
}
/** Turno pelos horários do laboratório: antes do início da manhã conta como noite (madrugada). */
export function turnoDe(iso: string | null | undefined, cfg: ConfigRel = CONFIG_PADRAO): Turno | null {
  if (!iso) return null
  const h = horaSP(iso)
  if (h >= cfg.manha && h < cfg.tarde) return 'manha'
  if (h >= cfg.tarde && h < cfg.noite) return 'tarde'
  return 'noite'
}

/** Média, mediana e percentil 90 (método do posto mais próximo). */
export function estatisticas(valores: number[]) {
  const v = valores.filter(x => Number.isFinite(x)).sort((a, b) => a - b)
  if (!v.length) return { n: 0, media: null as number | null, mediana: null as number | null, p90: null as number | null }
  const meio = Math.floor(v.length / 2)
  const mediana = v.length % 2 ? v[meio] : (v[meio - 1] + v[meio]) / 2
  const p90 = v[Math.max(0, Math.ceil(0.9 * v.length) - 1)]
  return { n: v.length, media: v.reduce((a, b) => a + b, 0) / v.length, mediana, p90 }
}

export function minutosEntre(de: string | null | undefined, ate: string | null | undefined): number | null {
  if (!de || !ate) return null
  const m = (new Date(ate).getTime() - new Date(de).getTime()) / 60_000
  return Number.isFinite(m) && m >= 0 ? m : null
}

const fmtInt = (n: number) => n.toLocaleString('pt-BR')
/** Percentual com o número absoluto: "2,1% (37 de 1.760)". */
export function pctTexto(parte: number, total: number): string {
  const pct = total > 0 ? (parte / total) * 100 : 0
  return `${pct.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}% (${fmtInt(parte)} de ${fmtInt(total)})`
}

/** Temperatura fora da faixa da condição (sem limite configurado não acusa). */
export function tempFora(temp: number | null | undefined, cond: { temp_min?: number | null; temp_max?: number | null } | null | undefined): boolean {
  if (temp == null || !cond) return false
  return (cond.temp_min != null && temp < Number(cond.temp_min)) || (cond.temp_max != null && temp > Number(cond.temp_max))
}

/** Malote passou do tempo máximo da rota (pelo trânsito gravado ou, em trânsito, até agora). */
export function maloteAtrasado(m: { despachado_em?: string | null; recebido_em?: string | null; transito_min?: number | null }, maxMin: number | null | undefined, agora = Date.now()): boolean {
  if (!maxMin || !m.despachado_em) return false
  const t = m.transito_min ?? minutosEntre(m.despachado_em, m.recebido_em || new Date(agora).toISOString())
  return t != null && t > maxMin
}

/** Agrupa e conta, ordenando do maior para o menor. */
export function agrupar<T>(xs: T[], chave: (x: T) => string): [string, T[]][] {
  const g = new Map<string, T[]>()
  for (const x of xs) { const k = chave(x) || '—'; g.set(k, [...(g.get(k) || []), x]) }
  return [...g.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
}

/** Faltante sem baixa = extraviado; com baixa = achado depois. */
export function situacaoFaltante(t: { status: string; baixado_em?: string | null }): 'achado' | 'extraviado' | null {
  if (t.status !== 'faltante') return null
  return t.baixado_em ? 'achado' : 'extraviado'
}

export function nomeColetor(c: unknown): string {
  if (!c) return 'Sem coletor'
  if (typeof c === 'string') return c
  const o = c as any
  return String(o.name || o.nome || o.userName || o.id || 'Sem coletor')
}

export function duracao(min: number | null): string {
  if (min == null) return '—'
  const m = Math.round(min)
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`
}
