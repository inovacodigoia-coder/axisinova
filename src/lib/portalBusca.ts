import { differenceInCalendarDays, parseISO } from 'date-fns'

export function normalizarNomePortal(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

/** Trinta datas inclusivas; a busca nominal tem prioridade sobre o período. */
export function erroPeriodoPortal(inicio: string, fim: string, nome = ''): string | null {
  if (normalizarNomePortal(nome)) return null
  if (!inicio || !fim) return 'Informe a data inicial e a data final.'
  const dias = differenceInCalendarDays(parseISO(fim), parseISO(inicio))
  if (!Number.isFinite(dias)) return 'Informe datas válidas.'
  if (dias < 0) return 'A data final deve ser igual ou posterior à data inicial.'
  if (dias > 29) return 'Selecione um período de no máximo 30 dias.'
  return null
}