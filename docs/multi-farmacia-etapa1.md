# Multi-farmácia — Etapa 1

## Entregue
- Setores: tipo Farmácia, Unidade, endereço/observação; Central automática por empresa, renomeável, não excluível/inativável; Unidade com saldo não pode ser inativada.
- Usuários: seleção múltipla de farmácias ativas da empresa, com gravação protegida; administrativos existentes com acesso total recebem acesso implícito à Central.
- Farmácia: seletor único compartilhado entre as páginas; uma farmácia entra diretamente, nenhum vínculo bloqueia. A Central pode consultar unidades, mantendo as permissões atuais.
- Estoque e movimentos usam a base existente do Almoxarifado com identificação de farmácia; não existe uma segunda base de saldos. Medicamentos continuam sendo o catálogo clínico compartilhado da empresa, não o saldo físico.
- Dispensação: baixa transacional no estoque da farmácia selecionada, verificação de saldo, trava contra repetição, movimento com farmácia e preservação da contabilização de custos existente. Não se altera a administração/aprazamento.
- Recebimentos do Almoxarifado sempre apontam para Central; unidades começam sem saldo e não foram implementadas transferências.
- Histórico clínico no painel do leito conserva leitura limitada do status da entrega, sem liberar saldos/filas de farmácias não vinculadas.
- Atribuição de Setores no banco exige a administração existente de usuários/setores, impedindo que um usuário comum se atribua um perfil administrativo para contornar os vínculos da Farmácia.
- A entrada da Farmácia usa a fila real; Relatórios mostra os movimentos reais em vez dos antigos indicadores fictícios. Não foram implementados BI, SNGPC, lotes ou vencimentos.

## Conferência em 06/12/2026
- 11 empresas, 11 Centrais, nenhuma empresa sem Central.
- LabSaúde: 4 saldos, total de 105 unidades, preservados.
- Nenhum saldo, movimento legado de Farmácia ou dispensação sem identificação da Central.
- 79 testes passaram: 41 regras SQL multi-farmácia, 4 seleção/bloqueio da interface, 9 cadastro/dispensação preexistente, 9 Almoxarifado e 16 BI preexistente.
- Testes de regras/RLS executados em PostgreSQL isolado em memória. Nenhum paciente, estoque ou dispensação operacional foi criado para testar.

## Pendências de validação
- Teste completo com login: aguarda autorização para criar conta temporária, sem sessão em nome de usuário existente.
- Destino das novas prescrições: por enquanto Central, preservando o fluxo atual; pergunta aberta sobre escolha de destino pelo prescritor. Não há encaminhamento/transferência de prescrição entre unidades nesta etapa.
- Publicação da interface não solicitada. As mudanças de dados já foram aplicadas ao banco compartilhado.

## Arquitetura
- `farmacia_usuarios` é independente dos vínculos de Setores, que continuam a determinar os perfis/permissões existentes; a associação de farmácia não concede nenhuma permissão nova.
- `farmacia_contexto` e `farmacia_acesso` validam empresa/vínculo no servidor; nenhuma seleção operacional usa armazenamento local.
- A Central mantém a chave legada `local='farmacia'`; Unidades usam `local='farmacia:<id>'` e `farmacia_id` para isolamento. As chamadas antigas de recebimento continuam válidas.
- Migrações 0235–0238 são aditivas. Atribuição histórica alterou somente os novos campos de farmácia, sem recomputar custos, quantidades ou entregas já feitas.
