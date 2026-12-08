import { describe, expect, it } from 'vitest'
import { atenderHomologacao } from '../../supabase/functions/_shared/partnerHomologacaoOrders'
import { generateSandboxCpfs, sandboxNameAllowed, sandboxOrderInput, sandboxClinicalImportAllowed } from '../../supabase/functions/_shared/partnerSandbox'
import { validarCampos } from '../../supabase/functions/_shared/pedidoParceiroValidacao'

const cpf = generateSandboxCpfs()[0]
const input = (nome: string) => ({ protocolo_parceiro: 'HML-71', paciente: { nome, cpf, data_nascimento: '2000-01-01' }, exames: [{ codigo: 'TESTE1' }] })
function database() {
  const writes: { table: string; row: any }[] = []
  const db = {
    rpc: async () => ({ data: { permitido: true }, error: null }),
    from: (table: string) => {
      let inserted = false
      const result = () => ({ error: null, count: 0, data: inserted ? { id: 'fictitious-order' } : table === 'partner_sandbox_cpfs' ? { cpf, rotulo: 'Não usar identidade recebida' } : table === 'partner_sandbox_catalogo' ? [{ codigo: 'TESTE1', nome: 'Exame Fictício' }] : null })
      const q: any = { select: () => q, eq: () => q, in: () => q, insert: (row: any) => { writes.push({ table, row }); inserted = true; return q }, maybeSingle: async () => result(), single: async () => result(), then: (resolve: any) => Promise.resolve(result()).then(resolve) }
      return q
    },
  }
  return { db, writes }
}
async function send(body: unknown) {
  const fixture = database()
  const response = await atenderHomologacao(new Request('https://example.invalid/partner-orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), fixture.db, 'test-company', 'test-partner', 'test-client', { requestId: 'test', inicio: 0, endpoint: 'partner-orders', metodo: 'POST', ip: null, userAgent: null, companyId: null, partnerId: null, clientId: null })
  return { ...fixture, response, body: await response.json() }
}
describe('Etapa 7.1 — dados fictícios estritos', () => {
  it('empresa dedicada sandbox não importa atendimento; produção continua permitida e contexto ausente fecha acesso', () => {
    expect(sandboxClinicalImportAllowed({ is_sandbox: true })).toBe(false)
    expect(sandboxClinicalImportAllowed({ is_sandbox: false })).toBe(true)
    expect(sandboxClinicalImportAllowed(null)).toBe(false)
  })
  it('nome fora de Paciente Fictício é 422 em homologação, sem inserção', async () => {
    const result = await send(input('Maria de Teste'))
    expect(result.response.status).toBe(422)
    expect(result.body.error).toBe('SANDBOX_NAME_NOT_ALLOWED')
    expect(result.writes).toEqual([])
  })
  it('produção mantém nomes comuns aceitos, sem a regra de homologação', () => {
    expect(sandboxNameAllowed(false, 'Maria de Teste')).toBe(true)
    expect(validarCampos(input('Maria de Teste'))).toBeNull()
  })
  it('descarta contatos, RG, endereço, médico e convênio antes de validar e armazenar', async () => {
    const body = { ...input('Paciente Fictício 71'), paciente: { ...input('Paciente Fictício 71').paciente, telefone: 'contato-invalido', phone: 'alias-contato', email: 'email-invalido', rg: 'RG-NUNCA-GRAVAR', endereco: { rua: 'ENDERECO-NUNCA-GRAVAR' }, dados_clinicos: { observacao: 'CLINICO-NUNCA-GRAVAR' } }, medico_solicitante: { email: 'MEDICO-NUNCA-GRAVAR' }, convenio: { validade: 'CONVENIO-NUNCA-GRAVAR' } }
    const result = await send(body)
    expect(result.response.status).toBe(202)
    expect(result.body.campos_ignorados).toEqual(['telefone', 'email', 'rg', 'endereco', 'medico_solicitante', 'convenio'])
    expect(result.writes.map(w => w.table)).toEqual(['partner_sandbox_orders'])
    expect(result.writes[0].row.payload.paciente).toEqual({ nome: 'Paciente Fictício de Homologação', cpf, data_nascimento: '2000-01-01' })
    for (const marker of ['contato-invalido', 'alias-contato', 'email-invalido', 'RG-NUNCA-GRAVAR', 'ENDERECO-NUNCA-GRAVAR', 'CLINICO-NUNCA-GRAVAR', 'MEDICO-NUNCA-GRAVAR', 'CONVENIO-NUNCA-GRAVAR']) expect(JSON.stringify([result.writes, result.body])).not.toContain(marker)
  })
  it('mantém aliases aceitos e não falha com exames malformados', () => {
    expect(sandboxOrderInput({ partnerProtocol: 'HML-71', patient: { name: 'Paciente Fictício 71', cpf, birthDate: '2000-01-01' }, exams: [{ code: 'TESTE1' }] })).toEqual(input('Paciente Fictício 71'))
    expect(sandboxOrderInput({ exames: 'invalido' }).exames).toBe('invalido')
  })
})