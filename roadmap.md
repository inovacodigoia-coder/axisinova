# Triagem Lab — T04
- [x] Rejeição: reutiliza recollection do pedido e recoleta do Apoio; fila na origem, selo, motivo, aviso por permissão e pendência Paciente avisado; desfazer com justificativa antes da coleta; indicador.
- [x] Ressalva: nota individual por resultado, selo na Análise, retirada auditada antes da liberação.
- [x] Alíquota: filhos com códigos próprios, exames transferidos, rastreabilidade e etiqueta secundária no serviço existente; coleta e XML/remessas do Apoio preservados.
- [x] Habilitado somente labsaude; testes em banco isolado e prévia da etiqueta com dados fictícios, sem acessar a empresa nem imprimir fisicamente.
- [ ] Conferência visual do fluxo logado e impressão física: não autorizadas neste pedido; nenhum acesso à labsaude realizado.

# Triagem Lab — T02 Malote na unidade
- [x] Passo 0 respondido e confirmado (dois códigos aceitos; unidade = origem do atendimento).
- [x] Banco: malotes e tubos, número sequencial, um malote ativo por tubo, ações com permissão e auditoria; liga/desliga por empresa (só labsaude ligada).
- [x] Aba Malotes: filtros, card de tubos fora de malote, novo malote, bipar com som, avisos de condição/estabilidade, remover, fechar com temperatura, etiqueta, romaneio, despachar, reabrir, cancelar.
- [x] Roteiro NORTE → MATRIZ conferido em banco isolado (6 testes). Teste na labsaude não feito: criar pedido real gera histórico permanente que não pode ser apagado.
- [x] T03: abas Receber (chegada, lacre, temperatura, trânsito, conferência esperado × recebido, faltante com aviso, sobra) e Triagem (fila, destino, relógio, aceitar/rejeitar/ressalva); selo "Triado" no Apoio. 12 testes isolados passaram.
- [ ] T03 conferência na tela logado: não autorizado entrar na labsaude para criar dados.
- [ ] Tarefa no Kanban da unidade para faltante: aguarda escolha do quadro.

# Motivos de Coleta — escolher a tela (prompt-21)
- [x] Levantamento prévio: só Configurações lia lab_motivo_coleta; Fila de Coleta não consultava motivos; Triagem Lab está em construção; tipos cancelar/adiar/rejeitar/ressalva; Digitação tem recoleta própria.
- [x] "Aparece em" com valores iniciais por tipo, obrigatório e ressalva somente na Triagem; 160 motivos de 10 empresas preservados, constraints confirmadas e auditoria existente mantida.
- [x] Cadastro/lista com filtro, selos e seções recolhíveis; consulta compartilhada useMotivosColeta para Coleta/Triagem e Fila de Coleta usando somente motivos ativos da Coleta, sem alterar a ação clínica existente.
- [x] Quatro testes de regras da tela e quatro testes SQL isolados passaram; arquivos novos sem erros de lint, diff check e build OK.
- [x] Conferência visual logada em Touros: usuário autorizou "Não acessar"; concluído com os 8 testes internos e a compilação.

# Editar Exame — catálogo e laudos
- [x] Exportar Catálogo e Importar Planilha junto ao Catálogo de Exames na edição; mesmo fluxo da lista. Conferido logado em Touros: download EAS com 22 parâmetros/22 referências e prévia da importação com zero erros, cancelada sem gravar.
- [x] Configurar abre Parâmetros e Máscara do laudo selecionado, inclusive L001 já selecionado; L001/L002 conferidos logado em Touros, sem salvar nem alterar laudos/ativação. Oito testes passaram, sem erros na página e build OK.
- [x] Criar Laudo 3 do EAS exclusivo de Touros conforme PDF recebido: L003 desativado, 23 campos e quatro grupos, referências do modelo, sem resultados pré-preenchidos; L001/L002 e exame conferidos por hash e intactos.
- [x] Conferidos cadastro e prévia logado em Touros; PDF A4 de uma página com paciente de demonstração, sem cortes/sobreposição. Corrigida diferença de fuso na coleta entre corpo/rodapé; ambos mostram a mesma coleta. Dezenove testes passaram e build OK; sem salvar resultados nem imprimir fisicamente.
- [ ] Ajustes no Laudo 2: aguardam as próximas instruções do usuário.

# Etapas AxisInova (prompt-18)
- [x] Corrigida a causa dos 205 pacientes: busca vazia interpretada como numérica ignorava Hoje. Reproduzidos 5 testes falhando antes; 29 passaram após exigir um dígito na busca. Conferidos lista, contador, Todos/1 por vez, filtros rápidos, recarga, Pendências Anteriores e Busca de Atendimentos; nenhuma alteração em dados ou permissões.
- [x] Recorte de datas compartilhado pela lista e janela Digitação: Hoje em 27/11/2026 exclui atendimentos de 24/11, em Todos e 1 por vez; 20 testes passaram e build OK, preservando Pendências Anteriores e busca direta.
- [ ] Conferir esta correção com login real: prévia redireciona para /login; depende de sessão autorizada, não foi gerada sessão em nome de usuário.
- [x] Etapa 1: laudo_code opcional — padrão laudo do resultado/item/bancada/ordem 1, 409 para código inválido, bench_laudos na lista; publicado.
- [x] Etapa 2: sobrescrever resultado e reteste (feito no pedido anterior); responder as 3 perguntas.
- [x] Etapa 3: vários laudos (já existia) + escolha clonar/em branco, bloqueio de excluir o último ativo, parâmetros dos laudos no aparelho.
- [x] Etapa 4: parâmetro oculto sai na lista (hidden/result_type) e aceita texto. WBCFlag/RBCFlag/PLTFlag ainda não cadastrados na labsaude.
- [ ] Etapa 5: levantamento feito; criar os 3 equipamentos aguarda nomes/IDs de integração do laboratório. Eletrólitos: 5 parâmetros com o mesmo código ELET.
- [ ] Etapa 6: inventário para cópia local (documento + esquema).
- [x] Etapa 7: teste da cabeça, botão Reimprimir etiqueta, preset Reforçada. Barras do servidor local (ZPL) dependem do ServidorAisaxius.

