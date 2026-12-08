import { respostaLimite } from './partnerHttp.ts'
import { lerCorpoLimitado, limparCorpo, lerProtocolo, validarCampos, validarObrigatorios, conteudoJson, falhaExamesRepetidos, codigoDoExame } from './pedidoParceiroValidacao.ts'
import { validSandboxCpf, SANDBOX_CPF_NOT_ALLOWED, SANDBOX_MESSAGE, SANDBOX_NAME_NOT_ALLOWED, SANDBOX_IGNORED_FIELDS, sandboxNameAllowed, sandboxOrderInput } from './partnerSandbox.ts'
import { referenciaValida } from './parceiroAcesso.ts'
import { consumirLimites, mensagemLimite, type CtxApi } from './apiProtecao.ts'

const sandboxStatus = (status: string) => ({ received: 'AGUARDANDO_AUTORIZACAO', collection_done: 'COLETA_REALIZADA', in_analysis: 'EM_ANALISE', ready: 'PRONTO', released: 'LIBERADO', completed: 'CONCLUIDO', cancelled: 'CANCELADO', ['error']: 'ERRO' } as Record<string, string>)[status] || 'AGUARDANDO_AUTORIZACAO'

type Db = { from: (name: string) => any; rpc: (name: string, args: Record<string, unknown>) => any }

