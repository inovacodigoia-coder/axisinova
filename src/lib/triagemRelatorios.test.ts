import { describe, expect, it } from 'vitest'
import { estatisticas, maloteAtrasado, pctTexto, situacaoFaltante, tempFora, turnoDe, minutosEntre } from './triagemRelatorios'

describe('relatórios da triagem', () => {
  it('percentual mostra o absoluto', () => {
    expect(pctTexto(37, 1760)).toBe('2,1% (37 de 1.760)')
    expect(pctTexto(0, 0)).toBe('0,0% (0 de 0)')
  })
  it('média, mediana e percentil 90', () => {
    const s = estatisticas([10, 20, 30, 40, 50, 60, 70, 80, 90, 100])
    expect(s.media).toBe(55); expect(s.mediana).toBe(55); expect(s.p90).toBe(90)
    expect(estatisticas([]).media).toBeNull()
  })
  it('turno pelos horários do laboratório (Brasília)', () => {
    expect(turnoDe('2026-11-29T10:00:00Z')).toBe('manha') // 07:00
    expect(turnoDe('2026-11-29T16:00:00Z')).toBe('tarde') // 13:00
    expect(turnoDe('2026-11-29T22:00:00Z')).toBe('noite') // 19:00
    expect(turnoDe('2026-11-29T07:00:00Z')).toBe('noite') // 04:00 madrugada
  })
  it('temperatura fora da faixa (12 °C e 30 °C num refrigerado 2–8)', () => {
    const ref = { temp_min: 2, temp_max: 8 }
    expect(tempFora(12, ref)).toBe(true); expect(tempFora(30, ref)).toBe(true); expect(tempFora(5, ref)).toBe(false)
    expect(tempFora(30, null)).toBe(false)
  })
  it('atraso pelo tempo máximo da rota', () => {
    expect(maloteAtrasado({ despachado_em: '2026-11-29T10:00:00Z', transito_min: 61 }, 60)).toBe(true)
    expect(maloteAtrasado({ despachado_em: '2026-11-29T10:00:00Z', transito_min: 60 }, 60)).toBe(false)
    expect(maloteAtrasado({ despachado_em: '2026-11-29T10:00:00Z' }, 1, new Date('2026-11-29T10:02:00Z').getTime())).toBe(true)
  })
  it('faltante achado x extraviado', () => {
    expect(situacaoFaltante({ status: 'faltante', baixado_em: '2026-11-29T10:00:00Z' })).toBe('achado')
    expect(situacaoFaltante({ status: 'faltante' })).toBe('extraviado')
    expect(situacaoFaltante({ status: 'recebido' })).toBeNull()
  })
  it('tempo entre datas ignora ordem invertida', () => {
    expect(minutosEntre('2026-11-29T10:00:00Z', '2026-11-29T10:30:00Z')).toBe(30)
    expect(minutosEntre('2026-11-29T10:30:00Z', '2026-11-29T10:00:00Z')).toBeNull()
  })
})