# Carga do banco — pedidos de atendimento
- [x] Mapa das telas, colunas explícitas na lista, menu com contadores leves, telas que só gravam sem carregar a lista, cache 45 s (fila/digitação 10 s), Consulta de Atendimentos busca só o período; índices já existiam (nenhum criado); 3 testes + typecheck/build OK.
- [x] Digitação: "Hoje" mostra somente exames de hoje; pendências antigas ficam em aba própria com atraso real, mapa de calor diário, filtros por bancada/origem e acesso à digitação. Atraso: data do pedido; com coleta programada, a Data Coleta informada no cadastro.
- [ ] Paginação no servidor e "Hoje" padrão nas filas de coleta, mapas, painéis e relatórios: aguarda decisão do usuário; não aplicar às pendências antigas da Digitação.
- [ ] Conferir telas logado: sem sessão autorizada nesta conversa.

# Verificação dos alertas

# Hemograma — diferencial única
- [x] Investigar MID/granulócitos, fórmulas e liberação com campos vazios: 380 sem MID/Granulócitos gravados encontrados; índices VCM/HCM/CHCM tinham fórmulas padrão; conclusão exigia todos os campos.
- [x] Aplicar regra compartilhada às telas; preservar instrument_value, bloquear fórmulas antigas de complemento e índices derivados; aviso da soma manual; campos da diferencial vazios não bloqueiam conclusão.
- [x] Tipo de diferencial opcional no equipamento e filtro no laudo compartilhado; sem tipo conserva todos; migração 0144 confirmada e integração publicada.
- [x] 21 testes passaram e build OK; pedido 16-14 consultado sem alterar dados: está liberado, bastonetes 2,2/107 e basófilos recebidos 2,2/110 (não 107); absolutos recebidos somam 4880.
- [ ] Fluxo real autenticado (cadastro/salvar/abrir laudo/liberar): sessão injetada voltou ao login; não gerar sessão sem autorização. Caso clínico do 380 depende de resultados MID/Granulócitos enviados com códigos próprios cadastrados.

# Catálogo SIGTAP e relatório simples
- [x] Campo opcional SIGTAP no catálogo e banco confirmado; importação/exportação com TUSS separado, zeros iniciais preservados e planilhas antigas sem apagar códigos.
- [x] Relatório simples por exame com sigla, nome, TUSS/SIGTAP preenchidos e quantidade; documento compartilhado na prévia/impressão/PDF, CSV/XLS/XLSX; período Brasília e filtros origem/bancada/convênio.
- [x] Nove testes de códigos/planilha/contagem passaram; documento monocromático conferido no navegador com dados fictícios isolados; build OK.
- [ ] Fluxo real autenticado de salvar/importar/abrir relatório: sessão disponível redireciona ao login, sem gerar sessão em nome de usuário; nenhum exame real alterado.

# Auditoria — Detalhes Atendimento
- [x] Botão conectado à auditoria: registros do pedido com usuário, data/hora de Brasília, antes/depois, busca e paginação.
- [x] Fontes históricas por UUID/empresa (cadastro, última digitação/liberação, apoio, substituições e documentos); novos registros automáticos de pedido/resultados/parâmetros sem credenciais; 7 testes SQL + 3 de permissões passaram.
- [ ] Validar abertura com sessão autorizada: acesso injetado redireciona para login, sem gerar sessão em nome de usuário. Histórico antigo não registrado não é recuperável; nenhuma alteração em pedido real.

# Declaração — assinatura em branco
- [x] Rodapé sem o nome, o cargo e o registro do responsável técnico pré-impressos: só a linha de assinatura, para o profissional do plantão assinar e carimbar; nome do paciente e do responsável legal continuam saindo.
- [x] Dois testes novos e quatro já existentes de impressão passaram; typecheck e build OK.
- [ ] Conferir a impressão real na Labsaude e publicar para chegar ao endereço oficial: nenhuma impressão executada aqui.

# BI Hospitalar — Etapa 2A: materiais por paciente
- [x] Base inspecionada e plano aprovado: custo novo, saldos/BI reutilizados; frações configuradas por material e atendimento exclusivo de teste autorizado.
- [x] Custo/histórico (0136), permissões materiais.registrar/estornar, consumo congelado e estorno negativo/idempotente com saldo e evento em transação; funções e campos confirmados no banco.
- [x] Formulário compartilhado nos Postos, Internação e atendimento médico; edição de custo/fração no Almoxarifado e novas permissões na matriz.
- [x] 38 testes SQL + 1 de aprazamento passaram; contextos ativos, frações, custo ausente/congelado, saldo, estorno, idempotência e segurança; build OK.
- [ ] Teste autenticado e visual dos três painéis na Labsaude: sessão injetada redireciona ao login; depende de login válido/autorizado. Authenticated path: UNVERIFIED. Nenhum paciente ou saldo real alterado. Sem sessão/anon bloqueados em testes isolados; convidados não são permitidos.

