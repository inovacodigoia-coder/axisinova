# Etapa 7 — homologação por empresa

## Estado da entrega
**Homologação independente implantada em 05/12/2026.** Cada empresa tem ativação própria, sem transformar a produção em teste. A ativação existente da empresa dedicada `teste` foi preservada; nenhuma empresa real foi ativada automaticamente.

## Configurar e usar
1. Super Admin → Gestão de Clientes → empresa → Configurações → Integrações → **Homologação desta empresa**: ativar. URL opcional é própria da empresa, sem mudar a URL de produção.
2. Na conta da empresa, Parceiros → **Homologação**: cadastrar os CPFs fictícios padrão e atualizar códigos/nomes do catálogo da própria empresa. Não copia pacientes, resultados ou parâmetros clínicos.
3. Selecionar parceiro ativo e ligar **Autorizado somente na homologação**. Isso não autoriza produção.
4. Gerar credencial de homologação; copiar o segredo uma única vez. A regeneração revoga somente a credencial de teste anterior.
5. Gerar guia personalizado de homologação, com nome da empresa, credencial de teste, códigos/nomes e CPFs permitidos; sem identificador interno.
6. Executar teste completo: OAuth 200, catálogo 200, POST fictício 202, leitura GET 200, reenvio 409 e CPF fora da lista 422. Resultado seguro é salvo no histórico de 30 dias da tela; não há aprovação automática para produção.
7. Parceiro externo também deve testar a própria conexão/IP conforme o guia. O botão faz chamadas pelo servidor da API, não certifica a rede externa do parceiro.

## Isolamento atual
- `partner_sandbox_enabled` ativa homologação por empresa; `integration_oauth_clients.is_sandbox` decide o ambiente da credencial revalidada a cada chamada.
- Catálogo: `partner_sandbox_catalogo`; fila: `partner_sandbox_orders`; verificações: `partner_sandbox_runs`. Nenhuma delas cria atendimento ou dispara módulos clínicos.
- POST exige nome começando com "Paciente Fictício" (422 SANDBOX_NAME_NOT_ALLOWED), guarda apenas CPF permitido, identificação fictícia gerada pelo servidor e exames; contatos, RG, endereço, médico, convênio e informações clínicas recebidos são descartados antes da validação. O 202 informa campos_ignorados sem ecoar valores.
- Autorização de homologação é independente (`sandbox_authorized`), com controle administrativo no servidor e auditoria.
- Equipamentos mantêm autenticação original. Credenciais de teste não acessam pedidos clínicos, resultados ou gráficos de equipamentos.
- A guarda antiga `companies.is_sandbox` permanece apenas na empresa dedicada `teste`; não deve ser usada para ativar homologação em empresas reais.
- Não há repetição automática após perda de resposta; consultar protocolo antes de repetir.

## Conferência em 05/12/2026
Sessão de `testericardo@teste.com` explicitamente autorizada; perfil TI – Administração e setor selecionados. Parceiro fictício descartável exclusivo: testes 200/200/202/200/409/422 confirmados e relidos na tela. PDF de oito páginas baixado pela interface, com ID da empresa, CPF permitido e código TESTE-API1. Desktop e celular conferidos. Fixtures e sessão temporária removidos ao concluir; credenciais existentes e dados clínicos não alterados.

## Histórico da preparação inicial
As seções abaixo registram a primeira preparação, anterior à implantação e à decisão de homologação paralela por empresa; não são o roteiro atual.

## Levantamento
Empresa **teste**: Parceiros ligado, 1 exame ativo (`TESTE-API1 — EXAME FICTÍCIO TESTE API`), 2 parceiros arquivados e 2 pedidos fictícios `received`, nenhum com atendimento. WhatsApp, CRM e apoio desligados.
Origem escolhida pelo usuário: **LabSaúde**. Consulta de 05/12 confirmou **138 exames ativos de laboratório, com 138 códigos distintos**.
**Copiados no banco real: 0** — a cópia foi mantida pendente da implantação autorizada. Teste isolado copiou 2 exames e a segunda chamada copiou 0.

## Preparado
- SQL aditivo para `companies.is_sandbox`, lista de CPFs, auditoria, validação administrativa, contexto exclusivo do serviço e cópia idempotente apenas de códigos/nomes.
- Geração determinística de 20 CPFs com dígitos verificadores válidos, sem cadastro no banco real.
- Prefixos de credenciais de parceiros por ambiente e validação explícita em OAuth e revalidação de acesso Bearer. Equipamentos e API Key legada permanecem fora dessa regra.
- POST recusa CPF não permitido com `422 SANDBOX_CPF_NOT_ALLOWED`; falha na consulta do ambiente recusa o pedido, em vez de ignorar a proteção.
- Proteção no banco contra criação de pacientes e atendimentos em empresa sandbox, antes de disparar efeitos indiretos.
- Painel exclusivo do Super Admin preparado, ainda não montado na Gestão de Clientes: estado de homologação, CPFs ativos/inativos, URL própria e cópia de catálogo com confirmação.
- Gerador de guia por ambiente preparado, ainda não ligado ao botão existente; recebe o ambiente do servidor e não o presume pelo prefixo da credencial.
- PDF de prévia gerado com faixa de homologação, 20 CPFs e dois exames fictícios; não usa catálogo copiado nem credencial válida. Produção não recebe faixa ou lista de CPFs.
- `/docs` identifica a Etapa 7 como preparação e inclui o erro novo.

