export type SystemModule =
  | 'dashboard'
  | 'scheduling'
  | 'reception'
  | 'totem'
  | 'medical_record'
  | 'billing'
  | 'results'
  | 'reports'
  | 'bi'
  | 'users'
  | 'settings'
  | 'registers'
  | 'lab_technical'
  | 'lab_registers'
  | 'finance'
  | 'inventory'
  | 'pharmacy'
  | 'serotheque'
  | 'portals'
  | 'result_entry'
  | 'patient_registry'
  /** Internação: ação 'approve' = Regulação (aprovar/recusar/confirmar chegada) */
  | 'inpatient'
  /** Apoio / Terceirização: guarda códigos 'apoio.*' (não ações) */
  | 'apoio'
  /** Triagem Lab: guarda códigos 'triagem.*' (não ações) */
  | 'triagem'
  /** Nutrição: view=painel, edit=dieta, approve=conferir (nutricionista), create=marcar servido, export=relatório */
  | 'nutrition'

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'export' | 'approve'

export type FinanceiroPermission = 'financeiro.ver' | 'financeiro.lancar' | 'financeiro.baixar' | 'financeiro.cancelar' | 'financeiro.configurar' | 'financeiro.caixa.operar' | 'financeiro.caixa.ver_todos' | 'financeiro.caixa.reabrir' | 'financeiro.caixa.configurar'
export type PermissionsMap = Partial<Record<SystemModule, PermissionAction[]>> & { financeiro?: FinanceiroPermission[]; farmacia_multi?: string[] }
export const MATERIAIS_PERMISSIONS = [
  { code: 'materiais.registrar', label: 'Registrar uso no paciente' },
  { code: 'materiais.estornar', label: 'Estornar' },
]

export const ATENDIMENTO_DETALHES_PERMISSIONS = [
  { code: 'atendimento.editar', label: 'Editar' },
  { code: 'atendimento.auditoria', label: 'Auditoria' },
  { code: 'atendimento.origem', label: 'Mudar origem' },
  { code: 'atendimento.historico_impressoes', label: 'Histórico de Impressões' },
  { code: 'atendimento.laudo_versao', label: 'Laudo por Versão' },
  { code: 'atendimento.integracao', label: 'Integração Atendimento' },
  { code: 'atendimento.laudo_evolutivo', label: 'Laudo Evolutivo' },
  { code: 'atendimento.mais_informacoes', label: 'Mais Informações' },
  { code: 'atendimento.excluir', label: 'Excluir Pedido' },
] as const
export type AtendimentoDetalhesPermission = typeof ATENDIMENTO_DETALHES_PERMISSIONS[number]['code']

export interface Profile {
  id: string
  code: number
  name: string
  description?: string
  companyId: string
  establishmentId?: string
  permissions: PermissionsMap
  isActive: boolean
  createdBy: 'admin' | 'it_team'
  createdAt: string
  updatedAt: string
}

export interface Sector {
  id: string
  tipo?: 'geral' | 'farmacia'
  farmaciaSubtipo?: 'central' | 'unidade'
  endereco?: string
  /** Setor comum: farmácia de Unidade que recebe as prescrições de atendimento feitas neste setor. */
  farmaciaAtendeId?: string | null
  name: string
  companyId: string
  description?: string
  isActive: boolean
  allowedProfiles: string[]
  /** Tipos de fila que este setor pode visualizar na Recepção. Se vazio/indefinido = ambos. */
  allowedQueueTypes?: ('internal' | 'external')[]
  /** Perfis que possuem permissão para alterar datas no modal de Alterar Previsão de Entrega */
  allowedDeadlineEditProfiles?: string[]
  /** Ajuste manual do menu lateral por item (rota): true (liberado) / false (bloqueado), sobrepõe os perfis */
  moduleOverrides?: Record<string, boolean>
}

export interface MenuFunction {
  id: string
  label: string
  icon: string
  module: SystemModule
  type: 'function' | 'utility'
  route: string
}