# Ativação restrita — Financeiro, Caixa e solicitações
- [x] Financeiro/Caixa e Almoxarifado ativos somente na Labsaude; novas empresas inativas, navegação oculta nas demais.
- [x] Solicitações desmarcadas em todos os setores, exceto TI – Administração; demais opções preservadas e padrão aplicado a novos setores.
- [x] Quatro testes passaram; nove empresas conferidas, apenas Labsaude ativa e zero setores com marcação incorreta; build OK.
- [ ] Conferir navegação autenticada: depende de sessão válida, a disponível redireciona ao login. Restrição por setor é de navegação/configuração, mantendo RPCs com autorização por empresa e usuário.

# Labsaude — teste operacional de almoxarifado e farmácia
- [x] Gravados e relidos na Labsaude: 10 itens TESTE, 5 solicitações (3 aprovadas e 2 recusadas), Farmácia com saldos 2/3/40/60; medicamentos fictícios inativos, sem alterar registros existentes. Solicitante/decisor sintético do sistema, sem sessão em nome de usuário.
- [x] 24 testes SQL isolados passaram: carga idempotente, aprovação, recusa, transferência, saldos, isolamento e proteção clínica; saldo total 1000 e zero movimentos nas recusas confirmados no banco.
- [ ] Conferir telas e ações com sessão autorizada: sessão injetada redireciona ao login; nenhum login gerado em nome de usuário.

# Almoxarifado — solicitações e transferência por setor
- [x] Cadastro e saldo do almoxarifado, solicitações de todos os setores e decisão atômica com histórico e permissões no banco (0134).
- [x] Acesso compartilhado por setor; medicamentos aprovados ligados ao cadastro e ao saldo da Farmácia.
- [x] Demonstração separada e interativa em /demonstracao/almoxarifado com 5–10 materiais por setor, aprovados/recusados e 10 medicamentos aprovados na Farmácia; nada fictício no cadastro clínico real.
- [x] 9 testes SQL + 6 testes de demonstração; fluxo na tela: solicitar, aprovar, recusar, conferir 10 medicamentos; sem erros e sem excesso de largura no celular.
- [ ] Conferir fluxo operacional autenticado: sessão injetada redireciona a /login; depende de login ativo/autorizado. Nenhum estoque real alterado.

# BI Gestão Hospitalar — Etapa 1.1: cadastro real de medicamentos com custo
- [x] Investigar onde a lista demo de medicamentos é usada (prescrição no leito, painel médico, fila da Farmácia, aprazamento) e responder os 4 pontos de validação do pedido.
- [x] Cadastro de medicamentos por empresa (código interno automático, nome, princípio ativo, apresentação, forma, unidade, custo opcional, ativo/inativo) com histórico de custo.
- [x] Substituir lista demo pelo cadastro real na prescrição e na fila da Farmácia; só ativos em nova prescrição.
- [x] Valor congelado na dispensação (custo vigente × quantidade) em bi_consumo_itens; medicação sem custo segue "sem valor cadastrado".
- [x] Permissões farmacia.medicamentos (ver/criar/editar/inativar) desmarcadas por padrão, com trava no banco; medicamento usado não pode ser excluído, só inativado.
- [x] 9 testes SQL isolados + typecheck.
- [ ] Validar na tela autenticada: depende de login ativo no preview.

# Correção da identificação hospitalar
- [x] Failed to fetch identificado no POST local /print (preparo no banco respondeu 200); verificar conexão antes do trabalho, orientar abertura do AisAxius e permitir nova verificação sem reenvio. 11 testes passaram, build OK; conexão física continua dependente do computador do cliente.
- [x] Corrigir incompatibilidade entre local textual e UUID (0126); 23 testes SQL no esquema compatível com produção e 8 testes de fluxo/envio aprovados, sem impressões reais.
- [x] Expor pulseira e etiquetas em Configuração de Impressora; etiquetas também na Configuração da Triagem, preservando os ajustes atuais da pulseira e o vínculo físico no AisAxius.
- [ ] Conferir seleção na tela autenticada sem enviar impressão real: sessão disponível redirecionou para /login; depende de login ativo/autorizado. Impressora física indisponível.

# Triagem — etiquetas do paciente e acompanhante
- [x] Confirmar fontes do atendimento/local e apresentar plano conforme decisões: local de atendimento, campos aprovados, uma etiqueta por vez.
- [x] Reutilizar seleção de impressão e preservar pulseira; etiquetas configuráveis no padrão Nutrição; PDFs fictícios conferidos com nomes e setores completos.
- [x] Cadastro compartilhado por episódio hospitalar, limite por empresa e registros de impressão com permissões no servidor; banco confirmado (0124–0125).
- [x] Integrar Triagem, painel dos Postos de Coleta e Internação; testes isolados de regras, permissões, fluxo e envio sem impressões reais.
- [ ] Conferir fluxo autenticado completo: sessão disponível redirecionou a /login; depende de login ativo/autorizado. Nenhuma sessão gerada ou cadastro real alterado pela validação.
- [ ] Validar impressora Zebra do cliente: equipamento e servidor local indisponíveis neste ambiente.

# Declarações e Termos
- [x] Criar modelos configuráveis, padrões, variáveis e impressão conforme o pedido.
- [x] Criar cadastro seguro por empresa, editor rico e pré-visualização com cabeçalho compartilhado do laudo; CRUD validado com modelo descartável removido.
- [x] Integrar seleção de modelos ativos, formatos A4/A5 e registro de impressão aos fluxos de atendimento; confirmação do servidor antes de registrar/avançar.
- [x] 37 testes de regras, seleção, falhas e isolamento passaram; PDFs fictícios A4/A5 conferidos e cabeçalho A5 corrigido.
- [ ] Validar impressão física e confirmação do servidor local do cliente: indisponível no ambiente de testes; nenhum documento real enviado. Horários de início/fim não existem no cadastro atual e saem como linhas em branco.

