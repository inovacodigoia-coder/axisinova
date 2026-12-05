import { describe, expect, it } from 'vitest'
import {
  generateSandboxCpfs, sandboxCpfAllowed, sandboxCredentialMatches,
  sandboxCredentialPrefixes, validSandboxCpf,
} from '../../supabase/functions/_shared/partnerSandbox'

describe('Etapa 7 — regras de homologação sem dados operacionais', () => {
  const cpfs = generateSandboxCpfs()
  it('gera exatamente 20 CPFs distintos com dígitos verificadores válidos', () => {
    expect(cpfs).toHaveLength(20)
    expect(new Set(cpfs).size).toBe(20)
    for (const cpf of cpfs) expect(validSandboxCpf(cpf)).toBe(true)
  })
  it('recusa CPF válido fora da lista somente na homologação', () => {
    expect(sandboxCpfAllowed(true, '12345678909', cpfs)).toBe(false)
    expect(sandboxCpfAllowed(false, '12345678909', cpfs)).toBe(true)
  })
  it('aceita CPF permitido e recusa CPF com dígito adulterado', () => {
    const cpf = cpfs[0]
    expect(sandboxCpfAllowed(true, cpf, cpfs)).toBe(true)
    expect(sandboxCpfAllowed(true, '00000000000', ['00000000000'])).toBe(false)
  })
  it('credencial de teste funciona só na empresa sandbox', () => {
    const input = { partner: true, clientId: 'axis_cid_test_fixture', clientSecret: 'axis_sec_test_fixture' }
    expect(sandboxCredentialMatches({ ...input, sandbox: true })).toBe(true)
    expect(sandboxCredentialMatches({ ...input, sandbox: false })).toBe(false)
  })
  it('credencial de produção não funciona na empresa sandbox', () => {
    const input = { partner: true, clientId: 'axis_cid_fixture', clientSecret: 'axis_sec_fixture' }
    expect(sandboxCredentialMatches({ ...input, sandbox: true })).toBe(false)
    expect(sandboxCredentialMatches({ ...input, sandbox: false })).toBe(true)
  })
  it('recusa combinação de client de teste e secret de produção', () => {
    expect(sandboxCredentialMatches({ sandbox: true, partner: true, clientId: 'axis_cid_test_fixture', clientSecret: 'axis_sec_fixture' })).toBe(false)
  })
  it('validação Bearer confere o prefixo do client mesmo sem receber o secret', () => {
    expect(sandboxCredentialMatches({ sandbox: true, partner: true, clientId: 'axis_cid_fixture' })).toBe(false)
    expect(sandboxCredentialMatches({ sandbox: true, partner: true, clientId: 'axis_cid_test_fixture' })).toBe(true)
  })
  it('preserva prefixos e autenticação de equipamentos', () => {
    expect(sandboxCredentialPrefixes(true, false)).toEqual({ client: 'axis_cid_', secret: 'axis_sec_' })
    expect(sandboxCredentialMatches({ sandbox: true, partner: false, clientId: 'axis_cid_fixture' })).toBe(true)
    expect(sandboxCredentialPrefixes(true, true)).toEqual({ client: 'axis_cid_test_', secret: 'axis_sec_test_' })
  })
})