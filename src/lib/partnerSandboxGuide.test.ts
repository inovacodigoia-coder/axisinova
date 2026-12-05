import { mkdirSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildPartnerApiDocumentation } from '@/lib/partnerApiDocumentation'
import { generatePartnerIntegrationGuide } from '@/lib/partnerIntegrationGuide'
import { generateSandboxCpfs } from '../../supabase/functions/_shared/partnerSandbox'
import type { ApiPartner } from '@/types/api-partners.types'

const partner: ApiPartner = {
  id: 'fictional-preview', companyId: 'fictional-sandbox', type: 'hospital', name: 'Parceiro Fictício — Prévia Não Ativada', document: '00000000000000',
  contactEmail: 'teste@example.invalid', lastSyncAt: null, authMethod: 'oauth2', apiAuthorized: false, status: 'inactive',
  credentials: [{ method: 'oauth2', clientId: 'axis_cid_test_PREVIA_SEM_VALIDADE', masked: 'prévia', createdAt: '2026-12-05', revokedAt: null }],
  createdAt: '2026-12-05', archivedAt: null,
}
const config = { baseUrl: 'https://api.exemplo.invalid', companyName: 'Empresa Fictícia', exigirProtocolo: true, exigirNascimento: true, limites: {} }
const catalog = [{ code: 'TESTE1', name: 'Exame Fictício 1', workbench: 'Homologação' }, { code: 'TESTE2', name: 'Exame Fictício 2', workbench: 'Homologação' }]
describe('Etapa 7 — guia de homologação', () => {
  it('usa URL de homologação e CPF permitido nos exemplos, mantendo produção independente', () => {
    const cpfs = generateSandboxCpfs()
    const sandbox = buildPartnerApiDocumentation({ ...config, sandbox: { cpfs, baseUrl: 'https://sandbox.exemplo.invalid' } })
    expect(sandbox.ordersUrl).toBe('https://sandbox.exemplo.invalid/functions/v1/partner-orders')
    expect(JSON.parse(sandbox.createRequestExample).paciente.cpf).toBe(cpfs[0])
    expect(JSON.parse(sandbox.createRequestExample).paciente.telefone).toBeUndefined()
    const production = buildPartnerApiDocumentation(config)
    expect(production.ordersUrl).toBe('https://api.exemplo.invalid/functions/v1/partner-orders')
    expect(JSON.parse(production.createRequestExample).paciente.cpf).toBe('123.456.789-09')
    expect(sandbox.errors.find(e => e.codigo === 'SANDBOX_CPF_NOT_ALLOWED')?.http).toBe('422')
  })
  it('gera prévia do PDF com lista de CPFs e catálogo fictício; produção não inclui a lista', async () => {
    const cpfs = generateSandboxCpfs()
    const sandbox = await generatePartnerIntegrationGuide(partner, catalog, { ...config, sandbox: { cpfs } }, { salvar: false })
    const production = await generatePartnerIntegrationGuide({ ...partner, name: 'Parceiro Fictício de Produção', credentials: [{ ...partner.credentials[0], clientId: 'axis_cid_PREVIA_SEM_VALIDADE' }] }, catalog, config, { salvar: false })
    const sb = (sandbox.internal.pages as unknown as string[][]).flat().join('\n')
    const prod = (production.internal.pages as unknown as string[][]).flat().join('\n')
    for (const cpf of cpfs) { expect(sb).toContain(cpf); expect(prod).not.toContain(cpf) }
    expect(sb).toContain('TESTE1'); expect(sb).toContain('TESTE2')
    expect(sb).toContain('SANDBOX_CPF_NOT_ALLOWED'); expect(prod).not.toContain('SANDBOX_CPF_NOT_ALLOWED')
    expect(sb).toContain('SANDBOX_NAME_NOT_ALLOWED'); expect(prod).not.toContain('SANDBOX_NAME_NOT_ALLOWED')
    for (const text of [sb, prod]) {
      expect(text).toContain('Empresa Fict')
      for (const forbidden of ['company_id', 'fictional-sandbox', 'LOCKED', 'API Key legada', 'assinatura global', '2 horas', 'falhas do mesmo client_id', 'tentativas inválidas:']) expect(text).not.toContain(forbidden)
    }
    mkdirSync('/tmp/etapa7', { recursive: true })
    writeFileSync('/tmp/etapa7/Guia-Homologacao-Previa.pdf', new Uint8Array(sandbox.output('arraybuffer')))
  })
})