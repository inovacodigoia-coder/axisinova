# Etapa 6A — levantamento antes de alterar

**A implementação foi pausada, conforme o item 0 do anexo: há diferenças entre a especificação e o funcionamento atual. Nenhum código da API, configuração, sessão ou dado operacional foi alterado.**

## 0(a) O token atual

O token já contém `iss = axisinova`, `sub = client_id`, `company_id`, `scope`, `iat` e `exp`. É um JWT HS256, válido por 1 hora, sem refresh token.

Em cada chamada Bearer, a função compartilhada verifica assinatura, emissor e expiração; consulta a credencial ativa/não revogada; compara a empresa do token com a empresa da credencial no banco. Para parceiros, também confere parceiro ativo, não arquivado, autorizado e módulo liberado na empresa.

**Diferença:** o token já carrega a empresa e a comparação já existe. Tokens sem empresa são recusados atualmente. A transição necessária para a nova assinatura deve considerar os tokens atuais, que têm empresa mas usam a assinatura global, não apenas tokens sem empresa.

## 0(b) Assinatura

Há uma única chave de assinatura para todas as empresas, obtida de um segredo do servidor. Não há derivação por empresa hoje; o isolamento atual depende da comparação da empresa contra a credencial e dos filtros das consultas.

A mesma autenticação compartilhada atende catálogo, pedidos para equipamentos, resultados instrumentais, gráficos e impressão de apoio. `oauth-token` emite tokens tanto para parceiros quanto para equipamentos.

**Conflito de escopo:** trocar a assinatura global nesse caminho sem separar os usos afetaria também os servidores de equipamentos, que o anexo coloca fora do escopo. A recomendação é aplicar a nova assinatura somente às credenciais de parceiros, mantendo a autenticação dos equipamentos intacta e uma transição de 2 horas para tokens de parceiros com a assinatura atual.

## 0(c) Acessos com service_role sem filtro explícito de empresa

Levantamento no código das quatro funções e auxiliares chamados por elas:

| Local | Acesso sem filtro explícito de empresa | Situação atual |
|---|---|---|
| `oauth-token` / `carregarCliente` | Consulta de credencial por `client_id` | É a descoberta inicial da empresa; ainda não há token nessa chamada. |
| `oauth-token` | Atualização de `last_used_at` por ID da credencial | A empresa já é conhecida, mas falta filtro explícito. |
| Autenticação compartilhada Bearer | Consulta por `client_id` e atualização de `last_used_at` por ID | Compara empresa do token com banco; a consulta e a atualização não incluem filtro explícito. |
| `partner-orders` POST duplicado | Consulta de atendimento vinculado por ID | Falta filtro explícito de empresa; a consulta inicial do pedido do parceiro já é filtrada. |
| `partner-orders` POST | Atualização de `last_sync_at` por ID do parceiro | Falta filtro explícito de empresa. |
| `list-exams-for-integration` | Consultas do catálogo, bancadas, laudos e vínculo laudo/bancada | Todas incluem filtro de empresa. Os pontos sem filtro são os da autenticação compartilhada. |
| `create-oauth-client` | Consulta do perfil por ID do usuário autenticado | Descobre a empresa a partir do login validado, não de token de parceiro. |
| `create-oauth-client` | Consultas de setores e perfis de acesso por listas de IDs | Falta filtro explícito de empresa; os vínculos do usuário já são filtrados. |
| `parceiro_credencial_regenerar` chamado por `create-oauth-client` | Busca inicial do parceiro e atualização final por ID | A função confere a empresa após a busca; atualização de credenciais antigas e inserção de nova credencial já usam a empresa. |

As consultas de parceiro e liberação da empresa usam `company_id` ou a chave `companies.id`. As inserções de pedidos e credenciais gravam a empresa derivada da credencial/login. Consultas de paciente, catálogo e status de pedido estão filtradas por empresa.

As chamadas de limites e registros são funções próprias: algumas recebem empresa, outras usam chave de parceiro, client_id ou IP; não são consultas clínicas sem filtro. Limites e configurações globais devem continuar globais.

O caminho da API Key legada também possui descoberta por hash e atualização por ID sem empresa explícita, mas está fora do escopo solicitado e não será alterado.

**Diferença:** exigir empresa “derivada do token” em todas as quatro funções não é literalmente possível: `oauth-token` ainda não possui token de acesso e `create-oauth-client` recebe o login de um usuário. Nesses dois casos, a origem segura é a credencial validada e o perfil do usuário autenticado, respectivamente.

## 0(d) Configurações e tela

As liberações da API por empresa ficam em `companies`: habilitação, limite de parceiros, data/responsável da liberação e observação. O padrão visual fica em **Super Admin → Gestão de Clientes → detalhe da empresa**, na área de módulos/API de parceiros.

As configurações globais da Etapa 5 ficam em `system_settings`, administradas em **Super Admin → Configurações do Sistema → API de Parceiros**. A lista e o modo de IP da Etapa 6A ainda não existem.

Já há uma tabela `ip_allowlist` usada pela tela de auditoria de login. Ela não deve ser reaproveitada para aplicar restrição da API, pois login está expressamente fora desta etapa.

## Pontos ainda não implementados ou medidos

- Restrição por IP: não criada, nenhuma empresa bloqueada.
- Consultas adicionais e atraso de aplicação: ainda não medidos; serão verificados na implementação. O objetivo continua sendo no máximo uma consulta adicional por chamada de parceiro, nenhuma para equipamentos e sem cache para permitir reversão imediata.
- Testes, guia 5.1, correções de divergências PDF /docs e plano de reversão operacional: ainda não executados nesta etapa.
- Publicação fora do pico: não agendada nem realizada. O horário deverá ser definido antes da publicação.
- Nenhuma sessão ou credencial temporária foi criada. Não houve uso de conta de produção.

## Decisão necessária

Confirmar se a nova assinatura deve ser limitada aos parceiros, preservando equipamentos, e se a janela de 2 horas deve aceitar os tokens atuais com assinatura global e empresa informada. A descoberta inicial da empresa continuará pela credencial validada em `oauth-token` e pelo login validado em `create-oauth-client`.
