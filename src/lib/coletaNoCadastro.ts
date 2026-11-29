/**
 * "Coletado = Sim" no cadastro: só onde a Triagem está ligada, carimba collectedAt
 * com o horário atual. Nunca sobrescreve um horário já gravado (coleta programada
 * ou exame editado) e não mexe no status do pedido.
 */
export function carimboColetaCadastro(
  coletado: boolean,
  triagemAtiva: boolean,
  collectedAtAtual: string | null | undefined,
  agora: Date = new Date(),
): string | null | undefined {
  if (collectedAtAtual) return collectedAtAtual
  if (!coletado || !triagemAtiva) return collectedAtAtual
  return agora.toISOString()
}
