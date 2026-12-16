import catalogo from '@/assets/portfolio/catalogo.webp.asset.json'
import referencias from '@/assets/portfolio/referencias.webp.asset.json'
import hospital from '@/assets/portfolio/hospital.webp.asset.json'
import nutricao from '@/assets/portfolio/nutricao.webp.asset.json'
import perfis from '@/assets/portfolio/perfis.webp.asset.json'
import faturamento from '@/assets/portfolio/faturamento.webp.asset.json'
import soroteca from '@/assets/portfolio/soroteca.webp.asset.json'
import equipamentos from '@/assets/portfolio/equipamentos.webp.asset.json'
import medico from '@/assets/portfolio/medico.webp.asset.json'
import relatorios from '@/assets/portfolio/relatorios.webp.asset.json'
import almoxarifado from '@/assets/portfolio/almoxarifado.webp.asset.json'

export const portfolioScreens = [
  { id: 'catalogo', title: 'Catálogo de exames', caption: 'Parâmetros, unidades, campos obrigatórios e máscaras de laudo.', url: catalogo.url, module: 'laboratorio' },
  { id: 'referencias', title: 'Faixas de referência', caption: 'Configuração por parâmetro, idade, sexo e condições informadas.', url: referencias.url, module: 'laboratorio' },
  { id: 'equipamentos', title: 'Equipamentos laboratoriais', caption: 'Cadastro de analisadores e configuração de 3 ou 5 partes.', url: equipamentos.url, module: 'laboratorio' },
  { id: 'soroteca', title: 'Soroteca digital', caption: 'Armazenamento, localização de amostras e prazos de retenção.', url: soroteca.url, module: 'laboratorio' },
  { id: 'hospital', title: 'Internação e mapa de leitos', caption: 'Ocupação, reserva, disponibilidade e higienização por setor.', url: hospital.url, module: 'hospital' },
  { id: 'medico', title: 'Painel do médico', caption: 'Visão do atendimento e fila encaminhada pela triagem.', url: medico.url, module: 'hospital' },
  { id: 'nutricao', title: 'Nutrição hospitalar', caption: 'Dietas dos pacientes internados, acompanhantes e refeições.', url: nutricao.url, module: 'hospital' },
  { id: 'almoxarifado', title: 'Almoxarifado e setores', caption: 'Solicitações, materiais, saldos e movimentações entre setores.', url: almoxarifado.url, module: 'hospital' },
  { id: 'faturamento', title: 'Gestão do faturamento', caption: 'Visão das guias, lotes, correções e glosas.', url: faturamento.url, module: 'gestao' },
  { id: 'relatorios', title: 'Relatórios personalizados', caption: 'Seleção de campos, agrupamentos e códigos TUSS/SIGTAP.', url: relatorios.url, module: 'gestao' },
  { id: 'perfis', title: 'Perfis de acesso', caption: 'Perfis para organizar permissões por função e setor.', url: perfis.url, module: 'conectividade' },
] as const
export type PortfolioScreen = typeof portfolioScreens[number]
export const portfolioModules = [
  { id: 'laboratorio', number: '01', eyebrow: 'LIS · Laboratório', title: 'Da coleta ao laudo. Cada etapa conectada.', summary: 'Uma rotina laboratorial organizada: cadastro, amostras, análise, conferência e entrega de resultados no mesmo ecossistema.', screens: ['catalogo', 'referencias', 'equipamentos', 'soroteca'], features: [
    { title: 'Catálogo, parâmetros e máscaras', description: 'Configure parâmetros numéricos, textos, seleções, unidades, fórmulas e campos obrigatórios. Organize modelos e laudos alternativos por exame.' },
    { title: 'Referências conforme o paciente', description: 'Seleção de faixas por sexo, idade em dias, semanas, meses ou anos e jejum informado, quando configurado. Cadastro de condições como gestação para organizar as referências.' },
    { title: 'Recepção e postos de coleta', description: 'Cadastro de atendimento, guias, convênios, origens e etiquetas com identificação por tubo. Unidades conectadas ao fluxo do laboratório.' },
    { title: 'Digitalização e coleta programada', description: 'Anexe guias ao atendimento e programe coletas futuras. Exames com coletas em tempos diferentes podem receber etiquetas adicionais.' },
    { title: 'Interfaceamento de equipamentos', description: 'Receba resultados dos analisadores e configure códigos de integração. Regras de hematologia de 3 e 5 partes e cálculos conforme catálogo e equipamento.' },
    { title: 'Triagem, malotes e apoio', description: 'Conferência e rastreabilidade dos tubos, transporte entre unidades e controle de condições. Acompanhe exames encaminhados ao laboratório de apoio.' },
    { title: 'Bancadas e conferência de resultados', description: 'Mapas de trabalho, digitação, referências, retestes e desliberação auditada. Proteção para resultados já liberados e alterações recebidas do equipamento.' },
    { title: 'Soroteca, laudos e indicadores', description: 'Endereço físico de amostras, retenção e descarte rastreado. Laudos personalizados em PDF, portal de resultados e acompanhamento operacional.' },
  ] },
  { id: 'hospital', number: '02', eyebrow: 'HIS · Hospital e clínica', title: 'O cuidado continua além da recepção.', summary: 'Informações acompanhando o paciente da chegada ao atendimento, à internação e aos serviços de suporte.', screens: ['hospital', 'medico', 'nutricao', 'almoxarifado'], features: [
    { title: 'Recepção e chamadas integradas', description: 'Totem, senhas, guichês e painéis de chamada com voz. Organize filas e o direcionamento aos locais de atendimento.' },
    { title: 'Triagem e painel médico', description: 'Classificação de risco por cores e discriminadores. Fila do médico por prioridade e espera, conectada ao encaminhamento da triagem.' },
    { title: 'Posto de coleta e atendimento', description: 'Organize a ocupação e os atendimentos dos postos, com registros do paciente e solicitações integradas à rotina assistencial.' },
    { title: 'Prontuário e prescrições', description: 'Histórico do paciente, sinais vitais, anamnese, registros clínicos, prescrições e documentos de atendimento.' },
    { title: 'Internação e regulação', description: 'Solicitação e aprovação de vagas, mapa de leitos, confirmação de chegada, transferências e alta. Identificação e acompanhantes vinculados ao atendimento.' },
    { title: 'Nutrição hospitalar', description: 'Pacientes vindos dos leitos ocupados, dietas, acompanhantes, conferência e registro de refeições servidas, com relatórios e etiquetas.' },
    { title: 'Farmácia e almoxarifado', description: 'Central e farmácias de unidade, saldos por local, solicitações, remessas e dispensação. Retirada por receita e movimentações com rastreabilidade.' },
    { title: 'Jornada e consumo hospitalar', description: 'Registro de eventos da jornada e consumo de materiais e medicamentos para apoiar a gestão, com valores congelados quando disponíveis.' },
  ] },
  { id: 'gestao', number: '03', eyebrow: 'Gestão · Faturamento e produção', title: 'Mais clareza para fechar a operação.', summary: 'Da central de guias à produção por unidade: ferramentas para acompanhar pendências, faturamento e resultados da operação.', screens: ['faturamento', 'relatorios'], features: [
    { title: 'Faturamento e central de guias', description: 'Organize guias, convênios, lotes e ciclos de faturamento, mantendo o atendimento ligado à cobrança.' },
    { title: 'Correções e glosas', description: 'Fila de correções entre faturamento e recepção, acompanhamento de pendências e gestão de glosas e recursos.' },
    { title: 'Relatórios personalizados para SUS', description: 'Produção por exame, paciente, bancada e origem, com códigos SIGTAP/TUSS cadastrados. Quatro formas de organização, impressão e exportação em planilha.' },
    { title: 'Financeiro e caixa', description: 'Contas a pagar e receber, liquidações, sessões de caixa por operador, recibos e histórico de movimentos.' },
    { title: 'Painéis e relatórios de gestão', description: 'Acompanhe produção, prazos, pendências e indicadores conforme os módulos habilitados para a empresa.' },
  ] },
  { id: 'conectividade', number: '04', eyebrow: 'Conectividade · Pessoas e automações', title: 'Equipes, pacientes e parceiros mais próximos.', summary: 'Comunicação integrada e acessos organizados, sem perder o controle de quem pode ver ou executar cada ação.', screens: ['perfis'], features: [
    { title: 'Perfis e permissões por usuário', description: 'Perfis de acesso, vínculos por setor e permissões por ação. Controle de visualização, criação, edição, liberação, impressão e exportação.' },
    { title: 'WhatsApp e InovaChat', description: 'Confirmações de agendamentos e atendimento por equipes, com atribuição, transferência e acompanhamento de conversas.' },
    { title: 'Chat interno', description: 'Conversas privadas, grupos e canais por setor, com anexos e acesso restrito aos participantes.' },
    { title: 'Portal de resultados', description: 'Consulta de resultados pelo paciente e portais externos para acessos autorizados, com identificação e proteção de acesso.' },
    { title: 'API de parceiros e homologação', description: 'Recepção de pedidos e consulta de situação por integração autenticada. Ambiente de homologação separado da produção.' },
    { title: 'Rastreabilidade e proteção', description: 'Escopo por empresa, permissões e trilhas de auditoria nos fluxos críticos. Recursos que apoiam a proteção de dados e as rotinas de conformidade.' },
  ] },
] as const