export const SYSTEM_MODULES: { key: SystemModule; label: string; icon: string }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: 'Home' },
  { key: 'scheduling', label: 'Agendamento', icon: 'Calendar' },
  { key: 'reception', label: 'Recepção', icon: 'UserCheck' },
  { key: 'totem', label: 'Totem e Chamada', icon: 'Monitor' },
  { key: 'medical_record', label: 'Prontuário Eletrônico', icon: 'FileText' },
  { key: 'billing', label: 'Faturamento / Glosas', icon: 'DollarSign' },
  { key: 'results', label: 'Entrega de Resultados', icon: 'FlaskConical' },
  { key: 'reports', label: 'Relatórios', icon: 'BarChart3' },
  { key: 'bi', label: 'BI Estratégico', icon: 'TrendingUp' },
  { key: 'users', label: 'Usuários', icon: 'Users' },
  { key: 'settings', label: 'Configurações', icon: 'Settings' },
  { key: 'registers', label: 'Cadastros Base', icon: 'Database' },
  { key: 'lab_technical', label: 'Setor Técnico (Laboratório)', icon: 'Beaker' },
  { key: 'lab_registers', label: 'Cadastros do Laboratório', icon: 'FlaskConical' },
  { key: 'finance', label: 'Financeiro', icon: 'DollarSign' },
  { key: 'inventory', label: 'Estoque e Almoxarifado', icon: 'Warehouse' },
  { key: 'pharmacy', label: 'Farmácia Hospitalar', icon: 'Pill' },
  { key: 'serotheque', label: 'Soroteca', icon: 'Database' },
  { key: 'portals', label: 'Portais Externos', icon: 'Users' },
  { key: 'patient_registry', label: 'Cadastro do Cliente (Paciente)', icon: 'UserCog' },
  { key: 'inpatient', label: 'Internação / Regulação', icon: 'BedDouble' },
  { key: 'nutrition', label: 'Nutrição', icon: 'Utensils' },
]


export const ALL_ACTIONS: PermissionAction[] = ['view', 'create', 'edit', 'delete', 'export', 'approve']

/** Permissões específicas da tela de Digitação de Resultados */
export const RESULT_ENTRY_PERMISSIONS: { action: PermissionAction; label: string; description: string }[] = [
  { action: 'create', label: 'Digitar', description: 'Preencher e concluir a digitação dos resultados' },
  { action: 'approve', label: 'Liberar exame', description: 'Liberar exames digitados' },
  { action: 'edit', label: 'Correção', description: 'Corrigir resultados já digitados ou liberados' },
]

/** Permissões do módulo Apoio / Terceirização (gravadas em permissions.apoio como códigos) */
export const APOIO_PERMISSIONS: { code: string; label: string; description: string }[] = [
  { code: 'apoio.laboratorio.gerenciar', label: 'Gerenciar laboratórios de apoio', description: 'Cadastrar, editar, inativar e excluir laboratórios de apoio' },
  { code: 'apoio.catalogo.gerenciar', label: 'Manter catálogo e preços do apoio', description: 'Atualizar catálogo de referência e tabelas de preço' },
  { code: 'apoio.depara.gerenciar', label: 'Terceirizar exames / De-Para', description: 'Definir quais exames vão para o apoio e o De/Para' },
  { code: 'apoio.remessa.operar', label: 'Montar e transmitir remessas', description: 'Criar remessas, imprimir e enviar ao apoio' },
  { code: 'apoio.remessa.cancelar', label: 'Cancelar remessa no apoio', description: 'Cancelar no Pardini exames de remessa já transmitida' },
  { code: 'apoio.manual.operar', label: 'Operar o modo manual / contingência', description: 'Lançar status e resultados manualmente quando a integração falha' },
  { code: 'apoio.resultado.conferir', label: 'Conferir resultados de apoio', description: 'Conferir resultados, divergências e retificações' },
  { code: 'apoio.kanban.ver', label: 'Ver o Kanban Apoio', description: 'Acompanhar os exames terceirizados no Kanban' },
  { code: 'apoio.relatorios.ver', label: 'Ver relatórios do apoio', description: 'Relatórios de prazos, pendências e produção' },
  { code: 'apoio.financeiro.ver', label: 'Ver custos e margens', description: 'Ver custo previsto, preços e margens' },
  { code: 'apoio.bancada.trocar_cadastro', label: 'Trocar a bancada no cadastro do exame', description: 'Mudar a bancada padrão (interna/apoio) no catálogo' },
  { code: 'apoio.bancada.trocar_pontual', label: 'Trocar a bancada de um exame no pedido', description: 'Mudar a bancada só para um pedido específico' },
]

