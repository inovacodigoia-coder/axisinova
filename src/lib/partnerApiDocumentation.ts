import { LIMITES_PEDIDO } from '../../supabase/functions/_shared/pedidoParceiroValidacao'

export const PARTNER_GUIDE_VERSION = '5.0'
export const PARTNER_GUIDE_UPDATED_AT = '2026-12-04'

export interface PartnerApiLimit {
  limite: number
  janela_segundos: number
  bloqueio_segundos?: number | null
}

export interface PartnerApiDocumentationConfig {
  baseUrl: string
  exigirProtocolo: boolean
  exigirNascimento: boolean
  limites: Record<string, PartnerApiLimit>
}

export interface PartnerApiErrorDoc {
  http: string
  codigo: string
  significado: string
  acao: string
}

/** Catálogo único dos erros públicos das funções OAuth e de parceiros. */
export const PARTNER_API_ERRORS: PartnerApiErrorDoc[] = [
  { http: '401', codigo: 'UNAUTHORIZED', significado: 'Token Bearer ausente, inválido ou expirado.', acao: 'Obtenha um novo token em /oauth-token e repita a chamada.' },
  { http: '403', codigo: 'PARTNER_NOT_AUTHORIZED', significado: 'Parceiro inativo, arquivado, sem autorização ou sem módulo liberado.', acao: 'Solicite a liberação ao laboratório; não repita até a autorização.' },
  { http: '403', codigo: 'FORBIDDEN', significado: 'Token válido sem o escopo necessário.', acao: 'Solicite token com orders:write, orders:read ou exams:read, conforme a operação.' },
  { http: '403', codigo: 'PARTNER_NOT_FOUND', significado: 'A credencial não possui vínculo válido com um parceiro.', acao: 'Peça a revisão do vínculo da credencial ao laboratório.' },
  { http: '400 ou 422', codigo: 'MISSING_FIELD', significado: 'Campo obrigatório ausente; protocolo e nascimento respondem 422.', acao: 'Envie o campo indicado em campo e na mensagem.' },
  { http: '422', codigo: 'VALIDATION_ERROR', significado: 'Formato, tamanho, data ou valor fora da regra.', acao: 'Corrija somente o campo indicado; o valor enviado não é ecoado.' },
  { http: '422', codigo: 'INVALID_CPF', significado: 'CPF inexistente pelos dígitos verificadores.', acao: 'Confira os 11 dígitos do CPF antes de reenviar.' },
  { http: '422', codigo: 'INVALID_PROTOCOL', significado: 'protocolo_parceiro fora do formato aceito.', acao: 'Use 1 a 64 letras, números, hífen, underline ou ponto.' },
  { http: '400', codigo: 'INVALID_REFERENCE', significado: 'Protocolo da consulta de status fora do formato aceito.', acao: 'Consulte pelo protocolo_parceiro original, usando somente os caracteres permitidos.' },
  { http: '400', codigo: 'INVALID_JSON', significado: 'O corpo não contém um JSON válido.', acao: 'Revise a serialização e o cabeçalho Content-Type: application/json.' },
  { http: '422', codigo: 'EXAM_CODE_NOT_FOUND', significado: 'Um ou mais códigos não existem no catálogo ativo.', acao: 'Use posicoes e nao_encontrados para corrigir; o pedido inteiro é recusado.' },
  { http: '422', codigo: 'DUPLICATE_EXAM_CODE', significado: 'O mesmo código de exame aparece mais de uma vez no pedido.', acao: 'Remova as repetições indicadas em duplicados e posicoes; nada é gravado.' },
  { http: '422', codigo: 'TOO_MANY_EXAMS', significado: 'Quantidade de exames acima do limite.', acao: 'Divida a solicitação em pedidos distintos, cada um com protocolo único.' },
  { http: '409', codigo: 'DUPLICATE_ORDER', significado: 'O protocolo_parceiro já foi recebido para este parceiro.', acao: 'Trate como reenvio idempotente usando pedido_id e situacao; não crie outro protocolo para o mesmo pedido.' },
  { http: '413', codigo: 'PAYLOAD_TOO_LARGE', significado: 'O corpo excede o tamanho máximo, medido pelos bytes recebidos.', acao: 'Reduza o JSON e reenvie com um protocolo único se o pedido não tiver sido aceito.' },
  { http: '429', codigo: 'RATE_LIMITED', significado: 'Limite temporário de chamadas ou bloqueio por tentativas inválidas.', acao: 'Respeite o cabeçalho Retry-After e o campo retry_after antes de tentar novamente.' },
  { http: '429', codigo: 'LOCKED', significado: 'Código interno do bloqueio temporário por tentativas inválidas; a resposta pública usa RATE_LIMITED.', acao: 'Aguarde o Retry-After e revise as credenciais; não faça novas tentativas durante o bloqueio.' },
  { http: '429', codigo: 'QUEUE_FULL', significado: 'A fila de pedidos aguardando autorização atingiu o teto.', acao: 'Aguarde o laboratório processar a fila; consulte os pedidos já enviados pelo protocolo.' },
  { http: '404', codigo: 'ORDER_NOT_FOUND', significado: 'Protocolo inexistente ou pertencente a outro parceiro.', acao: 'Confira o protocolo_parceiro e a credencial usada; a resposta é propositalmente igual nos dois casos.' },
  { http: '200', codigo: 'ORDER_NOT_PROCESSED', significado: 'Pedido recebido, mas não processado; aparece dentro de erro na consulta.', acao: 'Contate o laboratório e informe o protocolo_parceiro.' },
  { http: '405', codigo: 'METHOD_NOT_ALLOWED', significado: 'Método HTTP diferente de POST ou GET no endpoint de pedidos.', acao: 'Use POST para criar e GET para consultar.' },
  { http: '500', codigo: 'INTERNAL_ERROR', significado: 'Falha interna sem exposição de detalhes.', acao: 'Repita somente após consultar o status pelo protocolo, para evitar duplicidade.' },
  { http: '400 ou 405', codigo: 'invalid_request', significado: 'Requisição OAuth malformada ou método diferente de POST.', acao: 'Envie POST com JSON ou formulário e grant_type=client_credentials.' },
  { http: '401', codigo: 'invalid_client', significado: 'Credenciais OAuth ausentes, inválidas ou revogadas.', acao: 'Confira client_id/client_secret; se o segredo vazou, solicite regeneração.' },
  { http: '400', codigo: 'unsupported_grant_type', significado: 'Fluxo OAuth diferente de client_credentials.', acao: 'Use grant_type=client_credentials.' },
  { http: '400', codigo: 'invalid_scope', significado: 'Foi solicitado escopo não autorizado para a credencial.', acao: 'Solicite apenas os escopos liberados ou omita scope.' },
  { http: '500', codigo: 'server_error', significado: 'Falha interna ao emitir o token.', acao: 'Aguarde e tente novamente; se persistir, contate o suporte.' },
]

