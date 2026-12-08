import type { ResolvedParam } from './examParameters'
import { differentialCell, hematologyNumber, isAbsolute } from './hematologyDifferential'

/**
 * Aparelho de 5 partes: a diferencial (%) é a leitura real do aparelho e nunca é estimada.
 * Só preenche Bastonetes (%) = 0 quando o aparelho não enviou e há leucócitos recebidos
 * (aparelho não separa bastonetes; valor manual > 0 continua sendo lâmina).
 */
export function ajusteDiferencial5Partes(params: ResolvedParam[], instrument: Record<string, string>): Record<string, string> | null {
  const temDiferencial = params.some(p => differentialCell(p) && !isAbsolute(p) && hematologyNumber(instrument[p.id]) != null)
  if (!temDiferencial) return null
  const bast = params.find(p => differentialCell(p) === 'bands' && !isAbsolute(p))
  if (!bast || hematologyNumber(instrument[bast.id]) != null) return null
  return { [bast.id]: '0' }
}
