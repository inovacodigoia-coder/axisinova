# Multi-farmácia — Etapa 2

## Resultado

21 funções cadastradas, todas inativas nas 11 empresas. Nenhum dos 45 perfis existentes recebeu permissões novas. As permissões e operações atuais da Farmácia permanecem preservadas.

## Controle de ativação

**Super Admin / Sub Gestão → Gestão de Clientes → abrir a empresa → Configurações → Integrações → Farmácia – Gestão Multi-Farmácia.**

A ativação é **por função e por empresa**, sem nova publicação. A área “Funções inativas / em implantação” apresenta os controles individuais. O controle também está disponível nos Perfis de Acesso quando a tela é acessada por um Super Admin.

Somente contas que já possuem acesso de Super Admin podem ativar. Não foi criado um novo cargo nem concedido acesso administrativo a usuários comuns.

Nas telas **Configurações gerais da empresa → Setores da Empresa → Perfis de Acesso → editar perfil → Permissões**, usuários comuns veem somente as funções ativas para a própria empresa. Ao ativar uma função, ela aparece desmarcada; é necessário concedê-la explicitamente ao perfil. Desativar a função a esconde e bloqueia seu uso mesmo que o código permaneça marcado no perfil.

## Lista completa — nomes exatos

| Nº | Função | Ação | Situação inicial |
|---|---|---|---|
| 1 | Ver farmácias de Unidade | Ver | Inativa |
| 2 | Criar farmácias de Unidade | Criar | Inativa |
| 3 | Editar farmácias de Unidade | Editar | Inativa |
| 4 | Inativar farmácias de Unidade | Editar | Inativa |
| 5 | Gerenciar vínculos de usuários a farmácias | Editar | Inativa |
| 6 | Ver estoque da própria farmácia | Ver | Inativa |
| 7 | Ajustar estoque com justificativa | Editar | Inativa |
| 8 | Ver estoque de outras farmácias (Central) | Ver | Inativa |
| 9 | Ver catálogo de materiais para solicitação (sem saldo da Central) | Ver | Inativa |
| 10 | Criar solicitações à Central (UBS) | Criar | Inativa |
| 11 | Ver solicitações à Central | Ver | Inativa |
| 12 | Aprovar/atender solicitações das UBS (Central) | Aprovar | Inativa |
| 13 | Recusar solicitações das UBS (Central) | Aprovar | Inativa |
| 14 | Criar envio direto da Central para UBS | Criar | Inativa |
| 15 | Ver saídas e movimentações de estoque | Ver | Inativa |
| 16 | Registrar saídas e movimentações de estoque | Criar | Inativa |
| 17 | Ver alertas de estoque baixo | Ver | Inativa |
| 18 | Configurar nível mínimo por item | Editar | Inativa |
| 19 | Ver BI da Farmácia | Ver | Inativa |
| 20 | Exportar BI da Farmácia | Exportar | Inativa |
| 21 | Usar troca de farmácia ativa | Editar | Inativa |

## Segurança e preservação

- A verificação de função ativa e permissão explícita ocorre no banco, sem exceção automática para administradores da empresa.
- Usuários comuns não podem consultar outra empresa nem ativar funções por chamadas diretas.
- O navegador não pode alterar diretamente as ativações; cada mudança feita pelo Super Admin é registrada na auditoria existente.
- Nenhuma função foi ativada no banco real durante esta entrega.
- Os testes de ativação/desativação ocorreram somente em uma base descartável e isolada, sem pacientes, estoque ou usuários de produção.
- O catálogo de permissões permanece separado das permissões legadas; marcar todos os módulos antigos não concede nem apaga as novas permissões.

## Testes

**101 testes passaram:**

- 42 testes das novas funções: estado inicial, bloqueio direto, ativação/desativação, isolamento por empresa, auditoria e ausência de concessão automática.
- 41 testes de regressão da estrutura multi-farmácia e dispensação.
- 9 testes de regressão de medicamentos e custo.
- 9 testes de seleção da farmácia e independência/visibilidade das permissões.

A compilação da prévia foi conferida sem erros.

## Limites desta etapa

Esta entrega cadastra permissões e seu controle de ativação. Não cria os fluxos futuros de solicitação, envio direto, ajuste manual, saídas, alertas ou BI. Ativar uma permissão não cria essas telas: elas serão implementadas nas Etapas 3 e 4 e deverão validar também o vínculo e a farmácia autorizada.

**Pendente:** conferir o fluxo completo na aplicação com login e uma conta temporária; depende da autorização solicitada. Nenhuma sessão em nome de usuário foi criada.