# Filtro de data no Mapa de Trabalho
- [x] Acrescentar "Coleta de" e "Coleta até" na área de Filtros, combináveis com os demais campos; dia comparado no fuso de São Paulo e geração do mapa limpa exame, seleção e datas.
- [x] Cinco testes do utilitário de período (fuso, pontas inclusivas, item sem data) e conferência logado: 71 → 39 só 31/10, bancada 44, bancada + data 28, de=31/12/2026 → 0.

# Edição de Portais Externos
- [x] Incluir edição do nome do acesso e botão com lista de todos os portais e origens, permitindo editar nome/código da origem somente para administradores; unidade vinculada sincronizada de forma atômica.
- [x] Seis testes verificam salvamento, preservação de vínculos, código duplicado, bloqueio sem login e isolamento por empresa; nenhuma alteração em cadastros reais.
- [ ] Verificar apresentação e salvamento na tela autenticada: sessão injetada redirecionou ao login, depende de login ativo no preview; nenhuma sessão gerada.

# Impressão após criar pedido
- [x] Enviar automaticamente todos os documentos selecionados pelo servidor ativo, incluindo termo e etiquetas; preservar confirmação da coleta. 12 testes passaram sem impressões reais.
- [x] Juntar Comprovante e Controle Interno em duas metades de uma folha com linha tracejada; PDF fictício inspecionado nas duas páginas, sem cortes; reforçada a linha divisória pouco visível.
- [ ] Validar após criar pedido na tela autenticada e na impressora física: sessão disponível redirecionou para /login; servidor local do cliente indisponível no ambiente de testes. Termo usa texto padrão e aguarda modelo oficial da clínica.

# Código de barras por tubo
- [x] Enviar codigoAlfanumerico da prévia por tubo nos fluxos existentes (pedido e etiqueta de teste), preservando codigoAmostra e codigoExterno; interface comum aceita cliente/lote/colhedor, sem fluxos próprios de lote/colhedor no projeto.
- [x] Cinco testes verificam os três tipos, códigos distintos do pedido 296-00, clique Imprimir do modal e compatibilidade sem o campo; sem impressão real. Impressão física depende do AisAxius 1.0.27+ no computador do cliente.

# Caixa do operador — Financeiro Etapa 2
- [x] Levantar pagamentos/recibos existentes e integrar sessões, movimentos e transferências sem alterar TISS/guias/orçamentos (0116–0117).
- [x] Implementar Caixa, recibos e fechamento imprimíveis, histórico/CSV e permissões independentes sob a chave Financeiro.
- [x] Testar segurança, idempotência, saldos, numeração e fechamento: 130 testes SQL + 3 unitários; empresas atuais desligadas; relatório criado.
- [ ] Validar fluxo autenticado em dados descartáveis: sessão injetada redirecionou para /login; depende de login autorizado e empresa de teste com Financeiro ativo. Não ativar empresas existentes nem gerar sessão sem autorização.

# Financeiro — Etapa 1
- [x] Levantamento: telas AP/AR/resumo mock; reaproveitadas rotas /app/financeiro e auditoria; TISS/guias/orçamentos/pagamentos intactos.
- [x] Contas, categorias, lançamentos, parcelas/recorrência, baixas/estorno/cancelamento, saldo/fluxo, RLS e comprovantes privados; migrations 0112–0114.
- [x] Abas, filtros, CSV, perfis e ativação pelo Super Admin; 8 empresas atuais desligadas, labsaude FALSE, nenhum lançamento operacional criado.
- [x] 17 testes financeiros SQL isolados; suíte SQL anterior completa 105/105 antes dos 2 testes adicionais; guarda fiscal fora da retenção e desvinculação LGPD (RPC + trigger defensivo).
- [ ] Validar fluxo completo na tela com login autorizado e empresa de teste com Financeiro ativo: navegador disponível está sem sessão e redireciona para /login; não gerar sessão nem ativar empresa existente sem autorização.

# Chat Interno entre Equipe — Etapa 1
- [x] Banco: conversas (direta única por par, grupo, canal por setor sincronizado), participantes, mensagens (texto 4000, anexo 10 MB, resposta, exclusão lógica, sistema), RLS por participante+empresa, funções SECURITY DEFINER com REVOKE/GRANT, módulo chat_interno ligado por padrão, retenção 24 meses no job existente (Simulação).
- [x] Bucket privado chat-interno-anexos com políticas por participante.
- [x] Tela /app/chat-interno (duas colunas, busca, nova conversa, painel de grupo), item no menu com badge, tempo real + digitando + presença, som/toast com silenciar.
- [x] Painel do Super Admin para ligar/desligar por empresa; contagens do chat na tela de retenção.
- [x] 10 testes SQL isolados passaram (suíte completa 90/90); typecheck e build OK.
- [ ] Validar a tela logada (conversa, anexo, tempo real): depende de login ativo do usuário no preview.

# Retenção completa WhatsApp / InovaChat / CRM
- [ ] Ampliar job existente: anonimização de leads fechados, respostas antes da fila, ignoradas e auditoria; preservar leads abertos e opt-out. Bloqueio: crm_leads.contato_id obrigatório precisa aceitar NULL; ferramenta proíbe DROP NOT NULL com permissões atuais. Não substituir por contato fictício ou deixar vínculo identificável.
- [ ] Excluir respostas na exclusão do titular, registrar e mostrar novas contagens.
- [ ] Testar isoladamente e verificar modo Simulação preservado, sem exclusões reais.

