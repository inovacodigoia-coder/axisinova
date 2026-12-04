import { describe, expect, it } from 'vitest'
import { alternarMaterialCatalogo, materialPadraoCatalogo } from './catalogoMaterial'

describe('material do catálogo', () => {
  it('Soro selecionado substitui o texto antigo composto', () => {
    expect(materialPadraoCatalogo(['Soro'], 'Soro / Plasma / Urina')).toBe('Soro')
  })
  it('remover o material padrão escolhe um dos restantes', () => {
    expect(alternarMaterialCatalogo(['Urina', 'Soro'], 'Urina', 'Urina')).toEqual({ selectedMaterials: ['Soro'], defaultMaterial: 'Soro' })
  })
  it('primeiro material passa a ser o padrão', () => {
    expect(alternarMaterialCatalogo([], '', 'Soro').defaultMaterial).toBe('Soro')
  })
  it('adicionar outro material preserva o padrão aceito', () => {
    expect(alternarMaterialCatalogo(['Soro'], 'Soro', 'Plasma').defaultMaterial).toBe('Soro')
  })
  it('remover o último material limpa o padrão', () => {
    expect(alternarMaterialCatalogo(['Soro'], 'Soro', 'Soro')).toEqual({ selectedMaterials: [], defaultMaterial: '' })
  })
  it('preserva material de catálogo legado sem lista', () => {
    expect(materialPadraoCatalogo([], 'Sangue Total')).toBe('Sangue Total')
  })
})