# Etapa 7 — preparação da homologação

## Estado da entrega
**Preparada e testada; não ativada nem publicada**, conforme resposta “Só preparar agora”, em 05/12/2026.
Nenhuma sessão de usuário, parceiro autorizado, credencial externa ou pedido foi criado nesta tarefa. Tokens dos testes existem somente em memória com chave fictícia, fora do serviço real.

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