import { describe, expect, it } from 'vitest'
import { duracaoTexto, minutosRestantes, nivelEstab, pctRejeitados, situacaoMalote } from './triagemPainel'

describe('painel da triagem', () => {
  const t0 = new Date('2026-11-29T10:00:00Z').getTime()
  it('malote fica atrasado só depois do tempo máximo da rota', () => {
    expect(situacaoMalote(new Date(t0).toISOString(), 1, t0 + 59_000).atrasado).toBe(false)
    expect(situacaoMalote(new Date(t0).toISOString(), 1, t0 + 61_000).atrasado).toBe(true)
    expect(situacaoMalote(new Date(t0).toISOString(), 60, t0).previsao?.getTime()).toBe(t0 + 3_600_000)
  })
  it('estabilidade: acima de 80% amarelo, acima de 100% vermelho', () => {
    expect(nivelEstab(0.8)).toBeNull()
    expect(nivelEstab(0.81)).toBe('amarelo')
    expect(nivelEstab(1.01)).toBe('vermelho')
  })
  it('tempo que falta para vencer', () => {
    expect(minutosRestantes(new Date(t0).toISOString(), 2, t0 + 3_600_000)).toBe(60)
    expect(minutosRestantes(new Date(t0).toISOString(), 1, t0 + 2 * 3_600_000)).toBe(-60)
  })
  it('percentual de rejeitados', () => {
    expect(pctRejeitados(1, 4)).toBe(25)
    expect(pctRejeitados(0, 0)).toBe(0)
  })
  it('duração', () => { expect(duracaoTexto(125)).toBe('2 h 05') })
})
