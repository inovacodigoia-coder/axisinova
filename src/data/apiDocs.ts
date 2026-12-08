/**
 * Especificação da API do AxisInova.
 * Sempre que uma nova função, RPC ou tabela for criada, adicione aqui —
 * a página /docs é gerada automaticamente a partir deste arquivo.
 */

import { buildPartnerApiDocumentation, type PartnerApiDocumentationConfig } from '@/lib/partnerApiDocumentation'
import { partnerApiDocEndpoints } from '@/data/partnerApiDocs'

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
export type Scope = 'company' | 'system' | 'partner'

export interface ApiParam {
  name: string
  in: 'path' | 'query' | 'header' | 'body'
  type: string
  required?: boolean
  description: string
}

export interface ApiEndpoint {
  id: string
  method: HttpMethod
  path: string
  /** Base dinâmica usada pelos endpoints de parceiros. */
  baseUrl?: string
  summary: string
  description?: string
  scope: Scope
  auth: string
  params?: ApiParam[]
  requestExample?: string
  responseExample?: string
}

export interface ApiGroup {
  tag: string
  description: string
  endpoints: ApiEndpoint[]
}

export const API_INFO = {
  title: 'AxisInova API',
  version: '1.0.0',
  description:
    'API do sistema de gestão clínica e laboratorial AxisInova. Endpoints de plataforma (Edge Functions), procedures do banco (RPC) e acesso a dados via REST com RLS por empresa.',
  updatedAt: '2026-12-08',
}

// Host oficial da API. O domínio do site serve apenas o app web e não roteia
// as Edge Functions, por isso a base de API vem da configuração do ambiente.
const API_ROOT = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, '') ?? ''


const FUNCTIONS_BASE = `${API_ROOT}/functions/v1`
const REST_BASE = `${API_ROOT}/rest/v1`

export const API_BASES = { functions: FUNCTIONS_BASE, rest: REST_BASE }

const DEFAULT_PARTNER_DOCUMENTATION = buildPartnerApiDocumentation({
  baseUrl: API_ROOT,
  exigirProtocolo: true,
  exigirNascimento: true,
  limites: {},
})

