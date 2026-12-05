# Etapa 7 — Homologação da API de Parceiros

## Levantamento confirmado
- A empresa **teste** está com Parceiros ligado: **1 exame ativo** (`TESTE-API1 — EXAME FICTÍCIO TESTE API`), **2 parceiros, ambos arquivados**, e **2 pedidos fictícios recebidos**, nenhum vinculado a atendimento.
- WhatsApp, CRM e laboratório de apoio estão desligados nessa empresa.
- Não existe a configuração `is_sandbox` nas empresas.
- O guia PDF recebe o parceiro, o catálogo e as configurações de documentação. Hoje não distingue homologação de produção; há um ponto compartilhado para adaptar os dois ambientes.

## O que será entregue
1. Configuração de homologação alterável apenas pelo Super Admin, com auditoria; marcar somente **teste**.
2. Credenciais de parceiros com prefixos `axis_cid_test_` e `axis_sec_test_`, com recusa explícita quando o ambiente da credencial não corresponder ao da empresa. Preservar equipamentos e API Key legada.
3. Lista de **20 CPFs com dígitos verificadores válidos**, gerenciável pelo Super Admin; recusar os demais com **422 SANDBOX_CPF_NOT_ALLOWED** somente na homologação.
4. Cópia idempotente apenas de códigos e nomes de exames do catálogo de uma empresa escolhida, sem copiar pacientes, resultados, credenciais, vínculos com apoio ou alterar a origem.
5. PDF de homologação com faixa de identificação, CPFs permitidos, catálogo e explicação de que os pedidos não geram atendimento real; URL própria configurável com o mesmo padrão da produção. Acrescentar Homologação e o erro ao `/docs`.
6. Testes de isolamento por ambiente, validação de CPF, cópia repetida, permissões, guia e consistência dos erros; gerar um guia fictício para conferência.

## Efeitos externos e proteção
- O recebimento deixa o pedido na fila; a importação atual pode criar paciente e atendimento, consumir numeração e vincular o pedido.
- Não há chamada direta de WhatsApp ou e-mail no código da importação examinado.
- Criar atendimento pode acionar o fluxo de apoio por gatilho quando o módulo está ligado e o exame está destinado ao apoio; esse módulo está desligado em **teste**.
- Existem gatilhos de BI, auditoria, prazos e triagem nos atendimentos; o atendimento também pode entrar em relatórios da empresa.
- A homologação ficará sem criação de paciente/atendimento clínico: pedidos e validações permanecem isolados na fila de parceiros. Proteger essa regra no servidor, não apenas escondendo o botão.
- Conferir as rotinas automáticas antes da implantação e bloquear qualquer efeito externo identificado para sandbox, mesmo se alguém ligar um módulo posteriormente.
- **Limitação importante:** um CPF permitido não prova que nome, telefone ou outros campos sejam fictícios. A lista reduz o risco, mas não garante sozinha ausência de dados reais. Não prometer essa garantia; avaliar a rejeição de contatos e a normalização de identidade fictícia com o usuário antes de ampliar o escopo.

## Decisões pendentes
- De qual empresa de produção copiar os códigos e nomes? A quantidade será informada após a escolha e a cópia.
- Qual horário de Brasília está autorizado para implantar fora do maior movimento? Até essa definição, preparar e testar sem ativar ou publicar a Etapa 7.
- Não gerar sessões em nome de usuários, pedir senhas ou criar credenciais externas de teste sem autorização explícita específica.

## Detalhes técnicos
- Alterações aditivas, RLS e permissões explícitas; gravações administrativas por RPC com validação no servidor e auditoria.
- Preservar os mesmos limites de taxa e fila e a separação de assinatura dos parceiros já existente.
- Testes de banco isolados e testes de autenticação com dependências simuladas; nenhum teste escreve em produção.

## Reversão
- Desautorizar/arquivar parceiros sandbox para interromper acesso antes de desativar qualquer configuração.
- Restaurar versões anteriores das funções e da interface somente se necessário, sem apagar dados nem catálogo.
- Manter novas estruturas e auditoria; nunca transformar credenciais de teste em credenciais de produção.
- Não desmarcar a empresa como sandbox enquanto houver parceiros de teste autorizados; conferir ausência de efeitos externos antes da reabertura.