import { describe, expect, it } from 'vitest'
import { atenderHomologacao } from '../../supabase/functions/_shared/partnerHomologacaoOrders'
import { generateSandboxCpfs } from '../../supabase/functions/_shared/partnerSandbox'
import { conteudoJson, validarObrigatorios, validarCampos } from '../../supabase/functions/_shared/pedidoParceiroValidacao'
import { respostaLimite } from '../../supabase/functions/_shared/partnerHttp'

const cpf = generateSandboxCpfs()[0]
const valid = () => ({ protocolo_parceiro: 'HML-FICTICIO', paciente: { nome: 'Paciente Fictício 01', cpf, data_nascimento: '1985-04-17' }, exames: [{ codigo: 'HEM' }] })
function database(options: { limit?: boolean; count?: number; order?: Record<string, unknown> } = {}) {
  const writes: unknown[] = []
  const filters: [string, string, unknown][] = []
  return { writes, filters, db: {
    rpc: async () => ({ data: { permitido: options.limit !== false, retry_after: 42 }, error: null }),
    from: (table: string) => {
      let inserted = false
      const result = () => ({ error: null, count: options.count || 0, data: inserted ? { id: 'fictitious-order' } : table === 'partner_sandbox_cpfs' ? { cpf } : table === 'partner_sandbox_catalogo' ? [{ codigo: 'HEM', nome: 'Exame Fictício' }] : options.order || null })
      const query: any = { select: () => query, eq: (key: string, value: unknown) => { filters.push([table, key, value]); return query }, in: () => query, insert: (value: unknown) => { writes.push(value); inserted = true; return query }, maybeSingle: async () => result(), single: async () => result(), then: (resolve: any) => Promise.resolve(result()).then(resolve) }
      return query
    },
  } }
}
async function send(body: unknown, contentType = 'application/json', options: Parameters<typeof database>[0] = {}) {
  const fixture = database(options)
  const req = new Request('https://example.invalid/partner-orders', { method: 'POST', headers: contentType ? { 'Content-Type': contentType } : {}, body: JSON.stringify(body) })
  const response = await atenderHomologacao(req, fixture.db, 'company', 'partner', 'client', { requestId: 'test', inicio: 0, endpoint: 'partner-orders', metodo: 'POST', ip: null, userAgent: null, companyId: null, partnerId: null, clientId: null })
  return { ...fixture, response, body: await response.json() }
}
describe('Pré-validação V5.3: contrato corrigido', () => {
  it.each([undefined, null, '', '   '])('A1: nascimento ausente %s recebe MISSING_FIELD sem gravação', async value => {
    const b: any = valid(); b.paciente.data_nascimento = value
    const result = await send(b)
    expect(result.response.status).toBe(422)
    expect(result.body).toMatchObject({ error: 'MISSING_FIELD', campo: 'paciente.data_nascimento' })
    expect(result.writes).toEqual([])
  })
  it.each(['17/04/1985', 19850417, '1985-02-30', '2023-02-29', '1899-12-31', '2999-01-01', '1985-04-17T00:00:00Z'])('A1: nascimento %s inválido recebe VALIDATION_ERROR', async value => {
    const b: any = valid(); b.paciente.data_nascimento = value
    const result = await send(b)
    expect(result.response.status).toBe(422)
    expect(result.body).toMatchObject({ error: 'VALIDATION_ERROR', campo: 'paciente.data_nascimento' })
    expect(result.writes).toEqual([])
  })
  it('A1: data ISO bissexta válida recebe 202', async () => {
    const b = valid(); b.paciente.data_nascimento = '2024-02-29'
    const result = await send(b)
    expect(result.response.status).toBe(202)
    expect(result.writes).toHaveLength(1)
  })
  it('produção mantém as chaves opcionais, mas valida ISO quando nascimento é enviado', () => {
    const b: any = valid(); delete b.paciente.data_nascimento; delete b.protocolo_parceiro
    expect(validarObrigatorios(b, { exigirNascimento: false, exigirProtocolo: false })).toBeNull()
    expect(validarObrigatorios(b)).toMatchObject({ error: 'MISSING_FIELD', campo: 'paciente.data_nascimento' })
    b.paciente.data_nascimento = '17/04/1985'
    expect(validarCampos(b)).toMatchObject({ error: 'VALIDATION_ERROR', campo: 'paciente.data_nascimento' })
  })
  it.each(['nome', 'cpf'])('A3: paciente.%s ausente precede formato e prefixo', async field => {
    const b: any = valid(); b.paciente[field] = null
    const result = await send(b)
    expect(result.response.status).toBe(422)
    expect(result.body).toMatchObject({ error: 'MISSING_FIELD', campo: `paciente.${field}` })
  })
  it('A3: protocolo ausente é MISSING_FIELD e protocolo inválido é INVALID_PROTOCOL', async () => {
    const b: any = valid(); b.protocolo_parceiro = ''
    expect((await send(b)).body).toMatchObject({ error: 'MISSING_FIELD', campo: 'protocolo_parceiro' })
    b.protocolo_parceiro = 'HML INVALIDO'
    expect((await send(b)).body.error).toBe('INVALID_PROTOCOL')
  })
  it('A3: empresa enviada é ignorada e não altera escopo nem armazenamento', async () => {
    const result = await send({ ...valid(), empresa_id: 'other', company_id: 'other' })
    expect(result.response.status).toBe(202)
    expect(result.body.campos_ignorados).toContain('empresa_id')
    expect(result.body.campos_ignorados).toContain('company_id')
    expect(result.writes[0]).toMatchObject({ company_id: 'company', partner_id: 'partner' })
    expect(JSON.stringify(result.writes)).not.toContain('other')
  })
  it.each(['text/plain', 'application/x-www-form-urlencoded', 'application/jsonp'])('A4: %s recebe 415, sem gravação', async value => {
    const result = await send(valid(), value)
    expect(result.response.status).toBe(415)
    expect(result.body.error).toBe('UNSUPPORTED_MEDIA_TYPE')
    expect(result.writes).toEqual([])
  })
  it('A4: cabeçalho ausente não é JSON; charset é permitido', async () => {
    expect(conteudoJson(new Request('https://example.invalid'))).toBe(false)
    expect((await send(valid(), 'application/json; charset=utf-8')).response.status).toBe(202)
  })
  it('A2: limite de homologação fornece Retry-After e retry_after numérico', async () => {
    const result = await send(valid(), 'application/json', { limit: false })
    expect(result.response.status).toBe(429)
    expect(result.response.headers.get('Retry-After')).toBe('42')
    expect(result.body).toMatchObject({ success: false, error: 'RATE_LIMITED', retry_after: 42 })
  })
  it('A2: fila cheia também fornece Retry-After', async () => {
    const result = await send(valid(), 'application/json', { count: 2000 })
    expect(result.response.status).toBe(429)
    expect(result.response.headers.get('Retry-After')).toBe('60')
    expect(result.body).toMatchObject({ error: 'QUEUE_FULL', retry_after: 60 })
  })
  it('A2: resposta compartilhada nunca devolve zero segundos', async () => {
    const response = respostaLimite(0, 'Limite temporário')
    expect(response.headers.get('Retry-After')).toBe('1')
    expect((await response.json()).retry_after).toBe(1)
  })
  it('A6: GET lê PRONTO e exames PRONTO com novo horário, sem identidade', async () => {
    const fixture = database({ order: { id: 'fictitious-order', status: 'ready', created_at: '2026-12-08T01:00:00Z', updated_at: '2026-12-08T01:05:00Z', payload: { paciente: { nome: 'NUNCA DEVOLVER' }, _resolved: { exams: [{ codigo: 'HEM', nome: 'Exame Fictício', status: 'PRONTO' }] } } } })
    const response = await atenderHomologacao(new Request('https://example.invalid/partner-orders/HML-FICTICIO'), fixture.db, 'company', 'partner', 'client', { requestId: 'test', inicio: 0, endpoint: 'partner-orders', metodo: 'GET', ip: null, userAgent: null, companyId: null, partnerId: null, clientId: null })
    const b = await response.json()
    expect(response.status).toBe(200)
    expect(b).toMatchObject({ status: 'PRONTO', protocolo: null, atualizado_em: '2026-12-08T01:05:00Z', exames: [{ codigo: 'HEM', status: 'PRONTO' }] })
    expect(JSON.stringify(b)).not.toContain('NUNCA DEVOLVER')
    expect(fixture.filters).toContainEqual(['partner_sandbox_orders', 'company_id', 'company'])
    expect(fixture.filters).toContainEqual(['partner_sandbox_orders', 'partner_id', 'partner'])
  })
})