# Pacote de ajustes WhatsApp / InovaChat / CRM
- [x] Exclusão de número com permissão e empresa verificadas, apelido obrigatório, sucesso remoto antes da exclusão local e auditoria mascarada.
- [x] Preço da solicitação lido da configuração do Super Admin.
- [x] Nome do paciente prioritário no InovaChat e notificações, perfil WhatsApp secundário.
- [x] Evolução automática ligada apenas para empresas novas; labsaude confirmada FALSE antes/depois e demais configurações existentes preservadas.
- [x] 45 testes isolados passaram sem envios nem exclusões reais; preview sem erros.
- [ ] Conferir telas com login ativo: sessão disponível redirecionou para /login; depende de novo login do usuário.

# Exames adicionados ao editar guia
- [x] Corrigir bancada ausente em exames adicionados à guia: usar catálogo como reserva e filtro compartilhado, preservando coleta e resultados existentes.
- [x] 11 testes passaram; Ácido Úrico do pedido 8-00 confirmado recebido no banco, sem alterações nos registros reais.
- [ ] Validar a digitação na tela logada: sessão disponível redirecionou para /login; depende de novo login do usuário.

# Cadastro /cadastro
- [x] Corrigir origem MATRIZ duplicada na criação da empresa e restringir aviso de CNPJ duplicado à chave correta; falha na consulta não libera cadastro.
- [x] Preservar campos ao voltar entre etapas; telefone e e-mail comerciais opcionais (ausentes como null).
- [x] 8 testes passaram; navegação Empresa → Endereço → Administrador → voltar e avançar preservou os dados, com contatos comerciais vazios. Nenhuma empresa real criada.

# Etapa 12B — CRM
- [x] Configuração Manual/Automático, temperatura com trava e alertas, evolução apenas para frente (desligada por padrão).
- [x] Lembretes e ações de retorno; Resultados agregados e etiqueta atualizada no InovaChat.
- [x] Testes isolados de regras, permissões, idempotência e falhas sem bloquear os fluxos originais: 67 testes SQL e 4 de telefone/prazos passaram; preview sem erros.
- [ ] Validar tela logada: tentativa em /app/crm redirecionou ao login; depende de sessão autorizada. Nenhuma mensagem enviada ou configuração de envio alterada.

# Respostas automáticas à nota
- [x] Corrigir agradecimento no teste NPS sem registrar nota real; correlação, repetição e isolamento verificados (42 testes passaram, sem envio real).
- [ ] Confirmar chegada no celular com um novo teste iniciado pelo usuário; nenhum envio real autorizado nesta correção.

# Frequência e SAIR por categoria WhatsApp
- [x] Derivar categoria e aplicar frequência/SAIR somente a relacionamento, inclusive ação manual.
- [x] Atualizar selo e indicação dos limites; testar dois serviços no mesmo dia e adiamento do segundo pós-atendimento para 09:00 (15 testes SQL + 23 regressões passaram, sem envio real).

- [x] Verificar permissões atuais da numeração: authenticated e service_role autorizados; alerta registrado como falso positivo, sem ampliar acesso.
- [x] Verificar impressão: documento real com 140 resultados e 80 observações preservou todos os marcadores no PDF; alerta de corte registrado como falso positivo, sem alterar impressão.

# Dados atuais do paciente nos atendimentos

- [x] Fazer Detalhes Atendimento consultar sempre o cadastro atual do paciente.
- [x] Atualizar a listagem após editar Informações do Cliente.
- [x] Exibir sexo em português, nascimento em dia/mês/ano e máscaras de CPF, RG, telefone e endereço.
- [x] T01 Triagem Lab: cadastros e permissões
- [ ] T02 malote / T03 tela de triagem (próximos prompts)

# Botão de saída nas automações WhatsApp
- [x] Substituir aviso por botão na prévia, envio automático e teste da regra.
- [x] Processar o botão pela mesma regra SAIR e validar sem envio real (23 testes passaram).
- [ ] Validar na tela logada e no celular: sessão disponível redirecionou ao login; envio real depende de autorização.

# Etapa 11B — automações de relacionamento
- [x] Links, 6 tipos novos (desligados), validade/"Prazo vencido", prioridade, aniversário diário, NPS com respostas/comentário/sino, aba Satisfação, última nota no InovaChat, respostas rápidas.
- [x] 11 testes SQL + 4 de texto (sem envio real).
- [x] Integrar anonimização NPS à retenção antes de limpar fila, contar simulação/execução e apagar NPS na exclusão LGPD com auditoria (lotes de 500 e estatísticas preservadas).
- [x] Abrir conversa específica na Satisfação e sino com resolução segura no servidor e aviso sem conversa; 37 testes SQL passaram, função de retenção publicada.
- [ ] Validar na tela logada e no celular: sem sessão disponível; gerar sessão exige autorização, envio real não autorizado.
- [x] Etapa 12A CRM: funil, leads, configuração, integração InovaChat, exclusão LGPD; 8 testes SQL do CRM passaram.
- [ ] CRM: "Cadastrar paciente" pré-preenchido — o cadastro atual não aceita dados de entrada; hoje abre o cadastro vazio e depois vincula.