/** Permissões do WhatsApp (gravadas em permissions.whatsapp; checadas no banco por whatsapp_tem_permissao; administrador tem todas) */
export const WHATSAPP_PERMISSIONS: { code: string; label: string; description: string }[] = [
  { code: 'configuracoes.whatsapp', label: 'Configurar WhatsApp', description: 'Gerenciar números, modelos de mensagem e envio de teste' },
  { code: 'whatsapp.fila', label: 'Ver fila do WhatsApp', description: 'Visualizar a fila e o histórico de envios' },
]

/** Permissões do InovaChat (gravadas em permissions.inovachat; checadas no banco por inovachat_tem_permissao; administrador tem todas) */
export const INOVACHAT_PERMISSIONS: { code: string; label: string; description: string }[] = [
  { code: 'inovachat.visualizar', label: 'Ver o InovaChat', description: 'Ver as conversas da fila do seu setor e as suas' },
  { code: 'inovachat.responder', label: 'Responder no InovaChat', description: 'Enviar mensagens e assumir, transferir e finalizar as próprias conversas' },
  { code: 'inovachat.gerenciar', label: 'Gerenciar o InovaChat', description: 'Ver todas, atribuir, reabrir, vincular paciente e gerenciar respostas rápidas' },
]

/** Permissões do CRM (gravadas em permissions.crm; checadas no banco por crm_tem_permissao; administrador tem todas) */
export const CRM_PERMISSIONS: { code: string; label: string; description: string }[] = [
  { code: 'crm.visualizar', label: 'Ver o CRM', description: 'Ver o quadro e os leads da empresa' },
  { code: 'crm.operar', label: 'Operar o CRM', description: 'Criar leads, mover cards e editar os leads de que é responsável' },
  { code: 'crm.gerenciar', label: 'Gerenciar o CRM', description: 'Tudo, mais configurar etapas, tags e motivos e excluir leads' },
]

/** Permissões do módulo Triagem Lab (gravadas em permissions.triagem como códigos; checadas no banco por triagem_tem_permissao) */
export const TRIAGEM_PERMISSIONS: { code: string; label: string; description: string }[] = [
  { code: 'triagem.config', label: 'Configurar unidades, rotas e critérios', description: 'Papéis das unidades, condições de transporte, rotas e motivos de coleta' },
  { code: 'triagem.malote.despachar', label: 'Montar e despachar malote', description: 'Montar o malote na unidade de coleta e despachar' },
  { code: 'triagem.malote.receber', label: 'Receber malote', description: 'Registrar o recebimento do malote no laboratório' },
  { code: 'triagem.triar', label: 'Triar amostras', description: 'Conferir as amostras recebidas' },
  { code: 'triagem.rejeitar', label: 'Rejeitar amostra', description: 'Rejeitar amostra com motivo (gera recoleta)' },
  { code: 'triagem.ressalva', label: 'Aceitar com ressalva', description: 'Aceitar amostra com ressalva no laudo' },
  { code: 'triagem.aliquota', label: 'Fazer alíquota', description: 'Separar alíquotas na triagem' },
  { code: 'triagem.painel.ver', label: 'Ver painel da triagem', description: 'Acompanhar o painel da Triagem Lab' },
  { code: 'triagem.relatorios.ver', label: 'Ver relatórios da triagem', description: 'Indicadores de rejeição, trânsito e temperatura' },
]

