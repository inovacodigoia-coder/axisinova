import { jsPDF } from 'jspdf'
import type { ApiPartner } from '@/types/api-partners.types'
import { PARTNER_TYPE_LABEL } from '@/types/api-partners.types'
import { PARTNER_CODE_WARNING, exampleExamCodes, type PartnerCatalogExam } from '@/lib/partnerExamCatalog'
import { buildPartnerApiDocumentation, type PartnerApiDocumentationConfig } from '@/lib/partnerApiDocumentation'
import { fetchPartnerApiDocumentationConfig } from '@/lib/partnerApiConfig'

const PURPLE: [number, number, number] = [123, 47, 247]
const CYAN: [number, number, number] = [0, 212, 255]
const SLATE: [number, number, number] = [30, 41, 59]
const TEXT: [number, number, number] = [40, 46, 58]
const MUTED: [number, number, number] = [110, 118, 133]

export function canGeneratePartnerGuide(partner: ApiPartner): boolean {
  return partner.credentials.some(c => !c.revokedAt && !!c.clientId)
}

function slug(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

export async function generatePartnerIntegrationGuide(
  partner: ApiPartner,
  catalog: PartnerCatalogExam[] = [],
  runtimeConfig?: PartnerApiDocumentationConfig,
  options: { salvar?: boolean } = {},
) {
  const config = runtimeConfig ?? await fetchPartnerApiDocumentationConfig()
  const content = buildPartnerApiDocumentation(config)
  const [ex1, ex2] = exampleExamCodes(catalog)
  const trocar = (text: string, de: string, para: string) => text.split(de).join(para)
  const exemplo = (text: string) => trocar(
    trocar(
      trocar(trocar(text, 'VDRL', ex1.code), 'Pesquisa de Sífilis', ex1.name),
      'Fator Reumatoide',
      ex2.name,
    ),
    'FR',
    ex2.code,
  )

  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const M = 44
  const CW = W - M * 2
  let y = 0
  const clientId = partner.credentials.find(c => !c.revokedAt)?.clientId ?? '—'

  const footer = () => {
    doc.setFontSize(8).setFont('helvetica', 'normal').setTextColor(...MUTED)
    doc.text(`Axis Inova — Guia de Integração API v${content.versao}`, M, H - 24)
    doc.text(`Página ${doc.getNumberOfPages()}`, W - M, H - 24, { align: 'right' })
  }
  const newPage = () => { footer(); doc.addPage(); y = M }
  const ensure = (need: number) => { if (y + need > H - 48) newPage() }
  const h1 = (text: string) => {
    ensure(46); y += 10
    doc.setFont('helvetica', 'bold').setFontSize(14).setTextColor(...PURPLE)
    doc.text(text, M, y); y += 6
    doc.setDrawColor(...CYAN).setLineWidth(2).line(M, y, M + 60, y); y += 16
  }
  const h2 = (text: string) => {
    ensure(30); doc.setFont('helvetica', 'bold').setFontSize(10.5).setTextColor(...SLATE)
    doc.text(text, M, y); y += 14
  }
  const p = (text: string) => {
    doc.setFont('helvetica', 'normal').setFontSize(9.5).setTextColor(...TEXT)
    for (const line of doc.splitTextToSize(text, CW) as string[]) {
      ensure(13); doc.text(line, M, y); y += 13
    }
    y += 4
  }
  const bullets = (items: string[]) => {
    doc.setFont('helvetica', 'normal').setFontSize(9.5)
    for (const item of items) {
      const lines = doc.splitTextToSize(item, CW - 16) as string[]
      lines.forEach((line, i) => {
        ensure(13); doc.setTextColor(...TEXT)
        doc.text(`${i === 0 ? '• ' : '  '}${line}`, M, y); y += 13
      })
    }
    y += 4
  }
  const code = (text: string) => {
    doc.setFont('courier', 'normal').setFontSize(8)
    const lineH = 10
    const padding = 9
    const lines = text.split('\n').flatMap(line =>
      line ? doc.splitTextToSize(line, CW - padding * 2) as string[] : [''],
    )
    let idx = 0
    while (idx < lines.length) {
      let fit = Math.max(1, Math.floor((H - 48 - y - padding * 2) / lineH))
      if (fit < 3) { newPage(); fit = Math.floor((H - 48 - y - padding * 2) / lineH) }
      const chunk = lines.slice(idx, idx + fit)
      const boxH = chunk.length * lineH + padding * 2
      doc.setFillColor(...SLATE).roundedRect(M, y, CW, boxH, 4, 4, 'F').setTextColor(226, 232, 240)
      chunk.forEach((line, i) => doc.text(line, M + padding, y + padding + 7 + i * lineH))
      y += boxH + 10; idx += fit
      if (idx < lines.length) newPage()
    }
    doc.setFont('helvetica', 'normal')
  }
  const table = (headers: string[], rows: string[][], widths: number[]) => {
    const colW = widths.map(w => (w / widths.reduce((a, b) => a + b, 0)) * CW)
    const drawHeader = () => {
      ensure(36); doc.setFillColor(...PURPLE).rect(M, y, CW, 18, 'F')
      doc.setFont('helvetica', 'bold').setFontSize(8).setTextColor(255, 255, 255)
      let x = M + 5; headers.forEach((hd, i) => { doc.text(hd, x, y + 12); x += colW[i] }); y += 18
    }
    drawHeader(); doc.setFont('helvetica', 'normal')
    rows.forEach((row, ri) => {
      const cells = row.map((cell, i) => doc.splitTextToSize(cell, colW[i] - 10) as string[])
      const h = Math.max(18, Math.max(...cells.map(l => l.length)) * 10 + 7)
      if (y + h > H - 48) { newPage(); drawHeader(); doc.setFont('helvetica', 'normal') }
      if (ri % 2 === 0) doc.setFillColor(244, 247, 250).rect(M, y, CW, h, 'F')
      doc.setFontSize(7.8).setTextColor(...TEXT)
      let x = M + 5
      cells.forEach((lines, i) => { lines.forEach((line, li) => doc.text(line, x, y + 11 + li * 10)); x += colW[i] })
      y += h
    })
    y += 10
  }

  doc.setFillColor(...PURPLE).rect(0, 0, W, 190, 'F')
  doc.setFillColor(...CYAN).rect(0, 186, W, 4, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(26).setTextColor(255, 255, 255).text('Axis Inova', M, 82)
  doc.setFontSize(15).setFont('helvetica', 'normal').text('Guia de Integração via API', M, 110)
  doc.setFontSize(9).text(`Versão ${content.versao} · conteúdo atualizado em ${content.atualizadoEm}`, M, 136)
  doc.text('Documento gerado automaticamente para o parceiro identificado abaixo.', M, 154)
  y = 230
  if (config.sandbox) {
    doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(...PURPLE)
    doc.text('AMBIENTE DE HOMOLOGAÇÃO — SOMENTE DADOS FICTÍCIOS', M, y)
    y += 28
  }
  doc.setFont('helvetica', 'bold').setFontSize(16).setTextColor(...SLATE).text(partner.name, M, y); y += 25
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...TEXT)
  doc.text(`Documento: ${partner.document}`, M, y); y += 17
  doc.text(`Tipo de parceiro: ${PARTNER_TYPE_LABEL[partner.type]}`, M, y); y += 17
  p(`Empresa: ${config.companyName || 'Laboratório responsável pela credencial'}`)
  if (partner.contactName) { doc.text(`Contato: ${partner.contactName} — ${partner.contactEmail}`, M, y); y += 17 }
  doc.text(`Gerado em ${new Date().toLocaleString('pt-BR')}`, M, y)
  newPage()

  h1('1. Visão geral e fluxo')
  p(config.sandbox ? 'O parceiro envia pedidos fictícios para validar a integração. Os pedidos permanecem na fila de homologação e não criam pacientes ou atendimentos clínicos, nem alimentam o laboratório de apoio.' : 'O parceiro envia pedidos com paciente e exames em JSON. O Axis Inova valida tudo e coloca o pedido na fila Pedidos Recebidos. Paciente e atendimento só são criados depois da autorização da equipe do laboratório.')
  bullets(['Obter token OAuth2.', 'Enviar POST com protocolo único, paciente e exames.', 'Guardar o protocolo_parceiro e consultar o andamento por ele.', config.sandbox ? 'Pedidos ficam somente na homologação, sem atendimento clínico.' : 'Aguardar autorização interna enquanto o status for AGUARDANDO_AUTORIZACAO.'])

  h1('2. Autenticação OAuth2')
  h2('Identificação da empresa')
  p(`Empresa: ${config.companyName || 'Laboratório responsável pela credencial'}`)
  bullets(content.identificacaoEmpresa)
  h2('POST — URL completa')
  code(content.tokenUrl)
  h2('Seu client_id')
  code(clientId)
  p('O client_secret não aparece neste documento. Ele é exibido uma única vez; em caso de perda ou vazamento, solicite regeneração.')
  code(`POST ${content.tokenUrl}\nContent-Type: application/json\n\n{\n  "grant_type": "client_credentials",\n  "client_id": "${clientId}",\n  "client_secret": "••••••••••••••••"\n}`)
  code(`{\n  "access_token": "eyJhbGciOi...",\n  "token_type": "Bearer",\n  "expires_in": 3600\n}`)

  h1('3. Criar pedido')
  h2('POST — URL completa e autenticação')
  code(`POST ${content.ordersUrl}\nAuthorization: Bearer {token}\nContent-Type: application/json`)
  h2('Campos e obrigatoriedades')
  bullets([
    'paciente.nome e paciente.cpf (CPF válido).',
    `paciente.data_nascimento: ${content.campos.nascimento.description}`,
    `protocolo_parceiro: ${content.campos.protocolo.description}`,
    'exames: pelo menos um item { codigo }, sem códigos repetidos.',
  ])
  if (config.sandbox) bullets(content.regrasHomologacao)
  h2('Exemplo de requisição')
  code(exemplo(content.createRequestExample))
  h2('Resposta real de sucesso — 202')
  code(exemplo(content.createResponseExample))

  h1('4. Consultar status')
  p('A consulta usa somente o protocolo_parceiro original e nunca devolve dados do paciente. O protocolo interno não é aceito na busca.')
  code(`GET ${content.ordersUrl}/${content.protocolo}\nAuthorization: Bearer {token}`)
  h2('Aguardando autorização')
  p(config.sandbox ? 'O pedido fictício fica na fila exclusiva de homologação. Não há autorização clínica nem criação de atendimento; o protocolo interno permanece null.' : 'Não reenvie o pedido. Aguarde a equipe autorizar; o protocolo interno permanece null.')
  code(exemplo(content.statusPendingExample))
  h2('Depois da liberação')
  if (config.sandbox) p('A homologação não libera atendimento real. O protocolo interno permanece vazio.')
  else code(exemplo(content.statusReleasedExample))
  p('Referência inválida responde 400 INVALID_REFERENCE. Protocolo inexistente ou de outro parceiro responde 404 ORDER_NOT_FOUND.')

  h1('5. Lista de exames')
  code(`GET ${content.examsUrl}\nAuthorization: Bearer {token}`)
  p('Use o código interno do catálogo, nunca TUSS/ANS. A resposta pode incluir exames e parâmetros; parent_code identifica um parâmetro filho.')
  code(content.examListResponseExample)

  h1('6. Erros e o que fazer')
  table(['HTTP', 'Código', 'Significado', 'Ação'], content.errors.filter(e => config.sandbox || !e.codigo.startsWith('SANDBOX_')).map(e => [e.http, e.codigo, e.significado, e.acao]), config.sandbox ? [9, 30, 31, 30] : [9, 22, 34, 35])
  h2('Exemplos atuais')
  code(content.errorExamples.examNotFound)
  code(content.errorExamples.duplicateExam)
  code(content.errorExamples.duplicateOrder)
  p('Em RATE_LIMITED, inclusive no bloqueio genérico por muitas tentativas, a resposta usa RATE_LIMITED e o cabeçalho Retry-After informa a espera em segundos.')
  code(content.errorExamples.rateLimited)

  h1('7. Limites reais deste ambiente')
  bullets(content.limitesTexto)

  h1('8. Catálogo de exames desta empresa')
  if (catalog.length) table(['Nome', 'Código', 'Bancada'], catalog.map(e => [e.name, e.code, e.workbench]), [48, 22, 30])
  else p('Nenhum exame ativo cadastrado no momento da geração.')
  p(`ATENÇÃO: ${PARTNER_CODE_WARNING}`)

  h1('9. Restrição de IP')
  bullets(content.restricaoIp)

  h1('10. Boas práticas e suporte')
  bullets(content.boasPraticas)
  if (config.sandbox) {
    h1('11. CPFs autorizados para homologação')
    p('Use somente os CPFs abaixo e nomes, datas e demais informações fictícias. Os dígitos verificadores válidos não garantem que um número não pertença a uma pessoa real. Nunca envie dados reais de paciente.')
    table(['Paciente fictício', 'CPF de teste'], config.sandbox.cpfs.map((cpf, i) => [String(i + 1).padStart(2, '0'), cpf]), [35, 65])
  }
  footer()
  if (options.salvar !== false) doc.save(`Guia-${config.sandbox ? 'Homologacao' : 'Integracao'}-API-${slug(partner.name)}.pdf`)
  return doc
}
