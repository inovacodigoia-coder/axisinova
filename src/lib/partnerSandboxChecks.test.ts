import { describe, expect, it, vi } from 'vitest'
import { runSandboxChecks, sandboxTestClient } from './partnerSandboxChecks'
import { generateSandboxCpfs } from '../../supabase/functions/_shared/partnerSandbox'
import type { ApiPartner } from '@/types/api-partners.types'

const partner: ApiPartner = { id: 'partner', companyId: 'company', type: 'hospital', name: 'Fictício', document: '', contactEmail: '', lastSyncAt: null, authMethod: 'oauth2', apiAuthorized: true, status: 'active', createdAt: '', credentials: [{ method: 'oauth2', clientId: 'axis_cid_test_fixture', masked: '', createdAt: '', revokedAt: null }] }
const context = { is_sandbox: true, cpfs: generateSandboxCpfs().map(cpf => ({ cpf, ativo: true, rotulo: 'Fictício' })), base_url: null }
const token = (company = 'company') => `header.${btoa(JSON.stringify({ company_id: company, sub: 'axis_cid_test_fixture' }))}.signature`
const response = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const args = { companyId: 'company', context, partner, secret: 'axis_sec_test_fixture_only', examCode: 'HEM', protocol: 'HML-FIXTURE' }

describe('Testes de homologação seguros', () => {
  it('não envia requisição quando a empresa não está em homologação', async () => {
    const transport = vi.fn()
    await expect(runSandboxChecks({ ...args, context: { ...context, is_sandbox: false }, transport })).rejects.toThrow(/não está ativa/)
    expect(transport).not.toHaveBeenCalled()
  })
  it('não aceita parceiro de outra empresa ou credenciais de produção', () => {
    expect(() => sandboxTestClient('other', context, partner)).toThrow(/desta empresa/)
    expect(() => sandboxTestClient('company', context, { ...partner, credentials: [{ ...partner.credentials[0], clientId: 'axis_cid_production' }] })).toThrow(/produção/)
  })
  it('não envia pedidos usando um token de outra empresa', async () => {
    const transport = vi.fn().mockResolvedValue(response({ access_token: token('other'), token_type: 'Bearer' }))
    const result = await runSandboxChecks({ ...args, transport })
    expect(result[0].ok).toBe(false)
    expect(transport).toHaveBeenCalledTimes(1)
  })
  it('confirma autenticação, catálogo, envio 202, leitura 200, reenvio 409 e CPF 422 sem expor segredo', async () => {
    const transport = vi.fn()
      .mockResolvedValueOnce(response({ access_token: token(), token_type: 'Bearer' }))
      .mockResolvedValueOnce(response({ exams: [{ code: 'HEM' }] }))
      .mockResolvedValueOnce(response({ success: true, pedido_id: 'p1', protocolo_parceiro: args.protocol }, 202))
      .mockResolvedValueOnce(response({ success: true, protocolo_parceiro: args.protocol, protocolo: null, status: 'AGUARDANDO_AUTORIZACAO' }))
      .mockResolvedValueOnce(response({ error: 'DUPLICATE_ORDER', pedido_id: 'p1' }, 409))
      .mockResolvedValueOnce(response({ error: 'SANDBOX_CPF_NOT_ALLOWED' }, 422))
    const result = await runSandboxChecks({ ...args, transport })
    expect(result.map(c => c.http)).toEqual([200, 200, 202, 200, 409, 422])
    expect(result.every(c => c.ok)).toBe(true)
    expect(JSON.stringify(result)).not.toContain(args.secret)
    const sent = JSON.parse(transport.mock.calls[2][1].body)
    expect(sent.paciente).toEqual({ nome: 'Paciente Fictício de Homologação', cpf: context.cpfs[0].cpf, data_nascimento: '2000-01-01', sexo: 'F' })
  })
  it('não reenvia automaticamente depois de perda de resposta do POST', async () => {
    const transport = vi.fn().mockResolvedValueOnce(response({ access_token: token(), token_type: 'Bearer' })).mockResolvedValueOnce(response({ exams: [{ code: 'HEM' }] })).mockRejectedValueOnce(new Error('lost response'))
    const result = await runSandboxChecks({ ...args, transport })
    expect(transport).toHaveBeenCalledTimes(3)
    expect(result.at(-1)?.ok).toBe(false)
  })
})