/** Permissões de coleta (permissions.coleta; checadas no banco por coleta_tem_permissao) */
export const COLETA_PERMISSIONS: { code: string; label: string; description: string }[] = [
  { code: 'coleta.registrar', label: 'Registrar recoleta e avisar paciente', description: 'Ver recoletas da unidade, registrar a nova coleta e confirmar quem avisou o paciente' },
  { code: 'coleta.programar', label: 'Programar coleta para data futura', description: 'Definir no Detalhes do Atendimento uma data futura de coleta, com justificativa' },
  { code: 'coleta.previsao', label: 'Alterar Previsão de Entrega', description: 'Mudar a Previsão de Entrega no Cadastro de Atendimento' },
]

/** Permissões do Setor Técnico (permissions.lab; checadas no banco por lab_painel_tem_permissao / lab_relatorios_tem_permissao; administrador tem todas) */
export const LAB_PERMISSIONS: { code: string; label: string; description: string }[] = [
  { code: 'lab.painel_operacional', label: 'Painel Operacional do Laboratório', description: 'Ver TAT por bancada, pendentes com idade, urgências e críticos pendentes de notificação' },
  { code: 'lab.relatorios_gerenciais', label: 'Relatórios gerenciais do laboratório', description: 'Abas Produção, Rejeições e Resumo do Dia no Dashboard Laboratorial (com exportação e impressão)' },
]

/** Permissões da Soroteca (permissions.soroteca; checadas no banco por soroteca_tem_permissao; administrador tem todas) */
export const SOROTECA_PERMISSIONS: { code: string; label: string; description: string }[] = [
  { code: 'soroteca.ver', label: 'Ver a Soroteca', description: 'Dashboard, mapa das posições, consulta e rastreabilidade' },
  { code: 'soroteca.armazenar', label: 'Armazenar, mover e retirar', description: 'Entrada / Armazenar (inclui modo lote), mudar de posição e registrar retirada' },
  { code: 'soroteca.descartar', label: 'Descartar amostras', description: 'Registrar descarte em lote ou manual' },
  { code: 'soroteca.configurar', label: 'Configurar a Soroteca', description: 'Cadastrar equipamentos (Estrutura Física) e alterar prazos de retenção e avisos' },
]

/** Permissões do BI de Gestão Hospitalar (permissions.bi_hospitalar; checadas no banco por bi_hospitalar_tem_permissao; administrador tem todas) */
export const BI_HOSPITALAR_PERMISSIONS: { code: string; label: string; description: string }[] = [
  { code: 'bi_hospitalar.ver', label: 'Ver o BI Gestão Hospitalar', description: 'Acessar a tela e os dados da jornada do paciente' },
  { code: 'bi_hospitalar.exportar', label: 'Exportar', description: 'Exportar relatórios e dados do BI hospitalar' },
  { code: 'bi_hospitalar.configurar', label: 'Configurar', description: 'Configurar o módulo e ver a auditoria de acesso' },
]

/** Cadastro de medicamentos (permissions.farmacia; checadas no banco por farmacia_tem_permissao; administrador tem todas) */
export const FARMACIA_PERMISSIONS: { code: string; label: string; description: string }[] = [
  { code: 'farmacia.medicamentos.ver', label: 'Ver medicamentos e custos', description: 'Ver o histórico de custo do cadastro' },
  { code: 'farmacia.medicamentos.criar', label: 'Cadastrar medicamento', description: 'Incluir novo medicamento' },
  { code: 'farmacia.medicamentos.editar', label: 'Editar medicamento', description: 'Alterar dados e custo' },
  { code: 'farmacia.medicamentos.inativar', label: 'Inativar/ativar', description: 'Inativar medicamento (não pode ser excluído)' },
]

export const ACTION_LABELS: Record<PermissionAction, string> = {
  view: 'Ver',
  create: 'Criar',
  edit: 'Editar',
  delete: 'Excluir',
  export: 'Exportar',
  approve: 'Aprovar',
}
