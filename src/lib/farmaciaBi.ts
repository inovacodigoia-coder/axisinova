/** Tipos de movimentação do BI da Farmácia; a classificação é feita no banco (farmacia__bi_classe). */
export const CLASSES_BI = [
  { id: 'entrada_almoxarifado', rotulo: 'Entrada do Almoxarifado', sentido: 1 },
  { id: 'transferencia_recebida', rotulo: 'Transferência recebida', sentido: 1 },
  { id: 'ajuste_entrada', rotulo: 'Ajuste positivo', sentido: 1 },
  { id: 'outra_entrada', rotulo: 'Outra entrada', sentido: 1 },
  { id: 'transferencia_enviada', rotulo: 'Transferência enviada', sentido: -1 },
  { id: 'dispensacao_prescricao', rotulo: 'Dispensação (prescrição)', sentido: -1 },
  { id: 'dispensacao_balcao', rotulo: 'Dispensação (balcão)', sentido: -1 },
  { id: 'ajuste_saida', rotulo: 'Ajuste negativo', sentido: -1 },
  { id: 'outra_saida', rotulo: 'Outra saída', sentido: -1 },
] as const
export const rotuloClasse = (id: string) => CLASSES_BI.find(c => c.id === id)?.rotulo ?? id
