import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import * as validation from '../../supabase/functions/_shared/pedidoParceiroValidacao'
import * as access from '../../supabase/functions/_shared/parceiroAcesso'
import * as protection from '../../supabase/functions/_shared/apiProtecao'
import * as sandbox from '../../supabase/functions/_shared/partnerSandbox'
import * as homologacao from '../../supabase/functions/_shared/partnerHomologacaoOrders'
import * as http from '../../supabase/functions/_shared/partnerHttp'

// Execute the real Edge entrypoint, substituting only runtime/network boundaries.
// No operational database, token or secret is used.
function handler(db: any, isSandbox = false, file = 'partner-orders') {
  let entry: ((req: Request) => Promise<Response>) | undefined
  const modules: Record<string, unknown> = {
    'npm:@supabase/supabase-js@2': { createClient: () => db },
    'npm:@supabase/supabase-js@2/cors': { corsHeaders: { 'Access-Control-Allow-Origin': '*' } },
    '../_shared/integrationAuth.ts': { authenticateIntegration: async () => ({ ok: true, companyId: 'company', partnerId: 'partner', clientId: 'client', method: 'oauth2', isSandbox, scopes: ['orders:write', 'orders:read', 'exams:read'] }) },
    '../_shared/pedidoParceiroValidacao.ts': validation,
    '../_shared/parceiroAcesso.ts': access,
    '../_shared/apiProtecao.ts': protection,
    '../_shared/partnerSandbox.ts': sandbox,
    '../_shared/partnerHomologacaoOrders.ts': homologacao,
    '../_shared/partnerHttp.ts': http,
    '../_shared/laudoEscolha.ts': { parametrosParaCasar: () => ({ todos: [] }) },
  }
  const source = readFileSync(`supabase/functions/${file}/index.ts`, 'utf8')
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText
  const load = (name: string) => { if (!(name in modules)) throw new Error(`Test dependency missing: ${name}`); return modules[name] }
  new Function('require', 'Deno', 'exports', compiled)(load, { env: { get: () => 'test-only-runtime' }, serve: (fn: (req: Request) => Promise<Response>) => { entry = fn } }, {})
  if (!entry) throw new Error('Real entrypoint did not register')
  return entry
}
const input = () => ({ protocolo_parceiro: 'HML-FICTICIO', paciente: { nome: 'Paciente Fictício 01', cpf: sandbox.generateSandboxCpfs()[0], data_nascimento: '1985-04-17' }, exames: [{ codigo: 'HEM' }] })
const request = () => new Request('https://example.invalid/partner-orders', { method: 'POST', headers: { 'Content-Type': 'application/json', 'sb-forwarded-for': '203.0.113.10' }, body: JSON.stringify(input()) })

describe('Entradas reais da API de parceiros', () => {
  it('reenvios simultâneos: um 202, um 409 com o mesmo pedido e somente uma inserção', async () => {
    let saved: any = null
    let preflights = 0
    const waiting: (() => void)[] = []
    const db = {
      rpc: async (name: string) => ({ error: null, data: name === 'partner_sandbox_contexto' ? { is_sandbox: false } : { permitido: true, retry_after: 0 } }),
      from: (table: string) => {
        let inserted = false; let conflict = false
        const result = () => ({ data: table === 'exams' ? [{ id: 'exam', internal_code: 'HEM', name: 'Exame Fictício' }] : table === 'api_partners' ? { id: 'partner' } : table === 'partner_orders' ? saved : null, error: conflict ? { code: '23505' } : null })
        const q: any = {
          select: () => q, eq: () => q, in: () => q, neq: () => q, limit: () => q, update: () => q,
          insert: (row: any) => { inserted = true; if (saved) conflict = true; else saved = { ...row, id: 'single-order' }; return q },
          maybeSingle: async () => {
            if (table === 'partner_orders' && !inserted && preflights < 2) {
              preflights++
              if (preflights === 2) waiting.forEach(resolve => resolve())
              else await new Promise<void>(resolve => waiting.push(resolve))
              return { data: null, error: null }
            }
            return result()
          },
          single: async () => result(),
          then: (resolve: any) => Promise.resolve(result()).then(resolve),
        }
        return q
      },
    }
    const run = handler(db)
    const responses = await Promise.all([run(request()), run(request())])
    expect(responses.map(r => r.status).sort()).toEqual([202, 409])
    const bodies = await Promise.all(responses.map(r => r.json()))
    expect(bodies.map(b => b.pedido_id)).toEqual(['single-order', 'single-order'])
    const duplicate = bodies.find(b => b.error === 'DUPLICATE_ORDER')
    expect(duplicate).toMatchObject({ situacao: 'AGUARDANDO_AUTORIZACAO', protocolo_parceiro: 'HML-FICTICIO', protocolo: null })
    expect(duplicate).not.toHaveProperty('paciente')
    expect(saved.company_id).toBe('company')
  })
  it('roteamento da homologação preserva Retry-After da resposta 429', async () => {
    const db = { rpc: async () => ({ data: { permitido: false, retry_after: 42 }, error: null }) }
    const response = await handler(db, true)(request())
    expect(response.status).toBe(429)
    expect(response.headers.get('Retry-After')).toBe('42')
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
    expect(await response.json()).toMatchObject({ success: false, error: 'RATE_LIMITED', retry_after: 42 })
  })
  it('catálogo da homologação devolve 429 com cabeçalho e número no corpo', async () => {
    const db = { rpc: async () => ({ data: { permitido: false, retry_after: 42 }, error: null }) }
    const response = await handler(db, true, 'list-exams-for-integration')(new Request('https://example.invalid/list-exams-for-integration'))
    expect(response.status).toBe(429)
    expect(response.headers.get('Retry-After')).toBe('42')
    expect(await response.json()).toMatchObject({ success: false, error: 'RATE_LIMITED', retry_after: 42 })
  })
})