export const API_GROUPS: ApiGroup[] = [
  {
    tag: 'homologacao-parceiros',
    description: `Homologação independente por empresa: ativação exclusiva do Super Admin, credenciais, catálogo e pedidos fictícios separados da produção. Tela em Parceiros → Homologação; resultados registrados sem tokens, segredos ou dados clínicos. ${DEFAULT_PARTNER_DOCUMENTATION.regrasHomologacao.join(' ')}`,
    endpoints: [{ id: 'rpc-partner_homologacao_simular_andamento', method: 'POST', path: '/rpc/partner_homologacao_simular_andamento', scope: 'system', auth: 'Login de Super Admin', summary: 'Simular andamento de pedido fictício', description: 'Homologação ativa e parceiro autorizado da empresa informada. Atualiza somente pedido e exames fictícios, com carimbo de tempo e auditoria; bloqueia regressão e mudança em encerrados. Nunca altera produção.', params: [{ name: '_company_id', in: 'body', type: 'uuid', required: true, description: 'Empresa da homologação' }, { name: '_pedido_id', in: 'body', type: 'uuid', required: true, description: 'Pedido em partner_sandbox_orders da empresa' }, { name: '_status', in: 'body', type: 'string', required: true, description: 'collection_done, in_analysis, ready, released, completed, cancelled ou error' }] }, ...['partner_homologacao_configurar', 'partner_homologacao_cpf_salvar', 'partner_homologacao_catalogo_sincronizar', 'partner_homologacao_url_salvar', 'partner_homologacao_contexto', 'partner_homologacao_parceiro_autorizar'].map(name => ({
      id: `rpc-${name}`, method: 'POST' as const, path: `/rpc/${name}`, summary: name,
      scope: 'company' as const, auth: ['partner_homologacao_configurar', 'partner_homologacao_url_salvar'].includes(name) ? 'Login de Super Admin' : 'Login da própria empresa; escrita exige gestor administrativo',
      description: 'Produção permanece independente. Credenciais de teste são validadas pelo ambiente cadastrado no servidor. Desativar interrompe somente testes. A guarda legada is_sandbox continua apenas na empresa dedicada de testes.',
    })), { id: 'fn-partner-homologacao-teste', method: 'POST' as const, path: '/partner-homologacao-teste', baseUrl: FUNCTIONS_BASE, summary: 'Executar verificações de homologação e salvar resultado', scope: 'company' as const, auth: 'Login administrativo da própria empresa, homologação ativa', description: 'Verifica OAuth, catálogo, POST 202, GET 200, reenvio 409 e CPF fora da lista 422. Usa o servidor da API; não certifica o IP/conexão externos do parceiro. Guarda apenas resultado de verificações, protocolo fictício e responsável; nunca segredo/token. Payloads clínicos são descartados na homologação.', params: [{ name: 'partner_id', in: 'body' as const, type: 'uuid', required: true, description: 'Parceiro autorizado da própria empresa' }, { name: 'secret', in: 'body' as const, type: 'string', required: true, description: 'Segredo de homologação usado apenas em memória' }, { name: 'exam_code', in: 'body' as const, type: 'string', required: true, description: 'Código do catálogo de homologação' }] }],
  },
  {
    tag: 'seguranca-parceiros',
    description: 'Lista de IPs e transição de tokens. Somente Super Admin; regras checadas no banco.',
    endpoints: [
      ...['partner_api_ip_painel', 'partner_api_ip_salvar', 'partner_api_ip_remover', 'partner_api_ip_modo', 'partner_api_token_transicao'].map(name => ({
        id: `rpc-${name}`, method: 'POST' as const, path: `/rpc/${name}`,
        summary: name, scope: 'system' as const, auth: 'Login de Super Admin',
        description: 'Configuração exclusiva do Super Admin com auditoria. Lista por empresa, no máximo 50 entradas; Bloquear exige IP ativo. Transição inicia por 2 horas ou é encerrada imediatamente.',
      })),
    ],
  },
  {
    tag: 'auth',
    description: 'Autenticação e sessão de usuários. Escopo de sistema.',
    endpoints: [
      {
        id: 'auth-login',
        method: 'POST',
        path: '/auth/v1/token?grant_type=password',
        summary: 'Login (e-mail e senha)',
        description: 'Retorna access_token (JWT) e refresh_token. No app é usado via supabase.auth.signInWithPassword().',
        scope: 'system',
        auth: 'apikey (publishable)',
        params: [
          { name: 'email', in: 'body', type: 'string', required: true, description: 'E-mail do usuário' },
          { name: 'password', in: 'body', type: 'string', required: true, description: 'Senha' },
        ],
        requestExample: `{
  "email": "usuario@clinica.com.br",
  "password": "••••••••"
}`,
        responseExample: `{
  "access_token": "eyJhbGciOi...",
  "token_type": "bearer",
  "expires_in": 3600,
  "refresh_token": "v1.M2Rk...",
  "user": { "id": "uuid", "email": "usuario@clinica.com.br" }
}`,
      },
      {
        id: 'auth-logout',
        method: 'POST',
        path: '/auth/v1/logout',
        summary: 'Logout',
        scope: 'system',
        auth: 'Bearer JWT',
        responseExample: '204 No Content',
      },
      {
        id: 'auth-me',
        method: 'GET',
        path: '/auth/v1/user',
        summary: 'Usuário autenticado',
        description: 'Revalida o token no servidor de auth e retorna o usuário corrente.',
        scope: 'system',
        auth: 'Bearer JWT',
        responseExample: `{ "id": "uuid", "email": "usuario@clinica.com.br", "user_metadata": { "full_name": "Maria" } }`,
      },
      {
        id: 'auth-recover',
        method: 'POST',
        path: '/auth/v1/recover',
        summary: 'Recuperação de senha',
        scope: 'system',
        auth: 'apikey (publishable)',
        requestExample: `{ "email": "usuario@clinica.com.br" }`,
      },
    ],
  },
  {
    tag: 'users',
    description: 'Gestão de usuários e credenciais. Criação é feita por administradores da empresa.',
    endpoints: [
      {
        id: 'fn-create-user',
        method: 'POST',
        path: '/create-user',
        summary: 'Criar usuário da empresa',
        description: 'Cria o usuário no Auth e o registro em profiles vinculado à empresa do administrador.',
        scope: 'company',
        auth: 'Bearer JWT (admin da empresa)',
        params: [
          { name: 'email', in: 'body', type: 'string', required: true, description: 'E-mail de acesso' },
          { name: 'password', in: 'body', type: 'string', required: true, description: 'Senha inicial' },
          { name: 'full_name', in: 'body', type: 'string', required: true, description: 'Nome completo' },
          { name: 'role', in: 'body', type: 'string', required: false, description: 'Função (receptionist, doctor, billing, ...)' },
          { name: 'company_id', in: 'body', type: 'uuid', required: true, description: 'Empresa do usuário' },
        ],
        requestExample: `{
  "email": "recepcao@clinica.com.br",
  "password": "Senha@123",
  "full_name": "Ana Recepção",
  "role": "receptionist",
  "company_id": "uuid-da-empresa"
}`,
        responseExample: `{ "success": true, "user_id": "uuid" }`,
      },
      {
        id: 'fn-set-password',
        method: 'POST',
        path: '/set-user-password',
        summary: 'Redefinir senha manualmente',
        scope: 'company',
        auth: 'Bearer JWT (admin da empresa)',
        params: [
          { name: 'user_id', in: 'body', type: 'uuid', required: true, description: 'Usuário alvo' },
          { name: 'password', in: 'body', type: 'string', required: true, description: 'Nova senha' },
        ],
        requestExample: `{ "user_id": "uuid", "password": "NovaSenha@123" }`,
        responseExample: `{ "success": true }`,
      },
      {
        id: 'fn-get-user-email',
        method: 'POST',
        path: '/get-user-email',
        summary: 'Consultar e-mail de um usuário',
        description: 'Usado no modal Editar Usuário para exibir o e-mail de login.',
        scope: 'company',
        auth: 'Bearer JWT (admin da empresa)',
        requestExample: `{ "user_id": "uuid" }`,
        responseExample: `{ "email": "usuario@clinica.com.br" }`,
      },
    ],
  },
  {
    tag: 'empresas',
    description: 'Administração de empresas (tenant). Escopo de sistema — apenas Super Admin.',
    endpoints: [
      {
        id: 'fn-delete-company',
        method: 'POST',
        path: '/delete-company',
        summary: 'Excluir empresa e dados vinculados',
        scope: 'system',
        auth: 'Bearer JWT (super admin)',
        requestExample: `{ "company_id": "uuid" }`,
        responseExample: `{ "success": true, "deleted": { "users": 12, "orders": 340 } }`,
      },
      {
        id: 'rest-companies',
        method: 'GET',
        path: '/companies?select=*',
        summary: 'Listar empresas',
        description: 'REST com RLS: super admin vê todas; demais usuários apenas a própria empresa.',
        scope: 'system',
        auth: 'Bearer JWT',
        responseExample: `[{ "id": "uuid", "name": "Clínica X", "nome_fantasia": "Clínica X", "is_active": true }]`,
      },
      {
        id: 'rpc-company-id',
        method: 'POST',
        path: '/rpc/get_user_company_id',
        summary: 'Empresa do usuário (RPC)',
        scope: 'system',
        auth: 'Bearer JWT',
        requestExample: `{ "_user_id": "uuid" }`,
        responseExample: `"uuid-da-empresa"`,
      },
      {
        id: 'rpc-has-role',
        method: 'POST',
        path: '/rpc/has_role',
        summary: 'Verificar papel do usuário (RPC)',
        scope: 'system',
        auth: 'Bearer JWT',
        requestExample: `{ "_user_id": "uuid", "_role": "super_admin" }`,
        responseExample: `true`,
      },
    ],
  },
  {
    tag: 'atendimentos',
    description: 'Pedidos de atendimento, pacientes e guias. Todos os dados são isolados por empresa (RLS).',
    endpoints: [
      {
        id: 'rest-orders-list',
        method: 'GET',
        path: '/attendance_orders?select=*&order=created_at.desc',
        summary: 'Listar pedidos de atendimento',
        scope: 'company',
        auth: 'Bearer JWT',
        params: [
          { name: 'status', in: 'query', type: 'string', description: 'Filtro: eq.waiting | eq.collection_done | eq.open | eq.deleted' },
          { name: 'origin_id', in: 'query', type: 'uuid', description: 'Filtrar pela origem ativa' },
        ],
        responseExample: `[{
  "id": "uuid",
  "order_number": "128-00",
  "patient_id": "uuid",
  "status": "waiting",
  "origin_id": "uuid"
}]`,
      },
      {
        id: 'rest-orders-create',
        method: 'POST',
        path: '/attendance_orders',
        summary: 'Criar pedido de atendimento',
        description: 'O número do protocolo deve ser obtido via RPC next_attendance_order_number. Um trigger valida que a origem pertence à empresa.',
        scope: 'company',
        auth: 'Bearer JWT',
        requestExample: `{
  "company_id": "uuid",
  "origin_id": "uuid",
  "patient_id": "uuid",
  "order_number": "129-00",
  "status": "waiting"
}`,
      },
      {
        id: 'rpc-next-order',
        method: 'POST',
        path: '/rpc/next_attendance_order_number',
        summary: 'Gerar próximo protocolo (RPC atômica)',
        scope: 'company',
        auth: 'Bearer JWT',
        requestExample: `{ "_company_id": "uuid", "_origin_id": "uuid", "_origin_code": "00" }`,
        responseExample: `"129-00"`,
      },
      {
        id: 'rest-patients',
        method: 'GET',
        path: '/patients?select=*&or=(cpf.eq.000,full_name.ilike.*maria*)',
        summary: 'Buscar pacientes',
        scope: 'company',
        auth: 'Bearer JWT',
      },
    ],
  },
  {
    tag: 'laboratorio',
    description: 'Catálogo de exames, resultados, laudos e configurações do laboratório.',
    endpoints: [
      {
        id: 'rest-exams',
        method: 'GET',
        path: '/exams?select=*&is_active=eq.true',
        summary: 'Catálogo de exames',
        scope: 'company',
        auth: 'Bearer JWT',
      },
      {
        id: 'rest-results',
        method: 'GET',
        path: '/lab_exam_results?select=*,lab_result_values(*)',
        summary: 'Resultados por pedido',
        scope: 'company',
        auth: 'Bearer JWT',
        params: [{ name: 'order_id', in: 'query', type: 'uuid', description: 'eq.<uuid> do pedido' }],
      },
      {
        id: 'rest-results-save',
        method: 'PATCH',
        path: '/lab_result_values?id=eq.<uuid>',
        summary: 'Salvar/alterar valor digitado',
        scope: 'company',
        auth: 'Bearer JWT (permissão Digitar)',
        requestExample: `{ "value": "13.4", "status": "typed" }`,
      },
      {
        id: 'rest-methods',
        method: 'GET',
        path: '/lab_methods?select=*',
        summary: 'Metodologias analíticas',
        scope: 'company',
        auth: 'Bearer JWT',
      },
      {
        id: 'rest-templates',
        method: 'GET',
        path: '/lab_report_templates?select=*',
        summary: 'Templates de laudo',
        scope: 'company',
        auth: 'Bearer JWT',
      },
    ],
  },
  {
    tag: 'interfaceamento',
    description:
      'Integração com analisadores laboratoriais (middleware local). Autenticação recomendada: OAuth2 client credentials (Authorization: Bearer). A API Key fixa (X-API-Key) segue aceita como legado em todos os endpoints deste grupo.',
    endpoints: [
      {
        id: 'fn-oauth-token',
        method: 'POST',
        path: '/oauth-token',
        summary: 'Obter token de acesso (OAuth2 client credentials)',
        description:
          'Fluxo client_credentials (RFC 6749 §4.4). Troca client_id + client_secret por um access_token JWT de curta duração (3600s). Aceita corpo application/x-www-form-urlencoded ou JSON, e também client_secret_basic (Authorization: Basic base64(client_id:client_secret)). Escopos disponíveis: exams:read, orders:read, results:write. Não há refresh token — solicite outro token quando expirar.',
        scope: 'company',
        auth: 'Público (credenciais no corpo ou Basic)',
        params: [
          { name: 'grant_type', in: 'body', type: 'string', required: true, description: 'Deve ser "client_credentials"' },
          { name: 'client_id', in: 'body', type: 'string', required: true, description: 'Client ID gerado no painel de Integração de Equipamentos' },
          { name: 'client_secret', in: 'body', type: 'string', required: true, description: 'Client Secret exibido apenas na criação' },
          { name: 'scope', in: 'body', type: 'string', required: false, description: 'Escopos separados por espaço. Omitido = todos os escopos do client' },
        ],
        requestExample: `grant_type=client_credentials&client_id=axis_cid_...&client_secret=axis_sec_...&scope=exams:read orders:read results:write`,
        responseExample: `{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "scope": "exams:read orders:read results:write"
}

// erro
{ "error": "invalid_client", "error_description": "Credenciais inválidas ou revogadas" }

// 429 limite ou bloqueio (cabeçalho Retry-After: segundos de espera)
{ "error": "RATE_LIMITED", "error_description": "Limite de requisições excedido. Aguarde 42 segundos e tente novamente." }
// a credencial é conferida antes de qualquer bloqueio: credencial válida nunca é recusada por bloqueio de IP;
// limites: 30 tokens emitidos/min por client_id; 30 tentativas inválidas/min por IP;
// 5 credenciais erradas em 15 min do mesmo client_id + IP bloqueiam esse par por 15 min;
// 20 credenciais erradas em 15 min do mesmo IP bloqueiam o IP por 15 min (só para credenciais erradas)`,
      },
      {
        id: 'fn-receive-result',
        method: 'POST',
        path: '/receive-instrument-result',
        summary: 'Receber resultado de equipamento',
        description:
          'Endpoint autenticado por X-API-Key. Um parâmetro por chamada. O result_id identifica o exame no pedido e é compartilhado pelos parâmetros do mesmo painel; parameter_result_id identifica a gravação individual do parâmetro. A amostra é identificada pelo mesmo "sample_barcode" devolvido em /list-orders-for-integration. Toda rejeição vem com { success: false, error } e status 4xx — nunca 200 silencioso. Toda tentativa recebida (gravada, rejeitada, ignorada ou reenvio com idempotency_key repetida) fica registrada no Log de Integração (Cadastros > Equipamentos > Integração > Log de Integração), com amostra, pedido, exame, valor e motivo — consultável dias depois. Só não é registrada a chamada que falha na autenticação (401/403), pois não há empresa identificada.',
        scope: 'company',
        auth: 'Authorization: Bearer <access_token> (OAuth2) ou X-API-Key (legado)',
        params: [
          { name: 'Authorization', in: 'header', type: 'string', required: false, description: 'Bearer <access_token> obtido em /oauth-token (recomendado)' },
          { name: 'X-API-Key', in: 'header', type: 'string', required: false, description: 'Chave de integração fixa da empresa (legado, alternativa ao Bearer)' },
          { name: 'idempotency_key', in: 'body', type: 'string', required: true, description: 'String única por evento. Reenvio da mesma chave devolve success: true com duplicate: true (registrado no log como "Reenvio"); se o evento anterior falhou, devolve 409 e exige nova chave' },
          { name: 'sample_barcode', in: 'body', type: 'string', required: true, description: 'Código de barras da amostra (samples[].sample_barcode). Também aceita o sample_code ou o número do pedido' },
          { name: 'equipment_id', in: 'body', type: 'string', required: true, description: 'Identificador de interface do equipamento (serial cadastrado)' },
          { name: 'test_code', in: 'body', type: 'string', required: true, description: 'Código do exame/parâmetro no equipamento' },
          { name: 'value', in: 'body', type: 'string', required: true, description: 'Valor do resultado' },
          { name: 'unit', in: 'body', type: 'string', required: false, description: 'Unidade de medida' },
          { name: 'flag', in: 'body', type: 'string', required: false, description: 'N (normal), L (baixo) ou H (alto)' },
          { name: 'reference_range', in: 'body', type: 'string', required: false, description: 'Faixa de referência do equipamento' },
          { name: 'result_datetime', in: 'body', type: 'string', required: false, description: 'ISO 8601 do horário do resultado' },
          { name: 'laudo_code', in: 'body', type: 'string', required: false, description: 'Código do laudo do exame (laudos[].code de /list-exams-for-integration). Opcional: sem ele o resultado é aceito e vai para o laudo já usado no exame, o laudo da bancada do exame ou o de Ordem 1 — nunca é recusado por falta de laudo. Código que não pertence ao exame (ou inativo) responde 409' },
        ],
        requestExample: `{
  "idempotency_key": "cobas-2026-08-25-000123",
  "sample_barcode": "17RGQ3RM6",
  "equipment_id": "COBAS-01",
  "test_code": "HB",
  "value": "13.4",
  "unit": "g/dL",
  "flag": null,
  "reference_range": null,
  "result_datetime": "2026-08-25T00:16:29-03:00"
}`,
        responseExample: `// 200 gravado (primeiro resultado do parâmetro)
{ "success": true, "status": "created", "result_id": "...", "parameter_result_id": "...", "parameter_key": "2", "protocol": "129-00", "exam": "Hemograma", "parameter": "Hemoglobina" }

// 200 substituiu um valor anterior (exame não liberado; com reteste solicitado, este resultado consome o reteste).
// O valor anterior fica no histórico do exame; reopened é sempre false (exame liberado nunca é reaberto pelo aparelho).
{ "success": true, "status": "overwritten", "previous_value": "7.09", "reopened": false, "result_id": "...", "parameter_result_id": "..." }

// 200 o resultado enviado é mais antigo que o valor atual (pelo result_datetime) — nada foi alterado.
// Valor digitado ou alterado à mão vale pelo horário da alteração: só resultado do aparelho mais novo que ela o substitui.
{ "success": true, "status": "ignored_older", "message": "Resultado ignorado: o result_datetime enviado é mais antigo que o valor atual..." }

// 200 evento repetido (mesma idempotency_key — não duplica nem sobrescreve)
{ "success": true, "status": "ignored_older", "duplicate": true, "message": "Evento já processado anteriormente" }

// 409 exame liberado (recusa definitiva: não repetir automaticamente; o LIS precisa desliberar e pedir reteste)
{ "success": false, "error": "exame_liberado", "message": "Exame já liberado; para aceitar novo resultado, desliberar o exame no sistema e pedir reteste." }

// 409 laudo_code não pertence ao exame (ou está inativo) — nada foi gravado
{ "success": false, "error": "laudo_code \"L009\" não pertence ao exame \"Hemograma\". Laudos deste exame: L001, L002." }

// 422 rejeição com motivo explícito (fica gravada no Log de Integração)
{ "success": false, "error": "Nenhum pedido encontrado com sample_barcode=17RGQ3RM6" }

// 409 reenvio de uma idempotency_key que já falhou — gere uma nova chave
{ "success": false, "error": "Reenvio recusado: idempotency_key já recebida e com falha anterior (...). Use uma nova idempotency_key para reenviar." }

// 400 campo obrigatório ausente (também registrado no log)
{ "success": false, "error": "test_code é obrigatório" }`,
      },

      {
        id: 'fn-receive-graphic',
        method: 'POST',
        path: '/receive-instrument-graphic',
        summary: 'Receber gráfico do equipamento (histograma/scattergram)',
        description:
          'Endpoint autenticado por X-API-Key para envio de imagens geradas pelo analisador (histogramas WBC/RBC/PLT, scattergramas). Um gráfico por chamada. A amostra é identificada pelo mesmo "sample_barcode" devolvido em /list-orders-for-integration. Toda rejeição vem com { success: false, error } e status 4xx — nunca 200 silencioso. Toda tentativa recebida (gravada, rejeitada ou reenvio) fica registrada no Log de Integração (Cadastros > Equipamentos > Integração), exceto falhas de autenticação (401/403).',
        scope: 'company',
        auth: 'Authorization: Bearer <access_token> (OAuth2) ou X-API-Key (legado)',
        params: [
          { name: 'Authorization', in: 'header', type: 'string', required: false, description: 'Bearer <access_token> obtido em /oauth-token (recomendado)' },
          { name: 'X-API-Key', in: 'header', type: 'string', required: false, description: 'Chave de integração fixa da empresa (legado, alternativa ao Bearer)' },
          { name: 'idempotency_key', in: 'body', type: 'string', required: true, description: 'String única por evento. Reenvio da mesma chave devolve success: true com duplicate: true' },
          { name: 'sample_barcode', in: 'body', type: 'string', required: true, description: 'Código de barras da amostra (samples[].sample_barcode)' },
          { name: 'equipment_id', in: 'body', type: 'string', required: true, description: 'Identificador de interface do equipamento (serial cadastrado)' },
          { name: 'item_code', in: 'body', type: 'string', required: true, description: 'Código do gráfico no equipamento (ex.: "12003"). Não precisa existir no Catálogo de Exames' },
          { name: 'label', in: 'body', type: 'string', required: false, description: 'Nome legível do gráfico (ex.: "Histograma WBC")' },
          { name: 'image_format', in: 'body', type: 'string', required: true, description: 'Formato da imagem: BMP, PNG, JPEG, GIF ou WEBP' },
          { name: 'image_base64', in: 'body', type: 'string', required: true, description: 'Conteúdo binário da imagem em base64 (máx. 2MB decodificados)' },
        ],
        requestExample: `{
  "idempotency_key": "cellagon-2026-08-28-000456",
  "sample_barcode": "17RGQ3RM6",
  "equipment_id": "CELLAGON-01",
  "item_code": "12003",
  "label": "Histograma WBC",
  "image_format": "BMP",
  "image_base64": "Qk0..."
}`,
        responseExample: `// 200 sucesso
{ "success": true, "graphic_id": "...", "protocol": "129-00", "item_code": "12003" }

// 200 evento repetido (não duplica o gráfico)
{ "success": true, "duplicate": true, "message": "Evento já processado anteriormente" }

// 422 rejeição com motivo explícito
{ "success": false, "error": "Nenhum pedido encontrado com sample_barcode=17RGQ3RM6" }
{ "success": false, "error": "image_base64 inválido, vazio ou maior que 2MB decodificados" }`,
      },

      {
        id: 'fn-list-exams',
        method: 'GET',
        path: '/list-exams-for-integration',
        summary: 'Catálogo de exames (sincronização do middleware)',
        description:
          'Lista os exames ativos da empresa da chave, para o middleware local puxar periodicamente (pull). Parâmetros do exame (e dos laudos ativos do exame) são retornados como itens filhos com parent_code; parâmetros OCULTOS também saem, com hidden = true (não aparecem no laudo, mas recebem valor do aparelho, ex.: WBCFlag), e result_type = "numeric" ou "text" (texto é gravado como veio). Cada exame traz laudos[] (code, name, order, is_active) e bench_laudos[] (bench, laudo_code — só para exibição). Apenas exames do Tipo "Laboratório" são devolvidos — exames do tipo "Clínica" nunca aparecem na resposta.',
        scope: 'company',
        auth: 'Authorization: Bearer <access_token> (OAuth2) ou X-API-Key (legado)',
        params: [
          { name: 'Authorization', in: 'header', type: 'string', required: false, description: 'Bearer <access_token> obtido em /oauth-token (recomendado)' },
          { name: 'X-API-Key', in: 'header', type: 'string', required: false, description: 'Chave de integração fixa da empresa (legado, alternativa ao Bearer)' },
          { name: 'page', in: 'query', type: 'number', required: false, description: 'Página (opcional, padrão 1)' },
          { name: 'limit', in: 'query', type: 'number', required: false, description: 'Itens por página (opcional, padrão 2000)' },
        ],
        responseExample: `{
  "exams": [
    {
      "code": "HB",
      "name": "Hemoglobina",
      "material": "Sangue total",
      "sector": "Hematologia",
      "is_active": true,
      "parent_code": null,
      "parameter_order": null,
      "laudos": [{ "code": "L001", "name": "Laudo Padrão", "order": 1, "is_active": true }],
      "bench_laudos": [{ "bench": "Hematologia", "laudo_code": "L001" }]
    },
    {
      "code": "WBCFlag",
      "name": "Alerta WBC",
      "material": "Sangue total",
      "sector": "Hematologia",
      "is_active": true,
      "parent_code": "HEM",
      "parameter_order": 24,
      "hidden": true,
      "result_type": "text"
    }
  ]
}`,
      },
      {
        id: 'fn-list-orders',
        method: 'GET',
        path: '/list-orders-for-integration',
        summary: 'Pedidos coletados/cancelados (pull do middleware)',
        description:
          'Lista pedidos cuja amostra foi coletada (ou que foram cancelados) após o horário informado em "since". Pedidos ainda não coletados não aparecem. Recomendado chamar a cada 1-2 minutos. Cada exame traz também o estado de liberação: status = "pending" (sem resultado), "resulted" (digitado, não liberado), "released" (liberado) ou "retest_requested" (reteste solicitado no LIS — reabra o exame na fila do aparelho e envie o resultado novo; vem com retest_requested_at em ISO-8601 UTC). Reteste só existe em exame não liberado: "released" vale só enquanto o exame está liberado; se o LIS desliberar o exame, ele volta a "resulted" (ou "pending" sem resultado) e o servidor deve tirar a marca de liberado. Quando released, vêm released_at (ISO-8601 UTC) e released_by = "manual" (digitado/liberado por uma pessoa no LIS) ou "instrument" (valor recebido pela integração do equipamento). Apenas exames de bancada INTERNA são enviados; exames de bancada de laboratório de apoio não aparecem. Quando um exame já enviado sai da bancada interna (troca pontual ou troca no cadastro), ele volta na lista com status = "cancelled" no nível do exame (dentro de samples[].exams[]): retire-o da fila do equipamento.',
        scope: 'company',
        auth: 'Authorization: Bearer <access_token> (OAuth2) ou X-API-Key (legado)',
        params: [
          { name: 'Authorization', in: 'header', type: 'string', required: false, description: 'Bearer <access_token> obtido em /oauth-token (recomendado)' },
          { name: 'X-API-Key', in: 'header', type: 'string', required: false, description: 'Chave de integração fixa da empresa (legado, alternativa ao Bearer)' },
          { name: 'since', in: 'query', type: 'string', required: false, description: 'ISO 8601 da última busca bem-sucedida. Vazio = últimas 24h' },
          { name: 'limit', in: 'query', type: 'number', required: false, description: 'Máximo de pedidos por chamada (padrão 500)' },
        ],
        responseExample: `{
  "orders": [
    {
      "order_label": "109-00-1-2",
      "status": "collected",
      "patient_ref": "12345",
      "patient_name": "Vera Lucia da Silva Nunes",
      "patient_birth_date": "1973-09-19",
      "patient_sex": "F",
      "samples": [
        {
          "sample_barcode": "17RGQ3RM6",
          "sample_code": "109-00-1-2",
          "collected_at": "2026-08-24T21:36:00.000Z",
          "material": "Soro (gel separador)",
          "exams": [
            { "code": "URE", "status": "released", "released_at": "2026-09-19T14:32:10.000Z", "released_by": "manual" },
            { "code": "CREA", "status": "pending" },
            { "code": "GLI", "status": "retest_requested", "retest_requested_at": "2026-11-04T14:30:00.000Z" },
            { "code": "FE", "status": "cancelled" }
          ]
        }
      ]
    },
    {
      "order_label": "120-00",
      "status": "cancelled",
      "samples": []
    }
  ]
}`,
      },
      {


        id: 'fn-test-webhook',
        method: 'POST',
        path: '/test-instrument-webhook',
        summary: 'Testar webhook do equipamento',
        description: 'Envia um payload de teste com os dados do equipamento para a URL configurada.',
        scope: 'company',
        auth: 'Bearer JWT',
        requestExample: `{
  "url": "http://localhost:8000/api/v1/events",
  "method": "POST",
  "equipment": {
    "name": "Cobas c311",
    "interface_id": "COBAS-01",
    "type": "bioquimica",
    "brand_model": "Roche / c311"
  }
}`,
        responseExample: `{ "ok": true, "status": 200, "duration_ms": 143 }`,
      },
      {
        id: 'rest-instrument-events',
        method: 'GET',
        path: '/instrument_events?select=*&order=created_at.desc',
        summary: 'Histórico de eventos dos equipamentos',
        scope: 'company',
        auth: 'Bearer JWT',
      },
    ],
  },
  {
    tag: 'parceiros',
    description: 'Integração externa OAuth2. Guia, erros, limites e exemplos compartilham a mesma fonte do PDF.',
    endpoints: partnerApiDocEndpoints(DEFAULT_PARTNER_DOCUMENTATION),
  },
  {
    tag: 'filas-e-paineis',
    description: 'Totem, painel de TV e senhas. RPCs públicas usadas pelos dispositivos (sem login de usuário).',
    endpoints: [
      {
        id: 'rpc-device-info',
        method: 'POST',
        path: '/rpc/device_public_info',
        summary: 'Dados públicos do dispositivo (totem/TV)',
        scope: 'company',
        auth: 'Público (apikey)',
        requestExample: `{ "_kind": "totem", "_slug": "recepcao-matriz" }`,
        responseExample: `{
  "id": "uuid", "name": "Totem Recepção", "requires_auth": false,
  "company_name": "Clínica X", "primary_color": "#00D4FF"
}`,
      },
      {
        id: 'rpc-device-verify',
        method: 'POST',
        path: '/rpc/device_verify_access',
        summary: 'Validar acesso do dispositivo',
        scope: 'company',
        auth: 'Público (apikey)',
        requestExample: `{ "_kind": "tv", "_slug": "tv-01", "_username": "tv", "_password": "••••" }`,
        responseExample: `true`,
      },
      {
        id: 'rpc-totem-lines',
        method: 'POST',
        path: '/rpc/totem_queue_lines',
        summary: 'Filas disponíveis no totem',
        scope: 'company',
        auth: 'Público (apikey)',
        requestExample: `{ "_slug": "recepcao-matriz" }`,
      },
      {
        id: 'rpc-totem-ticket',
        method: 'POST',
        path: '/rpc/totem_create_ticket',
        summary: 'Emitir senha no totem',
        scope: 'company',
        auth: 'Público (apikey)',
        requestExample: `{ "_slug": "recepcao-matriz", "_queue_line_id": "uuid", "_preferential": false }`,
        responseExample: `{ "display_code": "A012", "number": 12, "prefix": "A" }`,
      },
      {
        id: 'rpc-panel-tickets',
        method: 'POST',
        path: '/rpc/panel_tickets',
        summary: 'Senhas do dia para o painel de TV',
        scope: 'company',
        auth: 'Público (apikey)',
        requestExample: `{ "_slug": "tv-01" }`,
      },
    ],
  },
  {
    tag: 'faturamento',
    description: 'Guias TISS, convênios e tabelas de preço.',
    endpoints: [
      {
        id: 'rest-tiss',
        method: 'GET',
        path: '/tiss_guides?select=*',
        summary: 'Listar guias TISS',
        scope: 'company',
        auth: 'Bearer JWT',
      },
      {
        id: 'rest-convenios',
        method: 'GET',
        path: '/convenios?select=*',
        summary: 'Listar convênios',
        scope: 'company',
        auth: 'Bearer JWT',
      },
      {
        id: 'rest-plans',
        method: 'GET',
        path: '/pricing_plans?select=*',
        summary: 'Planos comerciais do SaaS',
        scope: 'system',
        auth: 'Bearer JWT (super admin para escrita)',
      },
    ],
  },
  {
    tag: 'sistema',
    description: 'Configurações globais, papéis e auditoria. Escopo de sistema.',
    endpoints: [
      {
        id: 'rest-system-settings',
        method: 'GET',
        path: '/system_settings?select=*',
        summary: 'Configurações globais (white-label, SMTP, manutenção)',
        scope: 'system',
        auth: 'Bearer JWT (super admin)',
      },
      {
        id: 'rest-user-roles',
        method: 'GET',
        path: '/user_roles?select=*',
        summary: 'Papéis atribuídos aos usuários',
        scope: 'system',
        auth: 'Bearer JWT',
      },
      {
        id: 'rest-branding',
        method: 'GET',
        path: '/company_branding?select=*',
        summary: 'Identidade visual da empresa',
        scope: 'company',
        auth: 'Bearer JWT',
      },
      {
        id: 'storage-upload',
        method: 'POST',
        path: '/storage/v1/object/company-assets/{path}',
        summary: 'Upload de arquivos (logos, anexos, mídia de TV)',
        scope: 'company',
        auth: 'Bearer JWT',
        params: [
          { name: 'path', in: 'path', type: 'string', required: true, description: 'Caminho no bucket, prefixado pelo company_id' },
        ],
      },
    ],
  },
]

/** Reconstrói somente o grupo de parceiros com a configuração atual do banco. */
export function buildApiGroups(config: PartnerApiDocumentationConfig): ApiGroup[] {
  const content = buildPartnerApiDocumentation(config)
  return API_GROUPS.map(group => group.tag === 'parceiros'
    ? { ...group, endpoints: partnerApiDocEndpoints(content) }
    : group)
}
