import { webcrypto } from 'node:crypto'
import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest'
import { oauthTokenHandler } from '../../supabase/functions/oauth-token/handler'
import { authenticateIntegration, sha256Hex, signAccessToken } from '../../supabase/functions/_shared/integrationAuth'
import { avaliarCliente } from '../../supabase/functions/_shared/parceiroAcesso'

beforeAll(() => { vi.stubGlobal('crypto', webcrypto); vi.stubGlobal('Deno', { env: { get: () => 'fictitious-test-signing-key' } }) })
afterAll(() => vi.unstubAllGlobals())
const COMPANY = '00000000-0000-4000-8000-000000000007'
function fixture(sandbox: boolean, clientId: string, secretHash: string, partner = true, clientSandbox = false, companyEnabled = false) {
  const row = { id: 'fixture-client', company_id: COMPANY, client_id: clientId, secret_hash: secretHash, scopes: ['orders:write'], is_active: true, revoked_at: null, partner_id: partner ? 'fixture-partner' : null, uso: partner ? 'parceiro' : 'instrumento', is_sandbox: clientSandbox }
  const from = (table: string) => {
    const q: any = { select: () => q, eq: () => q, update: () => q, maybeSingle: async () => ({ data: table === 'integration_oauth_clients' ? row : table === 'api_partners' ? { id: 'fixture-partner', status: 'active', api_authorized: true, sandbox_authorized: true, archived_at: null } : { partner_api_enabled: true, is_sandbox: sandbox, partner_sandbox_enabled: companyEnabled } }), then: (resolve: any) => Promise.resolve({ data: null }).then(resolve) }
    return q
  }
  const rpc = vi.fn(async () => ({ data: { permitido: true, modo: 'desligado', legacy_until: null }, error: null }))
  return { from, rpc, row }
}
describe('Etapa 7 — OAuth e validação Bearer sem credenciais reais', () => {
  it('credencial de teste não acessa listagem de pedidos clínicos ou resultados de equipamentos', async () => {
    const db = fixture(false, 'axis_cid_test_fixture', 'unused', true, true, true)
    const token = await signAccessToken({ iss: 'axisinova', sub: db.row.client_id, company_id: COMPANY, scope: 'orders:read exams:read results:write', exp: Math.floor(Date.now() / 1000) + 3600 }, true)
    for (const endpoint of ['list-orders-for-integration', 'receive-instrument-result', 'receive-instrument-graphic']) {
      const req = new Request(`https://example.invalid/${endpoint}`, { headers: { Authorization: `Bearer ${token}` } })
      expect(await authenticateIntegration(req, db)).toMatchObject({ ok: false, status: 403, code: 'FORBIDDEN' })
    }
  })
  it('homologação por credencial funciona em empresa de produção sem mudar a credencial de produção', async () => {
    const sandbox = fixture(false, 'axis_cid_test_fixture', 'unused', true, true, true)
    const production = fixture(false, 'axis_cid_fixture', 'unused', true, false, true)
    expect(await avaliarCliente(sandbox, sandbox.row)).toMatchObject({ ok: true, isSandbox: true })
    expect(await avaliarCliente(production, production.row)).toMatchObject({ ok: true, isSandbox: false })
  })
  it('desligar homologação bloqueia credencial de teste sem bloquear produção', async () => {
    const sandbox = fixture(false, 'axis_cid_test_fixture', 'unused', true, true, false)
    const production = fixture(false, 'axis_cid_fixture', 'unused', true, false, false)
    expect(await avaliarCliente(sandbox, sandbox.row)).toMatchObject({ ok: false })
    expect(await avaliarCliente(production, production.row)).toMatchObject({ ok: true, isSandbox: false })
  })
  it.each([
    [true, 'axis_cid_test_fixture', 'axis_sec_test_fixture', 200],
    [false, 'axis_cid_test_fixture', 'axis_sec_test_fixture', 401],
    [true, 'axis_cid_fixture', 'axis_sec_fixture', 401],
    [false, 'axis_cid_fixture', 'axis_sec_fixture', 200],
    [true, 'axis_cid_test_fixture', 'axis_sec_fixture', 401],
  ] as const)('sandbox=%s, client=%s, secret=%s => %s', async (sandbox, clientId, secret, status) => {
    const db = fixture(sandbox, clientId, await sha256Hex(secret))
    const req = new Request('https://example.invalid/oauth-token', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ grant_type: 'client_credentials', client_id: clientId, client_secret: secret }) })
    const response = await oauthTokenHandler(db, {})(req)
    expect(response.status).toBe(status)
    const body = await response.json()
    if (status === 401) expect(body).toEqual({ error: 'invalid_client', error_description: 'Credenciais inválidas ou revogadas' })
    else expect(body.expires_in).toBe(3600)
  })
  it('revalida ambiente da credencial em cada acesso, incluindo tokens existentes', async () => {
    const db = fixture(true, 'axis_cid_fixture', 'not-used')
    expect(await avaliarCliente(db, db.row)).toMatchObject({ ok: false, status: 401 })
  })
  it('equipamento em sandbox mantém credencial antiga sem consulta da empresa', async () => {
    const db = fixture(true, 'axis_cid_fixture', 'not-used', false)
    expect(await avaliarCliente(db, db.row)).toMatchObject({ ok: true, partnerId: null })
  })
})