const normalizar = (valor: string) => valor.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** O padrão deve continuar entre os materiais aceitos; preserva catálogos legados sem seleção. */
export function materialPadraoCatalogo(selecionados: string[], padrao: string): string {
  if (!selecionados.length) return padrao
  return selecionados.find(material => normalizar(material) === normalizar(padrao)) || selecionados[0]
}

export function alternarMaterialCatalogo(selecionados: string[], padrao: string, material: string) {
  const marcado = selecionados.some(item => normalizar(item) === normalizar(material))
  const selectedMaterials = marcado
    ? selecionados.filter(item => normalizar(item) !== normalizar(material))
    : [...selecionados, material]
  return { selectedMaterials, defaultMaterial: selectedMaterials.length ? materialPadraoCatalogo(selectedMaterials, padrao) : '' }
}