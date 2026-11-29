import { describe, it, expect } from 'vitest'
import { avisoEstabilidade, horasEstabilidade, proximaSaida, temperaturaForaDaFaixa, tipoCondicao } from './triagemMalote'

describe('malote T02', () => {
  it('30 °C é fora da faixa de Ambiente 15–25', () => {
    expect(temperaturaForaDaFaixa(30, { temp_min: 15, temp_max: 25 })).toBe(true)
    expect(temperaturaForaDaFaixa(20, { temp_min: 15, temp_max: 25 })).toBe(false)
  })
  it('estabilidade: amarelo acima de 80%, vermelho acima de 100%', () => {
    const agora = new Date('2026-11-28T12:00:00Z').getTime()
    expect(avisoEstabilidade('2026-11-28T03:00:00Z', 10, agora)).toBe('amarelo')
    expect(avisoEstabilidade('2026-11-28T01:00:00Z', 10, agora)).toBe('vermelho')
    expect(avisoEstabilidade('2026-11-28T06:00:00Z', 10, agora)).toBeNull()
  })
  it('exame sobrescreve o material e vale a menor estabilidade', () => {
    expect(horasEstabilidade('refrigerado', { estab_refrigerado_h: 48 }, [{ estab_refrigerado_h: 24 }, { estab_refrigerado_h: 12 }])).toBe(12)
    expect(horasEstabilidade('ambiente', { estab_ambiente_h: 8 }, [{}])).toBe(8)
    expect(tipoCondicao('REFRIGERADO 2–8 °C')).toBe('refrigerado')
  })
  it('próximo horário vem dos horários cadastrados, sem padrão', () => {
    const agora = new Date(2026, 10, 27, 10, 30) // sexta
    expect(proximaSaida(['09:00', '14:00'], [1, 2, 3, 4, 5], agora)?.getHours()).toBe(14)
    expect(proximaSaida([], null, agora)).toBeNull()
  })
})

import { atrasado, destinosDoTubo, ordenarFila, precisaAliquota, previsaoChegada } from './triagemMalote'
describe('T03 triagem', () => {
  it('tubo com 2 bancadas pede alíquota; apoio mostra o laboratório', () => {
    const d = destinosDoTubo([{ bancadaId: 'b1', bancadaNome: 'Bioquímica' }, { bancadaTipo: 'apoio', apoioId: 'p', apoioNome: 'Pardini' }, { bancadaId: 'b1', bancadaNome: 'Bioquímica' }])
    expect(d.map(x => x.nome)).toEqual(['BIOQUÍMICA', 'APOIO: PARDINI'])
    expect(precisaAliquota(d)).toBe(true)
    expect(precisaAliquota(destinosDoTubo([{ bancadaId: 'b1', bancadaNome: 'Bioquímica' }, { bancadaId: 'b2', bancadaNome: 'X', cancelled: true }]))).toBe(false)
  })
  it('atrasado quando passa do tempo máximo da rota', () => {
    const p = previsaoChegada('2026-11-28T10:00:00Z', 60)
    expect(atrasado(p, new Date('2026-11-28T11:01:00Z').getTime())).toBe(true)
    expect(atrasado(p, new Date('2026-11-28T10:59:00Z').getTime())).toBe(false)
  })
  it('fila: urgentes primeiro, depois estabilidade mais perto de vencer', () => {
    const f = ordenarFila([{ id: 'a', urgente: false, pctEstab: 0.9 }, { id: 'b', urgente: true, pctEstab: 0.1 }, { id: 'c', urgente: false, pctEstab: null }, { id: 'd', urgente: false, pctEstab: 1.2 }])
    expect(f.map(x => x.id)).toEqual(['b', 'd', 'a', 'c'])
  })
})
