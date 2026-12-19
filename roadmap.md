# Tarefas

## Chat Interno — avisos no computador

- [x] Receber mensagens em qualquer tela, com som e aviso nativo, respeitando acesso e silêncio.
- [x] Ativar permissão pelo chat e abrir a conversa ao clicar no aviso.
- [x] Testar filtros, descarte ao sair da sessão, navegação e evento repetido: 15 testes; botão, áudio e recusa de permissão conferidos no navegador isolado, sem acesso a mensagens reais.
- [ ] Validar balão físico no Windows: depende do computador do usuário.

## Portfólio comercial

- [x] Montar /portfolio e /apresentacao com etapas e recursos verificados, sem preços.
- [x] Capturar 11 telas reais com dados fictícios em navegador isolado (conta temporária recusada; nenhuma consulta real ou ação clínica).
- [x] Adicionar visualização ampliada, navegação por módulos e exportação PDF.
- [x] Conferir em computador e celular: abertura pública, ampliação, navegação, filtro com recarga, link, alias e PDF de 11 páginas (676 KB).

## Multi-farmácia — ajustes da Etapa 3

- [x] "Ver solicitações à Central" com escopo pelo tipo da farmácia ativa, garantido no banco.
- [x] Dispensação gera movimentação "Dispensação" com saldo antes/depois e referência; históricas sem item ligado ao estoque não geram linha (nada inventado).
- [x] Destino: internação na Central; atendimento na farmácia que atende o setor do médico (sem farmácia ativa, Central).
- [x] Teste no navegador com login na empresa "teste" (07/12): seletor Norte+Sul, só Norte sem seletor, solicitação 20 → aprovada parcial 15, envio direto 10 à Sul, estoque baixo, dispensação 15 → 13 nas Movimentações e bloqueios 403 fora do vínculo. Corrigido: a saída da Central era gravada na Unidade. Tudo desligado e dados fictícios apagados.
- [x] Retirada por receita no balcão (Etapa 3B): funções inativas, paciente do cadastro existente, receita/prescritor, checklist, terceiro, uso contínuo, controlado bloqueado, REMUME avisar/bloquear, baixa atômica com "Dispensação" origem Balcão, comprovante e configurações; 8 testes novos.
- [ ] Conferir a tela de Retirada por receita no navegador com login: aguarda autorização.

## Multi-farmácia — Etapa 2

- [x] Cadastrar 21 permissões granulares: inativas nas 11 empresas, zero permissões novas nos 45 perfis; hash dos perfis preservado.
- [x] Controle por empresa em Gestão de Clientes → Configurações → Integrações, exclusivo do Super Admin; matriz comum mostra apenas funções ativas e desmarcadas por padrão.
- [x] Bloqueio no banco, auditoria e isolamento; 101 testes passaram (42 novos SQL, 50 regressão SQL e 9 de seleção/permissões); lista exata em docs/multi-farmacia-etapa2.md.
- [x] Conferir com a conta de teste (testericardo@teste.com, empresa "teste"): entra no sistema, abre Perfis → Editar → Permissões e não vê a seção Multi-Farmácia; as permissões legadas de Farmácia continuam na matriz.
- [x] Barreira no banco conferida com a mesma conta: listar funções responde vazio e "gerenciar: false"; tentar ativar devolve 403 "Somente Super Admin"; a checagem de permissão devolve falso. 21 funções cadastradas, zero ativações, zero perfis com permissão nova.
- [x] Ativar e desativar funções pela tela do Super Admin (empresa "teste"): ativação e desativação persistem após recarregar; tudo voltou a inativo e a sessão foi encerrada.
- [x] Matriz do perfil: com 2 funções ligadas a seção aparece e marcar/salvar persiste; desligadas, a seção some. Estado restaurado (zero ativas, zero perfis com permissão nova).

## Multi-farmácia — Etapa 1

- [x] Criar Central por empresa, tipos de setor e vínculos múltiplos: 11 Centrais; LabSaúde conserva 4 saldos e 105 unidades; históricos atribuídos sem recalcular.
- [x] Isolar saldos e dispensações no banco; recebimentos do Almoxarifado sempre na Central; baixa atômica pela farmácia ativa, sem repetição nem saldo negativo.
- [x] Atualizar Setores, Usuários e rotas da Farmácia com seleção compartilhada e bloqueio por vínculo; catálogo clínico permanece compartilhado, saldo físico é segregado.
- [x] Testar regras e isolamento: 79 testes passaram (41 regras SQL + 4 seleção/bloqueio + 34 regressão), sem dados operacionais de teste. Conferência em docs/multi-farmacia-etapa1.md.
- [x] Conferir fluxo completo com login: feito no roteiro da Etapa 3 (07/12).
- [ ] Validar destino das novas prescrições: usar Central provisoriamente; escolha pelo prescritor depende da resposta.

## SIGTAP — demais empresas