# Gráficos do equipamento na digitação de resultados
- [x] Clique na miniatura abre o gráfico quase em tela cheia, com botão Fechar, zoom (100%–400%) e data de recebimento; antes o preview abria atrás da tela de digitação.
- [ ] Validar na tela logada: sem sessão autorizada, o preview redireciona ao login.

# BI de Gestão Hospitalar — Etapa 1 de 3
- [x] Investigação e 6 pontos de validação respondidos; decisões: episódio estendido ao totem/recepção, evasão manual com motivo, chegada = primeiro que ocorrer. Farmácia/estoque são fictícios: medicação gravada "sem valor cadastrado".
- [x] Habilitação por empresa (bi_hospitalar_habilitado, desabilitado por padrão; painel Super Admin), Setores via module_overrides, Perfis com bi_hospitalar.ver/exportar/configurar e trava no banco (0127, 0129).
- [x] bi_jornada_eventos imutável + gatilhos em senha, pedido, triagem, leitos, encaminhamentos, medicação, exames e internação; falha de evento registrada em bi_jornada_erros sem bloquear a operação (0128, 0130-0132).
- [x] bi_consumo_itens com valor congelado (exame pelo código interno + preço do convênio; medicação sem valor) e view bi_jornada_segmentos com segmento em andamento.
- [x] Menu "BI Gestão Hospitalar", rota /app/bi-hospitalar com tela-base, auditoria bi_acesso_log e botão "Registrar evasão" na Recepção e na Internação.
- [x] 16 testes SQL isolados passaram (módulo, permissões, jornada completa, valor congelado, segmentos, isolamento, evasão); typecheck e build OK.
- [ ] Validar na tela autenticada com paciente de teste descartável: depende de login ativo/autorizado no preview.
- [ ] Etapa 2 (Relatório por Paciente) e Etapa 3 (dashboards, metas, gargalos, IA): aguardando os próximos pedidos.

# Sumário de Urina — grafia no Mapa de Trabalho
- [x] Conferidos os 3 pontos: UROBILINOGÊNIO:, LEUCÓCITOS: e Biurato de amônia já saem assim na folha (o PDF modelo traz UROBINOGÊNIO, LEUCÓCITOS sem dois-pontos e "amonia").
- [x] Folha movida para src/components/lab/MapaSumarioUrina.tsx com teste que trava a grafia; typecheck e build OK.
- [ ] Conferir na tela a folha impressa do mapa 1005: o acesso de teste disponível não passa do login.

# Resultado novo do aparelho — sobrescrever/reteste (pedido Inova CodigoIA)
- [x] Banco: histórico de valores substituídos, estado de reteste no exame, RPCs solicitar/cancelar reteste.
- [x] receive-instrument-result: sobrescreve não liberado; 409 exame_liberado sem reteste; reteste reabre; ignored_older por result_datetime; idempotência mantida.
- [x] list-orders-for-integration: expor status retest_requested.
- [x] Tela de digitação: botão Solicitar reteste (aparelho) em exame liberado + indicador "atualizado pelo aparelho às HH:MM" com valor anterior.
- [x] Testes: decisão pura (7 casos de aceite) + SQL PGlite dos RPCs; typecheck e build.
- [x] Atualizar /docs (apiDocs.ts) com o novo contrato.

# Hemograma — cálculo só pela fórmula do parâmetro (CALC)
- [x] Removida toda conta escondida do código (fórmulas padrão em memória, complemento 100−, segmentado = neutrófilo − bastonete, absoluto automático fora da fórmula).
- [x] Fórmulas padrão gravadas no cadastro (VCM/HCM/CHCM e 6 absolutos) em todas as empresas; Touros com CALC desligado nesses campos (faz lâmina); replicado nos modelos de laudo.
- [x] CALC ligado sem fórmula: não calcula e mostra aviso no cadastro; opção "preferir fórmula mesmo com valor do aparelho" no cadastro; aparelho prevalece por padrão.
- [x] Diferencial manual (lâmina) substitui a do aparelho e bloqueia liberação se a soma não fechar 100%; soma do aparelho fora de 100 vira só aviso.
- [x] Rascunhos/não liberados com bastonete copiado do basófilo limpos (% e absoluto); liberados intactos. 22 testes passaram; typecheck limpo.
- [ ] Conferir na tela com sessão autorizada: pedido novo do 860 (bastonete vazio, soma 100) e lâmina com 98% (liberação bloqueada). Eritroblastos (NRBC): campo + fórmula de correção opcional ficam a cargo do cadastro (desligada por padrão).

# Chat Interno — Portal Externo
- [x] Grupo automático por acesso de Parceiro/Local/Médico com o Nome exibido; todos os usuários da empresa participam; acessos antigos ganham o grupo ao abrir o balão.
- [x] Balão "Falar com o laboratório" no link de acesso (texto, atualização a cada 5 s aberto / 20 s fechado, senha validada no servidor com bloqueio).
- [x] Contador zera ao entrar na conversa; nome de quem enviou para todos os usuários.
- [x] 10 testes SQL novos + 12 antigos; balão conferido no navegador com respostas simuladas; typecheck OK.
- [ ] Conferir a tela do Chat Interno com login real: não gerei sessão em nome de usuário.
- [x] Histórico de Impressões do laudo no Detalhes Atendimento (usuário, exames, data/hora)

# Digitação — edição manual de campos CALC
- [x] Caneta libera o campo calculado para editar ou apagar; o vazio manual não é recalculado e é identificado ao salvar/reabrir; botão restaura o cálculo automático.
- [x] Campo CALC esvaziado pela caneta é opcional na conclusão; 37 testes de cálculo/referência/diferencial e typecheck passaram, sem alterar laudos reais.
- [ ] Validar clique, salvamento e reabertura na tela autenticada: preview está signed_out e não foi gerada sessão em nome do usuário.

