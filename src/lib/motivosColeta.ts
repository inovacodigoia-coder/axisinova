export type TelaMotivoColeta = 'coleta' | 'triagem'
export type FiltroTelaMotivo = 'todas' | TelaMotivoColeta
export type TipoMotivoColeta = 'cancelar' | 'adiar' | 'rejeitar' | 'ressalva'

export type MotivoColeta = {
  id?: string
  tipo: string
  descricao: string
  categoria: string | null
  gera_recoleta: boolean
  texto_ressalva: string | null
  exige_justificativa: boolean
  ativo: boolean
  ordem?: number
  aparece_coleta: boolean
  aparece_triagem: boolean
}

export const TIPOS_MOTIVO = [
  { v: 'cancelar', l: 'Cancelar', cls: 'bg-destructive text-destructive-foreground' },
  { v: 'adiar', l: 'Adiar', cls: 'bg-warning text-warning-foreground' },
  { v: 'rejeitar', l: 'Rejeitar', cls: 'bg-destructive/80 text-destructive-foreground' },
  { v: 'ressalva', l: 'Ressalva', cls: 'bg-primary text-primary-foreground' },
] as const

export const CATEGORIAS_MOTIVO = [
  ['hemolise', 'Hemólise'], ['coagulo', 'Coágulo'], ['volume', 'Volume insuficiente'], ['identificacao', 'Identificação (ilegível/ausente/divergente)'],
  ['tubo_errado', 'Tubo/material errado'], ['vazamento', 'Vazamento/tubo quebrado'], ['temperatura', 'Temperatura fora da faixa'],
  ['estabilidade', 'Estabilidade vencida'], ['lipemia', 'Lipemia'], ['ictericia', 'Icterícia'], ['outros', 'Outros'],
] as const

export const COLUNA_APARECE_EM: Record<TelaMotivoColeta, 'aparece_coleta' | 'aparece_triagem'> = {
  coleta: 'aparece_coleta',
  triagem: 'aparece_triagem',
}

export const telasIniciaisPorTipo = (tipo: string) => ({
  aparece_coleta: tipo === 'cancelar' || tipo === 'adiar',
  aparece_triagem: tipo === 'rejeitar' || tipo === 'ressalva',
})

export function filtrarMotivosPorTela<T extends Pick<MotivoColeta, 'ativo' | 'aparece_coleta' | 'aparece_triagem'>>(
  motivos: T[],
  tela: FiltroTelaMotivo = 'todas',
  somenteAtivos = false,
) {
  return motivos.filter(motivo =>
    (!somenteAtivos || motivo.ativo) &&
    (tela === 'todas' || motivo[COLUNA_APARECE_EM[tela]]),
  )
}

export function validarApareceEm(motivo: Pick<MotivoColeta, 'tipo' | 'aparece_coleta' | 'aparece_triagem'>) {
  if (!motivo.aparece_coleta && !motivo.aparece_triagem) return 'Marque ao menos uma tela em "Aparece em"'
  if (motivo.tipo === 'ressalva' && (motivo.aparece_coleta || !motivo.aparece_triagem)) {
    return 'Ressalva só pode ser usada na Triagem Lab'
  }
  return null
}