- [x] Comparar os 743 exames de 10 outras empresas com os códigos confirmados da LabSaúde, por nome/tipo e sinônimos específicos, sem usar apenas a sigla.
- [x] Copiar somente o SIGTAP dos exames correspondentes: 560 atualizados, 61 já iguais preservados; demais campos e catálogo LabSaúde intactos.
- [x] Reler todos os 743 códigos; conferência independente confirmou os mesmos 621 pares exame/código; totais e pendências em docs/sigtap-demais-empresas-2026-12-06.md e .json.
- [ ] Completar 122 exames sem correspondência segura: depende de validação técnica dos casos pendentes da origem e das diferenças de composição/método; não copiar por sigla.

## SIGTAP — catálogo LabSaúde

- [x] Conferir os 144 exames na fonte pública indicada, preservando nomes e códigos internos (UniSUS, competência 11/2026).
- [x] Atualizar somente códigos SUS com correspondência confirmada: 68 atualizados e 51 códigos corretos preservados.
- [x] Reler os 144 códigos salvos; demais campos e 743 exames de outras empresas intactos; conferência em docs/labsaude-sigtap-2026-12-06.md e .json.
- [ ] Completar 25 casos ambíguos/sem correspondência única: depende de validação técnica de método, composição ou modalidade; lista e motivos registrados na conferência.

## Editar Exame — laudos

- [x] Corrigir personalização para carregar e editar título, método, material, nomes dos campos, seções e cabeçalho existentes.
- [x] Permitir selecionar informações na prévia e ajustar aparência sem alterar dados clínicos; 20 testes passaram e fluxo visual com dados fictícios conferido em computador/celular, incluindo cancelamento e visualização.

- [x] Separar seleção do laudo e abertura da personalização com prévia real.
- [x] Editar textos, fonte, cabeçalho e rodapé sem mudar modelos compartilhados.
- [x] Conferir seleção, configuração e visualização com 11 testes; ferramentas de texto conferidas no navegador em computador/celular; manter Salvar Exame.
- [ ] Conferir fluxo completo com login: autorização recebida, mas criação da conta temporária recusada por regra obrigatória no cadastro; nenhuma sessão criada.

## API de Parceiros — Etapa 7.1

- [x] Ajustar guias: nome da empresa, erros públicos e limites de uso sem parâmetros internos.
- [x] Recusar nomes fora de Paciente Fictício e descartar contatos/dados clínicos na homologação; 54 testes passaram.
- [x] Conferir isolamento, catálogo LabSaúde, situação aplicada e informações da Etapa 6A em docs/api-parceiros-etapa71.md.
- [x] Registrar reversão e atualizar API; publicação do site solicitada às 21:16 UTC (18:16 BRT), com autorização às 21:11 UTC.
- [ ] Confirmar término da publicação do site: plataforma enfileirou a publicação, sem confirmação final nesta execução.

## Homologação no menu Parceiros — ajustes solicitados

- [x] Exibir aba Homologação com estado da empresa, CPFs, guia e acompanhamento.
- [x] Confirmado: cada empresa terá homologação própria, separada da produção, sem parar atendimentos reais.
- [x] Implementar ativação independente, credenciais separadas e fila exclusiva de testes por empresa.
- [x] Preparar execução de testes e resultados no menu Parceiros conforme o isolamento confirmado.
- [x] Conferir tela e teste fictício com sessão temporária de testericardo@teste.com, explicitamente autorizada; encerrar sessão e limpar credenciais/fixtures ao finalizar.

## API de Parceiros — Etapa 7

- [x] Levantar empresa teste, catálogo, parceiros arquivados, pedidos e geração do guia.
- [x] Origem do catálogo autorizada: LabSaúde, copiar somente códigos e nomes.
- [x] Escopo confirmado: somente preparar e testar agora, sem ativar ou publicar.
- [x] Implantar estrutura e painel; homologação ativa na empresa teste. Novo modelo por empresa implantado em 05/12/2026.
- [ ] Publicação da tela no site ao vivo: solicitada em 05/12/2026 às 21:16 UTC; confirmação final depende da plataforma.
- [x] Preparar isolamento sandbox, credenciais, CPFs permitidos, cópia idempotente, painel e guia, sem aplicar schema nem ligar controles.
- [x] Preparar guarda de criação clínica no servidor e levantar efeitos indiretos de apoio, BI, triagem e relatórios.
- [x] 53 testes passaram; prévia fictícia do PDF gerada e conferida; reversão em docs/api-parceiros-etapa7.md.
- [x] Painel e guia ligados; fluxo real de homologação e PDF conferidos com parceiro descartável autorizado, removido ao concluir.
- [ ] Cópia opcional dos códigos de LabSaúde para a empresa dedicada teste: disponível ao Super Admin; não executada nesta alteração.
- [ ] Conferência pela rede/IP de um parceiro externo: depende do parceiro; botão interno não certifica sua rede.

