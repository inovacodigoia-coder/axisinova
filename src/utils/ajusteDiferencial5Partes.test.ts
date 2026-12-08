import { describe, expect, it } from 'vitest'
import type { ResolvedParam } from './examParameters'
import { ajusteDiferencial5Partes } from './ajusteDiferencial5Partes'

const names = ['Leucócitos totais', 'Neutrófilos segmentados (%)', 'Neutrófilos bastonetes (%)', 'Linfócitos (%)', 'Monócitos (%)', 'Eosinófilos (%)', 'Basófilos (%)']
const params: ResolvedParam[] = names.map((name, i) => ({ id: String(i), name, unit: i ? '%' : '/mm³', reference: '', isCalculated: false }))

describe('regra de 5 partes', () => {
  it('bastonetes vira 0 quando o aparelho mandou a diferencial sem bastonetes', () => {
    expect(ajusteDiferencial5Partes(params, { '0': '7000', '1': '60', '3': '30', '4': '7', '5': '2', '6': '1' })).toEqual({ '2': '0' })
  })
  it('não mexe em nenhuma célula enviada pelo aparelho', () => {
    expect(ajusteDiferencial5Partes(params, { '0': '7000', '1': '58', '2': '2', '3': '30' })).toBeNull()
  })
  it('sem diferencial do aparelho não preenche nada', () => {
    expect(ajusteDiferencial5Partes(params, { '0': '7000' })).toBeNull()
  })
})