/** Separate sandbox storage: never touches patients, attendance, clinical queue or partner sync. */
export async function atenderHomologacao(req: Request, db: Db, companyId: string, partnerId: string, clientId: string, ctx: CtxApi) {
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
  const error = (code: string, message: string, status: number) => json({ success: false, error: code, message }, status)
  Object.assign(ctx, { companyId, partnerId, clientId })
  const limit = await consumirLimites(db, [{ regra: req.method === 'POST' ? 'partner_post_parceiro' : 'partner_get_parceiro', chave: `hml:${partnerId}` }, ...(req.method === 'POST' ? [{ regra: 'partner_post_empresa', chave: `hml:${companyId}` }] : [])])
  if (!limit.permitido) return respostaLimite(limit.retryAfter, mensagemLimite(limit.retryAfter))
  if (req.method === 'GET') {
    const url = new URL(req.url)
    const last = url.pathname.split('/').filter(Boolean).at(-1)
    let ref = url.searchParams.get('protocolo') || url.searchParams.get('protocolo_parceiro') || ''
    if (!ref && last && last !== 'partner-orders') { try { ref = decodeURIComponent(last) } catch { ref = '' } }
    if (!referenciaValida(ref)) return error('INVALID_REFERENCE', 'Informe o protocolo de homologação válido.', 400)
    const { data, error: failed } = await db.from('partner_sandbox_orders').select('id,protocolo_parceiro,created_at,updated_at,status,payload').eq('company_id', companyId).eq('partner_id', partnerId).eq('protocolo_parceiro', ref).maybeSingle()
    if (failed) return error('INTERNAL_ERROR', 'Não foi possível consultar a homologação.', 500)
    if (!data) return error('ORDER_NOT_FOUND', 'Nenhum pedido encontrado com o protocolo informado', 404)
    return json({ success: true, ambiente: 'homologacao', protocolo_parceiro: ref, recebido_em: data.created_at, atualizado_em: data.updated_at || data.created_at, protocolo: null, status: sandboxStatus(data.status), exames: (data.payload?._resolved?.exams || []).map((e: any) => ({ codigo: e.codigo, nome: e.nome, status: e.status })) })
  }
  if (req.method !== 'POST') return error('METHOD_NOT_ALLOWED', 'Use POST ou GET.', 405)
  if (!conteudoJson(req)) return error('UNSUPPORTED_MEDIA_TYPE', 'Use Content-Type: application/json.', 415)
  const read = await lerCorpoLimitado(req)
  if (!read.ok) return error('PAYLOAD_TOO_LARGE', 'Corpo acima do limite.', 413)
  let raw: unknown
  try { raw = JSON.parse(read.texto) } catch { return error('INVALID_JSON', 'JSON inválido.', 400) }
  const cleaned = limparCorpo(raw)
  if (!cleaned.ok || !cleaned.valor || typeof cleaned.valor !== 'object' || Array.isArray(cleaned.valor)) return error('VALIDATION_ERROR', 'Estrutura inválida.', 422)
  const body = sandboxOrderInput(cleaned.valor as Record<string, any>)
  const missing = validarObrigatorios(body)
  if (missing) return json({ success: false, ...missing }, missing.status)
  const invalid = validarCampos(body)
  if (invalid) return json({ success: false, ...invalid }, invalid.status)
  const protocol = lerProtocolo(body)
  if (!protocol.ok || !protocol.valor) return error('INVALID_PROTOCOL', 'Informe protocolo_parceiro válido e único.', 422)
  const patient = body.paciente ?? body.patient ?? {}
  const cpf = String(patient.cpf || '').replace(/\D/g, '')
  if (!validSandboxCpf(cpf)) return error('INVALID_CPF', 'CPF inválido.', 422)
  if (!sandboxNameAllowed(true, body.paciente.nome)) return error(SANDBOX_NAME_NOT_ALLOWED, 'Na homologação, paciente.nome deve começar com "Paciente Fictício".', 422)
  const { data: allowed, error: cpfError } = await db.from('partner_sandbox_cpfs').select('cpf,rotulo').eq('company_id', companyId).eq('cpf', cpf).eq('ativo', true).maybeSingle()
  if (cpfError) return error('INTERNAL_ERROR', 'Não foi possível conferir o CPF de homologação.', 500)
  if (!allowed) return error(SANDBOX_CPF_NOT_ALLOWED, SANDBOX_MESSAGE, 422)
  const items = body.exames ?? body.exams
  if (!Array.isArray(items) || !items.length) return error('MISSING_FIELD', 'Informe exames.', 422)
  const duplicated = falhaExamesRepetidos(items)
  if (duplicated) return json({ success: false, ...duplicated }, duplicated.status)
  const codes = items.map(item => String(codigoDoExame(item) || '').trim().toUpperCase())
  const { data: catalog, error: catalogError } = await db.from('partner_sandbox_catalogo').select('codigo,nome').eq('company_id', companyId).in('codigo', codes)
  if (catalogError) return error('INTERNAL_ERROR', 'Não foi possível conferir o catálogo.', 500)
  if (codes.some(code => !(catalog || []).some((e: any) => e.codigo === code))) return error('EXAM_CODE_NOT_FOUND', 'Um código não pertence ao catálogo de homologação. Nenhum pedido foi criado.', 422)
  const duplicate = async () => {
    const { data } = await db.from('partner_sandbox_orders').select('id,status').eq('company_id', companyId).eq('partner_id', partnerId).eq('protocolo_parceiro', protocol.valor).maybeSingle()
    return data ? json({ success: false, error: 'DUPLICATE_ORDER', pedido_id: data.id, protocolo_parceiro: protocol.valor, protocolo: null, situacao: sandboxStatus(data.status) }, 409) : null
  }
  const existing = await duplicate()
  if (existing) return existing
  const { count, error: countError } = await db.from('partner_sandbox_orders').select('id', { count: 'exact', head: true }).eq('company_id', companyId)
  if (countError) return error('INTERNAL_ERROR', 'Não foi possível conferir a fila de homologação.', 500)
  if ((count || 0) >= 2000) return respostaLimite(60, 'Fila de homologação cheia; consulte os testes existentes.', {}, 'QUEUE_FULL')
  const resolved = codes.map(code => ({ codigo: code, nome: (catalog || []).find((e: any) => e.codigo === code)?.nome, status: 'RECEBIDO' }))
  // Ignore every identity/contact/clinical field supplied by the caller. Keep only synthetic fields.
  const payload = { paciente: { nome: 'Paciente Fictício de Homologação', cpf, data_nascimento: '2000-01-01' }, exames: codes.map(codigo => ({ codigo })), _resolved: { exams: resolved } }
  const { data: queued, error: insertError } = await db.from('partner_sandbox_orders').insert({ company_id: companyId, partner_id: partnerId, client_id: clientId, protocolo_parceiro: protocol.valor, payload }).select('id').single()
  if (insertError?.code === '23505') { const concurrent = await duplicate(); if (concurrent) return concurrent }
  if (insertError || !queued) return error('INTERNAL_ERROR', 'Não foi possível registrar a homologação.', 500)
  return json({ success: true, ambiente: 'homologacao', pedido_id: queued.id, protocolo_parceiro: protocol.valor, status: 'RECEBIDO', message: 'Pedido fictício recebido na homologação. Dados de contato, RG, endereço, médico e convênio foram ignorados. Nenhum atendimento real será criado.', campos_ignorados: [...SANDBOX_IGNORED_FIELDS, ...['empresa_id', 'company_id'].filter(key => Object.prototype.hasOwnProperty.call(cleaned.valor, key))], exames: resolved }, 202)
}