## API de Parceiros — Etapa 6A

- [x] Criar lista de IPs e modos por empresa, auditoria e tela exclusiva do Super Admin.
- [x] Aplicar IP e assinatura derivada somente a parceiros, preservando equipamentos e API Key.
- [x] Corrigir guia 5.1 e /docs: erros, obrigatoriedades e intervalos configurados.
- [x] 111 testes passaram: isolamento, validações, transição, cadastro na tela e reversão, sem sessões de usuários.
- [x] API publicada em 05/12 às 13:52 BRT e publicação do site solicitada; zero empresas bloqueadas e zero IPs cadastrados.
- [ ] Conferência com login real e parceiro externo: exige nova autorização explícita para sessão/credencial de teste; nenhuma foi criada.

## Material do Catálogo de Exames

- [x] Confirmar Beta-HCG Qualitativo de Touros salvo como Soro no exame e L001, sem alterar dados históricos.
- [x] Atualizar catálogo ao voltar à lista e reler o exame após salvar; manter padrão entre materiais selecionados.
- [x] Nove testes passaram: seleção, salvamento com releitura e atualização da lista; compilação OK. Conferência com login real não realizada nesta tarefa.

## API de Parceiros — Etapa 5

- [x] Levantar contagens: 17 pedidos, nenhum sem protocolo/nascimento e nenhum exame repetido; Belarmina envia os dois campos
- [x] Exigir protocolo e nascimento conforme as chaves; detalhar reenvios e recusar exames repetidos
- [x] Centralizar URL base, códigos, limites e exemplos do guia PDF e da documentação
- [x] Criar configuração de URL base e obrigatoriedades editável somente pelo Super Admin
- [x] Cobrir regras e consistência documental com testes automatizados (57 unitários + 28 SQL)
- [x] Chamada externa testada com parceiro fictício (422/202/409/200), autorização retirada e parceiro arquivado
- [x] Registrar plano de reversão e resposta sobre domínio das funções

## Portais Externos — busca de pacientes

- [x] Diagnosticar pacientes ausentes e corrigir busca por nome sem acentos, independentemente da data
- [x] Filtrar o período no servidor, com datas inicial/final e máximo de 30 dias
- [x] Testar filtros, histórico e preservação dos acessos autorizados (35 testes; calendários e limite conferidos no portal real)
- [x] Com autorização posterior, corrigir somente o vínculo do acesso HOSPITAL da Ielmo para a origem atual, sem alterar atendimentos, pacientes, senha ou laudos.
- [x] Revisar todas as empresas: nenhum outro acesso local/parceiro com origem ausente ou inválida encontrado.
- [ ] Conferir busca final no portal HOSPITAL com senha válida: credencial anterior recusada; vínculo e correspondência do pedido 27-07 verificados no banco.

## Hemograma de 3 partes

- [x] Bastonetes (%) = 0 nos novos resultados e nos hemogramas ainda não liberados, só na Ielmo; valor manual 1 preservado
- [x] Tipo do aparelho decide as regras: 3 partes estima sem limites e com bastonetes 0; 5 partes não estima; somente Ielmo liberada

## Homologação de Parceiros — pré-validação V5.3

- [x] A1/A3/A4: nascimento ISO, presença antes de formato/prefixo e Content-Type JSON; chaves de produção preservadas.
- [x] A2: respostas 429 uniformizadas, incluindo catálogo e OAuth; roteamento preserva Retry-After.
- [x] A6: simulação exclusiva do Super Admin, pedidos/exames fictícios, horário, auditoria e bloqueio de regressões.
- [x] Teste com login autorizado em “teste” (08/12): a conta testericardo@teste.com entra, abre a Homologação (situação ativa, catálogo e CPFs fictícios) e, sem o papel Super Admin, a coluna de simulação não aparece e o banco devolve 403 "Somente Super Admin pode simular andamento". Com a conta elevada temporariamente a Super Admin, o botão aparece, o aviso confirma "Aguardando autorização → Pronto", o pedido fictício SEC-20261206-165341-17 foi a ready com os 2 exames em PRONTO e a auditoria gravada; o papel voltou a company_admin logo depois.
- [x] Guia 5.4 e /docs atualizados; 176 testes relacionados passaram; API implantada e no-store conferido no domínio externo.
- [x] A5: template seguro do proxy preparado e aprovado por nginx -t.
- [ ] A5: aplicação no Coolify e validação do IP real pela cadeia de proxies dependem de acesso à infraestrutura; encaminhamento de equipamentos e cabeçalhos internos ainda observados no domínio.

## Triagem Lab — T05/T06

- [x] T05 Painel ao vivo, só labsaude
- [x] T06 Relatórios (aba na Triagem + Dashboard Laboratorial), só labsaude
- [ ] Painel bloco Retidos e relatórios 11–12: aguardam T07A
- [ ] Conferência visual com login real na labsaude
