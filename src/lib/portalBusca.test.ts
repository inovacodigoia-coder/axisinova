import { describe, expect, it } from 'vitest'
import { erroPeriodoPortal, normalizarNomePortal } from './portalBusca'

describe('Busca dos Portais Externos', () => {
  it('João e Joao são a mesma busca, independentemente das maiúsculas', () => {
    expect(normalizarNomePortal(' JOÃO ')).toBe(normalizarNomePortal('Joao'))
  })
  it('aceita exatamente 30 datas inclusivas', () => {
    expect(erroPeriodoPortal('2026-11-04', '2026-12-03')).toBeNull()
  })
  it('recusa 31 datas', () => {
    expect(erroPeriodoPortal('2026-11-03', '2026-12-03')).not.toBeNull()
  })
  it('busca por nome ignora período mesmo se o cadastro estiver fora dele', () => {
    expect(erroPeriodoPortal('2026-01-01', '2026-12-03', 'João')).toBeNull()
  })
  it('recusa datas invertidas e período incompleto sem busca nominal', () => {
    expect(erroPeriodoPortal('2026-12-03', '2026-12-02')).not.toBeNull()
    expect(erroPeriodoPortal('', '2026-12-03')).not.toBeNull()
  })
})