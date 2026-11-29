import { describe, it, expect } from 'vitest'
import { carimboColetaCadastro } from './coletaNoCadastro'
const agora = new Date('2026-11-29T14:26:00.000Z')
describe('carimboColetaCadastro', () => {
  it('carimba o horário atual quando coletado e triagem ligada', () => {
    expect(carimboColetaCadastro(true, true, null, agora)).toBe('2026-11-29T14:26:00.000Z')
  })
  it('não carimba quando a triagem está desligada na empresa', () => {
    expect(carimboColetaCadastro(true, false, null, agora)).toBeNull()
  })
  it('não carimba quando não foi coletado', () => {
    expect(carimboColetaCadastro(false, true, undefined, agora)).toBeUndefined()
  })
  it('preserva horário já gravado', () => {
    expect(carimboColetaCadastro(true, true, '2026-11-20T10:00:00.000Z', agora)).toBe('2026-11-20T10:00:00.000Z')
  })
})
