import type { ApiEndpoint } from '@/data/apiDocs'
import type { PartnerApiDocumentation } from '@/lib/partnerApiDocumentation'

/** Endpoints de parceiros derivados da mesma fonte usada pelo PDF. */
export function partnerApiDocEndpoints(content: PartnerApiDocumentation): ApiEndpoint[] {
  return [
    {
      id: 'fn-oauth-token-partner',
      method: 'POST',
      path: '/oauth-token',
      baseUrl: content.functionsBase,
      summary: 'Obter token de acesso do parceiro (OAuth2)',
      description: `Fluxo client_credentials. O token vale 1 hora e não tem refresh token. ${content.identificacaoEmpresa.join(' ')} Guarde o client_secret somente no servidor do parceiro, nunca em URL ou log. Em caso de vazamento, solicite regeneração. A lista de IP da empresa em Bloquear pode recusar com 401 invalid_client. Credenciais válidas não são bloqueadas por tentativas inválidas de outras origens; limites e bloqueios reais estão na seção de limites.`,
      scope: 'partner',
      auth: 'client_id + client_secret no corpo JSON/formulário ou Basic',
      params: [
        { name: 'grant_type', in: 'body', type: 'string', required: true, description: 'Sempre client_credentials' },
        { name: 'client_id', in: 'body', type: 'string', required: true, description: 'Identificador público gerado no cadastro do parceiro' },
        { name: 'client_secret', in: 'body', type: 'string', required: true, description: 'Segredo exibido uma única vez' },
        { name: 'scope', in: 'body', type: 'string', required: false, description: 'Opcional; omitir usa todos os escopos liberados' },
      ],
      requestExample: `POST ${content.tokenUrl}\nContent-Type: application/json\n\n{\n  "grant_type": "client_credentials",\n  "client_id": "axis_cid_...",\n  "client_secret": "••••••••••••••••"\n}`,
      responseExample: `{\n  "access_token": "eyJhbGciOi...",\n  "token_type": "Bearer",\n  "expires_in": 3600,\n  "scope": "orders:write orders:read exams:read"\n}\n\n// 429 — respeitar Retry-After\n${content.errorExamples.rateLimited}`,
    },
    {
      id: 'fn-partner-orders-create',
      method: 'POST',
      path: '/partner-orders',
      baseUrl: content.functionsBase,
      summary: 'Enviar pedido de atendimento',
      description: `Registra na fila Pedidos Recebidos; nada é criado no atendimento antes da autorização. Obrigatórios: paciente.nome, paciente.cpf e pelo menos um exame. protocolo_parceiro: ${content.campos.protocolo.description} paciente.data_nascimento: ${content.campos.nascimento.description} Códigos repetidos são recusados com as posições. Reenvio do mesmo protocolo responde DUPLICATE_ORDER com pedido_id e situacao, sem dados do paciente. ${content.limitesTexto.join(' ')} Em Bloquear, IP fora da lista recebe 403 IP_NOT_ALLOWED. Na homologação: ${content.regrasHomologacao.join(' ')}`,
      scope: 'partner',
      auth: 'Authorization: Bearer <access_token>',
      params: [
        { name: 'Authorization', in: 'header', type: 'string', required: true, description: 'Token obtido em /oauth-token' },
        { name: 'Content-Type', in: 'header', type: 'string', required: true, description: 'application/json; charset=utf-8 opcional; outros tipos respondem 415' },
        { name: 'protocolo_parceiro', in: 'body', type: 'string', required: content.campos.protocolo.required, description: content.campos.protocolo.description },
        { name: 'paciente.nome', in: 'body', type: 'string', required: true, description: 'Nome do paciente' },
        { name: 'paciente.cpf', in: 'body', type: 'string', required: true, description: 'CPF com dígitos verificadores válidos' },
        { name: 'paciente.data_nascimento', in: 'body', type: 'AAAA-MM-DD', required: content.campos.nascimento.required, description: content.campos.nascimento.description },
        { name: 'exames', in: 'body', type: 'array', required: true, description: 'Pelo menos um { codigo }; códigos internos, sem repetição' },
        { name: 'medico_solicitante', in: 'body', type: 'object', required: false, description: 'Dados opcionais do médico' },
        { name: 'convenio', in: 'body', type: 'object', required: false, description: 'Dados opcionais do convênio' },
      ],
      requestExample: `POST ${content.ordersUrl}\nAuthorization: Bearer {token}\nContent-Type: application/json\n\n${content.createRequestExample}`,
      responseExample: `// 202 — formato mantido\n${content.createResponseExample}\n\n// 422 — código desconhecido\n${content.errorExamples.examNotFound}\n\n// 422 — código repetido\n${content.errorExamples.duplicateExam}\n\n// 409 — reenvio idempotente, sem dados do paciente\n${content.errorExamples.duplicateOrder}`,
    },
    {
      id: 'fn-partner-orders-status',
      method: 'GET',
      path: '/partner-orders/{protocolo_parceiro}',
      baseUrl: content.functionsBase,
      summary: 'Consultar status somente pelo protocolo do parceiro',
      description: `Só encontra pedidos do parceiro dono do token e nunca devolve dados do paciente. Enquanto aguarda autorização, status=AGUARDANDO_AUTORIZACAO e protocolo=null: não reenvie. Produção: ABERTO, AGUARDANDO, COLETA_REALIZADA, EM_ANALISE, VALIDACAO, LIBERADO, CONCLUIDO, CANCELADO ou ERRO, além da espera inicial; cada exame tem estado próprio. Homologação pode simular PRONTO, com exames PRONTO e atualizado_em posterior ao recebimento; protocolo permanece null. LIBERADO/CONCLUIDO da produção continuam intactos. IP fora da lista em Bloquear recebe 403 IP_NOT_ALLOWED. Referência malformada responde 400 INVALID_REFERENCE; inexistente ou de outro parceiro responde 404 ORDER_NOT_FOUND.`,
      scope: 'partner',
      auth: 'Authorization: Bearer <access_token>',
      params: [
        { name: 'Authorization', in: 'header', type: 'string', required: true, description: 'Token obtido em /oauth-token' },
        { name: 'protocolo_parceiro', in: 'path', type: 'string', required: true, description: 'O identificador original enviado pelo parceiro' },
      ],
      requestExample: `GET ${content.ordersUrl}/${content.protocolo}\nAuthorization: Bearer {token}`,
      responseExample: `// Aguardando autorização\n${content.statusPendingExample}\n\n// Pedido liberado\n${content.statusReleasedExample}\n\n// 400\n{ "success": false, "error": "INVALID_REFERENCE", "message": "Protocolo inválido" }\n\n// 404\n{ "success": false, "error": "ORDER_NOT_FOUND", "message": "Nenhum pedido encontrado com o protocolo informado" }`,
    },
    {
      id: 'fn-list-exams-partner',
      method: 'GET',
      path: '/list-exams-for-integration',
      baseUrl: content.functionsBase,
      summary: 'Listar códigos de exames para pedidos',
      description: 'URL completa e autenticação Bearer obrigatórias. IP fora da lista em Bloquear recebe 403 IP_NOT_ALLOWED. Retorna exames ativos e parâmetros do catálogo da empresa; parent_code identifica parâmetros filhos. Use somente code e name para montar o pedido; os demais campos descrevem material, setor e catálogo.',
      scope: 'partner',
      auth: 'Authorization: Bearer <access_token>',
      params: [
        { name: 'Authorization', in: 'header', type: 'string', required: true, description: 'Token obtido em /oauth-token' },
        { name: 'page', in: 'query', type: 'number', required: false, description: 'Página; padrão 1' },
        { name: 'limit', in: 'query', type: 'number', required: false, description: 'Itens por página; padrão 2000' },
      ],
      requestExample: `GET ${content.examsUrl}\nAuthorization: Bearer {token}`,
      responseExample: content.examListResponseExample,
    },
  ]
}