## Limite de 1.000 linhas (retenção 5 anos)
- [x] Busca em blocos nas listas, filas, relatórios, exportações e funções dos aparelhos; filas por status sem data; aviso "Resultados limitados".
- [x] Logout por inatividade escalonado (30/45/60 + desvio) e pausa do tempo real em aba oculta > 2 min.

# Estabilidade — Etapa 3: login resiliente e leve
- [x] Prazo de 15 s, 2 repetições silenciosas (2 s) em erro de rede, aviso aos 6 s, uma tentativa por vez, erros separados (senha / servidor / bloqueio / sem acesso).
- [x] Entrada com uma consulta (perfil + empresa); cadastros, agenda, filas e notificações só depois da primeira tela; escuta única de login adiada.
- [ ] Conferir uma entrada real de usuário de empresa: não há conta sua no sistema para gerar a sessão sem pedir autorização.

# Catálogo — exame com mais de uma etiqueta (TOTG)
- [x] Opção "Coletas em tempos diferentes" no Editar Exame (nome de cada coleta, até 6); 1ª no tubo comum, demais com etiqueta própria no Cadastro de Atendimento, Detalhes e busca pelo código; 6 testes + typecheck OK.
- [ ] Conferir a tela e a impressão logado: sem sessão autorizada nesta conversa. Pedidos já criados antes da configuração não ganham a etiqueta extra.

# Soroteca completa (S01 + S02)
- [x] Banco: equipamentos (linhas × colunas), amostras por etiqueta do tubo, movimentações imutáveis, configuração; permissões ver/armazenar/descartar/configurar (perfis antigos do módulo receberam as equivalentes).
- [x] Estrutura Física real e Dashboard real (KPIs, mapa do grid, comprimido > 200, tela cheia, detalhes, sugestão de posição).
- [x] Entrada / Armazenar (bipe do código de barras/código/pedido/nome, sugestão pela bancada, mover, modo lote).
- [x] Consulta (filtros, ver no mapa, retirada), Descarte (lote/manual), Rastreabilidade (linha do tempo + PDF A4), Config. Soroteca.
- [x] 13 testes do banco + 10 de regras/mapa passaram; typecheck/build OK.
- [ ] Conferir as telas logado e um armazenamento real: sessão não autorizada nesta conversa; amostras da soroteca não podem ser apagadas, então não gravei teste no banco real.

# Etapa 3A — funções sem login
- [x] bancada_itens_exame e bancada_item_tem_resultado: login + mesma empresa, sem anon/public; recusa sem login comprovada na publicada.
- [x] Classificação das demais 81 funções chamáveis sem login (nenhuma revogada) e prova de que funções de gatilho não são chamáveis.
- [x] Gatilhos de Super Admin ativos e teste automático (usuário comum não liga a API).
- [x] Prova "logado em outra empresa" na publicada: 0 linhas para exame de outra empresa (banco tem 7), falso na checagem de resultado, própria empresa segue listando.

# Etapa 3B — tirar acesso de visitante
- [x] Diagnóstico (servidor, regras de acesso, visões, gatilhos, telas públicas): nenhuma exceção.
- [x] 67 funções revogadas em 5 lotes + apoio_seed_company (só gatilho/servidor) + lab_materiais_seed (login + mesma empresa).
- [x] Funções novas nascem sem acesso de visitante; teste de recaída criado e provado.
- [x] Prova na publicada (11 recusas, 12 públicas respondendo) e teste revertido de empresa nova/portal.
- [x] Regressão logada com usuário de teste sem empresa (sem "permissão negada" nas telas).
- [ ] Usuário de teste não ligado à empresa "teste": só o Super Admin pode mudar a empresa de um usuário.
- [x] Etapa 3C: funções de usuário logado que leem outra empresa — feita como Etapa 3D.

# Etapa 3C.2 — senha do portal só como hash
- [x] Levantamento dos lugares que usam a senha.
- [x] Hash bcrypt das 2.531 senhas (todas conferidas com a antiga).
- [x] Portal, laudo e chat verificam só pelo hash; trava no servidor e resposta uniforme.
- [x] Senha gerada no servidor (8 números, não trivial), exibida uma vez; registro de quem gerou.
- [x] Comprovante do paciente: 4 últimos do CPF; só senha nova pedida segue 8 números; senhas atuais não mudam.
- [x] Coluna em texto fechada para logados e visitantes (após publicar).
- [x] Testes automáticos + teste na publicada (acesso fictício na empresa "teste", apagado).
- [ ] Telas da equipe (Portais Externos, comprovante) não testadas logado: falta usuário da empresa "teste".
- [ ] Etapa 3C.3: apagar o texto antigo da senha.

# Etapa 3D — funções de usuário logado conferem a empresa
- [x] lab_aprovador_info, apoio_item_material, apoio_codigo_aliquota, next_attendance_order_number e carregar_feriados_nacionais conferem a empresa (migração 0200).
- [x] chat_interno_ativo e apoio_valida_cod_ped sem acesso direto de usuário logado.
- [x] Auxiliares conferidas; eh_dia_util (motor de prazo) listada sem correção.
- [x] Teste com duas empresas (18) + relacionados (71 no total); visitante recusado no sistema publicado.
- [ ] Conferir as telas logado: sem sessão autorizada.
- [ ] Próxima: eh_dia_util/prazos e funções extras (company_id_by_cnpj, apoio_modulo_liberado, apoio_prazo_vigente, bancada_*) — aguarda aprovação.