const limite = (config: PartnerApiDocumentationConfig, regra: string, padrao: number) =>
  Number(config.limites[regra]?.limite) || padrao

export function partnerFunctionsBase(baseUrl: string) {
  const base = baseUrl.trim().replace(/\/+$/, '')
  return base.endsWith('/functions/v1') ? base : `${base}/functions/v1`
}

/** Conteúdo compartilhado pelo gerador do PDF e pela página /docs. */
export function buildPartnerApiDocumentation(config: PartnerApiDocumentationConfig) {
  const functionsBase = partnerFunctionsBase(config.baseUrl)
  const tokenUrl = `${functionsBase}/oauth-token`
  const ordersUrl = `${functionsBase}/partner-orders`
  const examsUrl = `${functionsBase}/list-exams-for-integration`
  const protocolo = 'PED-2026-00871'

  const createRequestExample = JSON.stringify({
    protocolo_parceiro: protocolo,
    paciente: {
      nome: 'Maria Aparecida Souza',
      cpf: '123.456.789-09',
      data_nascimento: '1985-04-17',
      sexo: 'F',
      telefone: '(84) 99999-1234',
    },
    exames: [{ codigo: 'VDRL' }, { codigo: 'FR' }],
    medico_solicitante: { nome: 'Dr. Rafael Andrade', conselho: 'CRM', uf: 'RN', numero_inscricao: '12345' },
  }, null, 2)

  const createResponseExample = JSON.stringify({
    success: true,
    pedido_id: 'b0f1c8e2-0000-4000-8000-000000000001',
    protocolo_parceiro: protocolo,
    status: 'RECEBIDO',
    message: 'Pedido recebido e aguardando autorização. O atendimento só é criado após liberação pela equipe do laboratório.',
    paciente: { nome: 'Maria Aparecida Souza', cpf: '123.456.789-09', cadastrado: false },
    exames: [
      { codigo: 'VDRL', nome: 'Pesquisa de Sífilis (VDRL)', status: 'RECEBIDO' },
      { codigo: 'FR', nome: 'Fator Reumatoide (FR)', status: 'RECEBIDO' },
    ],
  }, null, 2)

  const statusPendingExample = JSON.stringify({
    success: true,
    protocolo_parceiro: protocolo,
    recebido_em: '2026-12-04T13:42:05.000Z',
    protocolo: null,
    status: 'AGUARDANDO_AUTORIZACAO',
    atualizado_em: '2026-12-04T13:42:05.000Z',
    exames: [{ codigo: 'VDRL', nome: 'Pesquisa de Sífilis (VDRL)', status: 'RECEBIDO' }],
  }, null, 2)

  const statusReleasedExample = JSON.stringify({
    success: true,
    protocolo_parceiro: protocolo,
    recebido_em: '2026-12-04T13:42:05.000Z',
    protocolo: '192-00',
    status: 'LIBERADO',
    atualizado_em: '2026-12-04T15:15:30.000Z',
    exames: [{ codigo: 'VDRL', nome: 'Pesquisa de Sífilis (VDRL)', status: 'LIBERADO' }],
  }, null, 2)

  const examListResponseExample = JSON.stringify({
    exams: [{
      code: 'VDRL',
      name: 'Pesquisa de Sífilis (VDRL)',
      material: 'Soro',
      sector: 'Imunologia',
      is_active: true,
      parent_code: null,
      parameter_order: null,
      laudos: [{ code: 'L001', name: 'Laudo Padrão', order: 1, is_active: true }],
      bench_laudos: [{ bench: 'Imunologia', laudo_code: 'L001' }],
    }],
  }, null, 2)

  const errorExamples = {
    examNotFound: JSON.stringify({
      success: false,
      error: 'EXAM_CODE_NOT_FOUND',
      message: 'Código(s) de exame não reconhecido(s) na lista "exames": posição 2 (código XYZ1). Nenhum pedido foi criado.',
      protocolo_parceiro: protocolo,
      posicoes: [2],
      nao_encontrados: [{ posicao: 2, codigo: 'XYZ1' }],
    }, null, 2),
    duplicateExam: JSON.stringify({
      success: false,
      error: 'DUPLICATE_EXAM_CODE',
      message: 'Código(s) de exame repetido(s) no mesmo pedido: posições 1 e 3. Nenhum pedido foi criado.',
      protocolo_parceiro: protocolo,
      posicoes: [1, 3],
      duplicados: [{ codigo: 'VDRL', posicoes: [1, 3] }],
    }, null, 2),
    duplicateOrder: JSON.stringify({
      success: false,
      error: 'DUPLICATE_ORDER',
      message: 'Já existe um pedido com este protocolo_parceiro',
      pedido_id: 'b0f1c8e2-0000-4000-8000-000000000001',
      situacao: 'AGUARDANDO_AUTORIZACAO',
      protocolo_parceiro: protocolo,
      protocolo: null,
    }, null, 2),
    rateLimited: JSON.stringify({
      success: false,
      error: 'RATE_LIMITED',
      message: 'Limite de requisições excedido. Aguarde 42 segundos e tente novamente.',
      retry_after: 42,
    }, null, 2),
  }

  const limitesTexto = [
    `Corpo do POST: até ${LIMITES_PEDIDO.corpoBytes / 1024} KB, medidos pelos bytes recebidos.`,
    `Exames: até ${LIMITES_PEDIDO.exames} por pedido; cada código tem até ${LIMITES_PEDIDO.codigoExame} caracteres e não pode se repetir.`,
    `Textos curtos: até ${LIMITES_PEDIDO.textoCurto} caracteres; observações: até ${LIMITES_PEDIDO.observacao.toLocaleString('pt-BR')}; listas: até ${LIMITES_PEDIDO.listaItens} itens de ${LIMITES_PEDIDO.listaItem} caracteres.`,
    `E-mail: até ${LIMITES_PEDIDO.email} caracteres; telefone: ${LIMITES_PEDIDO.telefoneMin} a ${LIMITES_PEDIDO.telefoneMax} dígitos; protocolo: 1 a 64 caracteres.`,
    `POST de pedidos: ${limite(config, 'partner_post_parceiro', 120)}/minuto por parceiro e ${limite(config, 'partner_post_empresa', 600)}/minuto por empresa.`,
    `Consulta de status: ${limite(config, 'partner_get_parceiro', 120)}/minuto por parceiro; catálogo de exames: ${limite(config, 'list_exams_parceiro', 30)}/minuto por parceiro.`,
    `Token: ${limite(config, 'oauth_client_sucesso', 30)} emissões/minuto por client_id; tentativas inválidas: ${limite(config, 'oauth_ip', 30)}/minuto por IP.`,
    `Bloqueio por tentativas: ${limite(config, 'oauth_falhas_par', 5)} falhas do mesmo client_id+IP ou ${limite(config, 'oauth_falhas_ip', 20)} do mesmo IP em 15 minutos bloqueiam por 15 minutos.`,
    `Fila aguardando autorização: ${limite(config, 'fila_pendentes_parceiro', 500)} pedidos por parceiro e ${limite(config, 'fila_pendentes_empresa', 2000).toLocaleString('pt-BR')} por empresa.`,
  ]

  return {
    versao: PARTNER_GUIDE_VERSION,
    atualizadoEm: PARTNER_GUIDE_UPDATED_AT,
    baseUrl: config.baseUrl,
    functionsBase,
    tokenUrl,
    ordersUrl,
    examsUrl,
    protocolo,
    createRequestExample,
    createResponseExample,
    statusPendingExample,
    statusReleasedExample,
    examListResponseExample,
    errorExamples,
    errors: PARTNER_API_ERRORS,
    limitesTexto,
    exigirProtocolo: config.exigirProtocolo,
    exigirNascimento: config.exigirNascimento,
    boasPraticas: [
      'Guarde client_id e client_secret somente no servidor do parceiro; nunca no navegador, aplicativo, URL ou log.',
      'O token vale 1 hora (expires_in=3600) e não possui refresh token: solicite outro antes de expirar ou ao receber 401.',
      'Use um protocolo_parceiro único por pedido e guarde-o para consultar o status.',
      'Ao reenviar o mesmo protocolo, trate DUPLICATE_ORDER como idempotência usando pedido_id e situacao; não envie dados do paciente para consultar.',
      'Respeite Retry-After em RATE_LIMITED e aguarde a liberação da fila em QUEUE_FULL.',
      'Se o segredo vazar, solicite imediatamente a regeneração das credenciais ao laboratório; a credencial anterior é revogada.',
      'Enquanto o status for AGUARDANDO_AUTORIZACAO, aguarde a equipe do laboratório autorizar o pedido; o protocolo interno permanece null.',
      'Suporte: comercial@inovacodigoia.com.br · (84) 9450-5536.',
    ],
  }
}

export type PartnerApiDocumentation = ReturnType<typeof buildPartnerApiDocumentation>
