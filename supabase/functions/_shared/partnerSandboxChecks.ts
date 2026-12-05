export interface ApiPartner { companyId: string; archivedAt?: string | null; status: string; apiAuthorized: boolean; credentials: { revokedAt?: string | null; clientId?: string }[] }
export interface SandboxGuideContext { is_sandbox: boolean; cpfs: { cpf: string; ativo: boolean }[] }
import { generateSandboxCpfs, sandboxCredentialMatches, validSandboxCpf } from './partnerSandbox.ts'

export interface SandboxCheck {
  name: string
  ok: boolean
  http: number | null
  detail: string
}

export function sandboxTestClient(companyId: string, context: SandboxGuideContext, partner: ApiPartner) {
  if (!context.is_sandbox) throw new Error('Homologação não está ativa nesta empresa. Nenhum pedido será enviado.')
  if (partner.companyId !== companyId || partner.archivedAt || partner.status !== 'active' || !partner.apiAuthorized) {
    throw new Error('Selecione um parceiro ativo e autorizado desta empresa.')
  }
  const credential = partner.credentials.find(c => !c.revokedAt && c.clientId)
  if (!credential?.clientId || !sandboxCredentialMatches({ sandbox: true, partner: true, clientId: credential.clientId })) {
    throw new Error('Gere uma credencial de homologação para este parceiro; credenciais de produção não são usadas nos testes.')
  }
  if (!context.cpfs.some(c => c.ativo && validSandboxCpf(c.cpf))) throw new Error('Nenhum CPF de teste ativo.')
  return credential.clientId
}

type Transport = (endpoint: string, init: RequestInit) => Promise<Response>
type TestArgs = {
  companyId: string
  context: SandboxGuideContext
  partner: ApiPartner
  secret: string
  examCode: string
  protocol: string
  transport: Transport
  onCheck?: (check: SandboxCheck) => void
}

/** Uses only fictitious inputs. No token, secret or raw response is returned or persisted. */
export async function runSandboxChecks(args: TestArgs): Promise<SandboxCheck[]> {
  const clientId = sandboxTestClient(args.companyId, args.context, args.partner)
  if (!sandboxCredentialMatches({ sandbox: true, partner: true, clientId, clientSecret: args.secret })) {
    throw new Error('Informe o segredo da credencial de homologação.')
  }
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(args.protocol) || !args.examCode.trim()) throw new Error('Informe exame e protocolo válidos.')
  const cpf = args.context.cpfs.find(c => c.ativo && validSandboxCpf(c.cpf))?.cpf
  if (!cpf) throw new Error('Nenhum CPF de teste ativo.')
  const checks: SandboxCheck[] = []
  const record = (name: string, ok: boolean, http: number | null, detail: string) => {
    const check = { name, ok, http, detail }
    checks.push(check)
    args.onCheck?.(check)
  }
  const read = async (response: Response): Promise<Record<string, unknown>> => {
    try { const body: unknown = await response.json(); return body && typeof body === 'object' && !Array.isArray(body) ? body as Record<string, unknown> : {} }
    catch { return {} }
  }
  let token = ''
  try {
    const response = await args.transport('oauth-token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ grant_type: 'client_credentials', client_id: clientId, client_secret: args.secret }) })
    const body = await read(response)
    token = typeof body.access_token === 'string' ? body.access_token : ''
    let matches = false
    try {
      const part = token.split('.')[1]
      const claims = JSON.parse(atob((part || '').replace(/-/g, '+').replace(/_/g, '/'))) as Record<string, unknown>
      matches = claims.company_id === args.companyId && claims.sub === clientId
    } catch { matches = false }
    const ok = response.status === 200 && body.token_type === 'Bearer' && matches
    record('Autenticação', ok, response.status, ok ? 'Token recebido para esta empresa e credencial.' : 'Autenticação não confirmada; nenhum pedido enviado. Confira credencial, autorização e IP.')
    if (!ok) return checks

    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    const catalogResponse = await args.transport('list-exams-for-integration', { method: 'GET', headers })
    const catalog = await read(catalogResponse)
    const listed = Array.isArray(catalog.exams) && catalog.exams.some(e => e && typeof e === 'object' && String((e as Record<string, unknown>).code).toUpperCase() === args.examCode.toUpperCase())
    record('Catálogo', catalogResponse.status === 200 && listed, catalogResponse.status, listed ? 'Exame selecionado encontrado na API.' : 'Exame não confirmado no catálogo da API; nenhum pedido enviado.')
    if (catalogResponse.status !== 200 || !listed) return checks

    const payload = { protocolo_parceiro: args.protocol, paciente: { nome: 'Paciente Fictício de Homologação', cpf, data_nascimento: '2000-01-01', sexo: 'F' }, exames: [{ codigo: args.examCode }] }
    const sent = await args.transport('partner-orders', { method: 'POST', headers, body: JSON.stringify(payload) })
    const sentBody = await read(sent)
    const received = sent.status === 202 && sentBody.success === true && sentBody.protocolo_parceiro === args.protocol && typeof sentBody.pedido_id === 'string'
    record('Pedido fictício', received, sent.status, received ? 'Pedido recebido; nenhum atendimento clínico solicitado.' : 'Recebimento não confirmado. Consulte o protocolo antes de repetir.')
    if (!received) return checks

    const status = await args.transport(`partner-orders?protocolo=${encodeURIComponent(args.protocol)}`, { method: 'GET', headers })
    const statusBody = await read(status)
    const confirmed = status.status === 200 && statusBody.success === true && statusBody.protocolo_parceiro === args.protocol && statusBody.protocolo === null && statusBody.status === 'AGUARDANDO_AUTORIZACAO'
    record('Consulta de status', confirmed, status.status, confirmed ? 'Protocolo consultado na homologação, sem atendimento real.' : 'Consulta não confirmou o pedido isolado.')
    if (!confirmed) return checks

    const repeated = await args.transport('partner-orders', { method: 'POST', headers, body: JSON.stringify(payload) })
    const repeatedBody = await read(repeated)
    const duplicate = repeated.status === 409 && repeatedBody.error === 'DUPLICATE_ORDER' && repeatedBody.pedido_id === sentBody.pedido_id
    record('Proteção de reenvio', duplicate, repeated.status, duplicate ? 'Reenvio recusado e vinculado ao mesmo pedido.' : 'Reenvio não retornou a proteção esperada.')

    const forbiddenCpf = generateSandboxCpfs().find(candidate => !args.context.cpfs.some(c => c.ativo && c.cpf === candidate))
      || Array.from({ length: 100 }, (_, i) => String(10000000000 + i)).find(candidate => validSandboxCpf(candidate) && !args.context.cpfs.some(c => c.ativo && c.cpf === candidate))
    if (forbiddenCpf) {
      const rejected = await args.transport('partner-orders', { method: 'POST', headers, body: JSON.stringify({ ...payload, protocolo_parceiro: `${args.protocol.slice(0, 58)}-CPF`, paciente: { ...payload.paciente, cpf: forbiddenCpf } }) })
      const rejectedBody = await read(rejected)
      const blocked = rejected.status === 422 && rejectedBody.error === 'SANDBOX_CPF_NOT_ALLOWED'
      record('CPF fora da lista', blocked, rejected.status, blocked ? 'CPF não autorizado recusado.' : 'A restrição de CPF não retornou o bloqueio esperado.')
    } else record('CPF fora da lista', false, null, 'Não foi possível selecionar um CPF fictício fora da lista.')
  } catch {
    record('Conexão', false, null, 'Resposta não confirmada. Não há repetição automática; consulte o protocolo antes de reenviar.')
  } finally { token = '' }
  return checks
}