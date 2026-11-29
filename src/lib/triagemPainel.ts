import { horasEstabilidade, pctEstabilidade, tipoCondicao, type Estabilidade } from '@/lib/triagemMalote'

/** Malote a caminho: previsão = despacho + tempo máximo da rota; atrasado quando passou da previsão. */
export function situacaoMalote(despachadoEm: string | null, transitoMaxMin: number | null, agora = Date.now()) {
  if (!despachadoEm || !transitoMaxMin) return { previsao: null as Date | null, pct: null as number | null, atrasado: false }
  const ini = new Date(despachadoEm).getTime()
  const fim = ini + transitoMaxMin * 60_000
  return { previsao: new Date(fim), pct: (agora - ini) / (fim - ini), atrasado: agora > fim }
}

export type NivelEstab = 'amarelo' | 'vermelho'
/** Estabilidade no painel: acima de 80% amarelo, acima de 100% vencido (vermelho). */
export function nivelEstab(pct: number | null): NivelEstab | null {
  if (pct == null) return null
  return pct > 1 ? 'vermelho' : pct > 0.8 ? 'amarelo' : null
}

/** Minutos que faltam para vencer (negativo = vencido há). */
export function minutosRestantes(coletadoEm: string | null, horas: number | null, agora = Date.now()): number | null {
  if (!coletadoEm || !horas) return null
  return Math.round((new Date(coletadoEm).getTime() + horas * 3_600_000 - agora) / 60_000)
}

export function pctEstabTubo(coletadoEm: string | null, condicao: string | null, material: Estabilidade | null, agora = Date.now()) {
  const horas = horasEstabilidade(tipoCondicao(condicao || undefined), material, [])
  return { horas, pct: pctEstabilidade(coletadoEm, horas, agora) }
}

/** % rejeitados sobre os triados (0 quando nada triado). */
export function pctRejeitados(rejeitados: number, triados: number): number {
  return triados > 0 ? Math.round((rejeitados / triados) * 100) : 0
}

export function duracaoTexto(min: number): string {
  const m = Math.abs(Math.round(min))
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`
}