## Efeitos externos
O POST apenas escreve na fila de parceiros e atualiza o último recebimento. Hoje a importação pela equipe pode criar paciente/atendimento e consumir numeração; não há chamada direta de WhatsApp ou e-mail nesse fluxo examinado.
O atendimento pode acionar apoio, BI, triagem, auditoria e prazos por gatilhos, além de aparecer em relatórios clínicos. O apoio só cria fila quando o módulo está ligado e o exame é destinado ao apoio; esse módulo está desligado em teste.
A proteção preparada bloqueia a criação clínica na origem, evitando esses efeitos do novo pedido sandbox mesmo se módulos forem ligados posteriormente. Pedidos sandbox permanecem na fila da própria empresa, sujeita aos mesmos limites; não há atendimento real para importar.
Não se afirma que todas as rotinas externas do sistema foram exercitadas: nenhuma chamada externa foi feita e a conferência final ocorrerá após implantação autorizada. Dados antigos da empresa teste não foram alterados.

## Limite da proteção de dados
Lista de CPFs não prova que nome, telefone, endereço ou observações sejam fictícios. CPFs gerados com dígitos válidos também não têm garantia de não atribuição a uma pessoa real. O guia explicita somente dados fictícios; o bloqueio por CPF reduz risco, mas não pode ser apresentado como garantia absoluta de ausência de dados reais. Rejeitar contatos ou normalizar identidade exige definição adicional antes de ampliar o escopo.

## Testes e verificações
- 12 testes SQL em base PGlite descartável: permissões, auditoria, CPF, catálogo idempotente, proteção clínica, URL e reversão.
- 8 testes puros: 20 CPFs, prefixos e isolamento por ambiente.
- 7 testes OAuth com dependências fictícias: teste/produção recusados no ambiente errado, secret incompatível, revalidação e equipamento preservado.
- 2 testes do guia: URL e CPF de exemplos, lista e códigos no PDF, produção independente.
- 3 testes do painel: perfis sem acesso não consultam; CPF salvo na empresa selecionada e estado relido.
- 10 testes da documentação compartilhada, inclusive consistência de erros com SANDBOX_CPF_NOT_ALLOWED.
- 11 testes de regressão da Etapa 6A: assinatura, IP, OAuth e equipamentos.
**Total: 53 testes passaram.** Prévia de PDF de 8 páginas extraída e capa/lista conferidas visualmente. Compilação da prévia sem erros.
Teste real ponta a ponta não realizado: implantação não autorizada e nenhuma sessão criada. Os testes não substituem a conferência real após implantação.

## Implantação pendente — ordem obrigatória
1. Obter nova autorização e horário fora do maior movimento; não existe agendamento automático.
2. Aplicar `docs/etapa7-sandbox-preparacao.sql` integralmente pela ferramenta de migração e verificar schema, grants e guards no banco.
3. Conferir pré-condições (empresa teste sem parceiros ativos autorizados); marcar somente teste via RPC administrativa auditada, sem gerar sessão sem autorização.
4. Cadastrar os 20 CPFs e copiar LabSaúde via RPC; reler e informar a quantidade efetiva, sem mudar a origem. Não reativar parceiros antigos automaticamente.
5. Publicar funções consumidoras de `parceiroAcesso` e emissor somente com schema presente; conservar equipamentos. A mudança do ambiente exige regenerar credenciais dos parceiros que venham a ser usados.
6. Ligar `CompanySandboxPanel` na Gestão de Clientes e `generatePartnerGuideForEnvironment` no botão de guia. O painel recebe origem selecionada pelo Super Admin, não fixa empresa em código.
7. Substituir a indicação “em preparação” no `/docs` depois da conferência; publicar o site.
8. Gerar guia com catálogo efetivamente copiado e verificar chamada externa com parceiro fictício autorizado especificamente, sem contas de produção; registrar resultado e encerrar credenciais ao fim.

## Reversão
1. Desautorizar/arquivar parceiros sandbox para interromper acesso.
2. Manter empresa sandbox e proteção clínica; não promover credenciais de teste a produção.
3. Restaurar funções/interface anteriores apenas quando compatíveis com o estado das credenciais; revalidar emissores/verificadores juntos.
4. Não apagar novas estruturas, CPFs, auditoria, pedidos ou catálogo; nenhuma empresa de origem deve ser alterada.
5. Desmarcar sandbox só via RPC, com parceiros desautorizados e revisão dos efeitos; não executar reversão automaticamente.