# Etapa 4 — RLS de parceiros
- [x] Levantamento (telas, servidor, permissão Portais Externos; 43 comuns perdem escrita, nenhum processava pedidos).
- [x] Pedidos imutáveis + transições + auditoria; segredo oculto com colunas explícitas; parceiros só com permissão; visitante sem acesso (migração 0201).
- [x] 29 testes novos + 61 existentes; recusa de visitante na publicada; script de reversão.
- [ ] Conferir as telas logado: sem sessão autorizada.

# Quantidade de etiquetas (Etiqueta Extra)
- [x] Campo "Quantidade de etiquetas" (total de 1 a 50) só na Etiqueta Extra, com total previsto no modal; sem mexer, uma por tubo.
- [x] O total vale para prévia e envio à impressora, repetindo os tubos; Etiquetas de Amostra continuam uma por tubo.
- [ ] Conferir na tela com login real.

# Etiqueta Extra pós-cadastro e testes rápidos
- [x] Corrigir envio consecutivo das etiquetas normais e extras, preservando a quantidade normal por tubo.
- [x] Separar exames da bancada Testes Rápidos dos demais nas etiquetas de novos cadastros, com código de tubo próprio.
- [x] Testes automáticos do envio e da separação.
- [ ] Impressão física: depende do servidor local aberto no computador do usuário.

# Formato de impressão lembrado
- [x] Salvar formato por usuário, empresa e documento; reaplicar no modal do cadastro e dos detalhes.
- [x] Testar persistência de A4 e isolamento da preferência; não salvar seleção de documentos nem coleta.
- [ ] Conferência logada na tela: não há sessão autorizada do usuário nesta conversa.

# Catálogo LabSaúde — junção do PDF e SIGTAP
- [x] Extrair e validar os 109 exames únicos do PDF, inclusive códigos com pontuação ou zeros iniciais; consolidar 3 repetições (CRFF, T4TO e SAOC).
- [x] Comparar com o catálogo atual da LabSaúde sem apagar registros; nos 51 existentes correspondentes, manter Código, Nome e prazo e alterar somente SIGTAP quando havia código vigente.
- [x] Pesquisar e conferir os códigos SIGTAP no UniSUS; 11 exames ficaram sem código por não haver correspondência vigente segura: ALB, COLF, UROC, TTLA, COAG, PSA1, CHIK, COVI, COV, COVM e PH.
- [x] Atualizar 48 SIGTAP e inserir 55 exames com seus laudos L001, sem preços e com prazos do PDF somente nos novos; nenhuma outra empresa alterada.
- [x] Reler e validar: 126 exames laboratoriais, 95 com SIGTAP, zero divergências nas 48 atualizações, zero duplicações nos 55 novos, zero preços criados e build OK.

# Catálogo LabSaúde — reunir exames das demais empresas
- [x] Inventariar 522 exames laboratoriais ativos e inativos de outras 9 empresas, excluindo o exame fictício da empresa teste; cruzar código interno e nome sem acentos/pontuação.
- [x] Auditar equivalências clínicas, códigos reaproveitados com nomes diferentes, bancadas, materiais, laudos e referências; os quatro inativos das outras empresas já existiam na LabSaúde.
- [x] Copiar somente dois exames realmente ausentes: TOTG2 (Curva Glicêmica de 2 Dosagens, Bioquímica) e HEMOA (Hemocultura Automatizada, Pardini), cada um com seu laudo; não copiar preços nem alterar existentes.
- [x] Validar TOTG2 com 2 parâmetros, 8 referências, TUSS 40301627 e SIGTAP 0202010040; HEMOA com laudo da bancada de apoio; 128 exames laboratoriais ativos, zero duplicações nos novos e zero preços copiados.

# Restrição opcional de origens na Busca de Atendimentos
- [x] Levantar o modal Editar Usuário, a consulta da Busca de Atendimentos e as regras atuais de acesso por empresa.
- [x] Criar configuração desativada por padrão e associação de várias origens por usuário, com salvamento seguro e validação da empresa.
- [x] Aplicar o filtro no servidor somente quando ativo; desativado, preservar todas as origens; falha de leitura não libera pedidos.
- [x] Testar múltiplas origens, isolamento por empresa/usuário e comportamento desativado: 12 testes de tela/consulta + 7 SQL; build OK e zero configurações ativas no banco real.
- [ ] Conferir o modal e a busca autenticados: a sessão própria restaurada redirecionou ao login; nenhum usuário real foi alterado.

# Coleta com data alterada na Análise
- [x] Manter o paciente na fila mesmo quando a coleta estiver programada para data futura, sem alterar as demais filas.
- [x] Mostrar ao lado do nome do paciente o aviso de coleta alterada com a data programada.
- [x] Testar inclusão da coleta futura, preservação da coleta cancelada, busca por etiqueta e apresentação da data: 22 testes e build OK.
- [ ] Conferir a lista e o aviso com sessão autenticada: a prévia está em /login; nenhum pedido real foi alterado.
- [x] Mostrar coletas futuras no Mapa de Trabalho, com aviso e data ao lado do paciente, inclusive nos mapas gerados e impressos.
- [x] Mostrar coletas futuras no Painel Operacional, com aviso e data ao lado do paciente e TAT zerado até a data chegar.
- [x] Testar as três telas, busca por etiqueta e formatos do mapa: 45 testes e build OK; nenhum pedido real alterado.
- [ ] Conferir as três telas com sessão autenticada: a prévia está em /login.
