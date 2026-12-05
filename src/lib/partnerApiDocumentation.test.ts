import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { generatePartnerIntegrationGuide } from '@/lib/partnerIntegrationGuide'
import { buildApiGroups } from '@/data/apiDocs'
import type { ApiPartner } from '@/types/api-partners.types'
import { buildPartnerApiDocumentation, PARTNER_API_ERRORS } from '@/lib/partnerApiDocumentation'
import { partnerApiDocEndpoints } from '@/data/partnerApiDocs'
import type { PartnerApiDocumentationConfig } from '@/lib/partnerApiDocumentation'

const config: PartnerApiDocumentationConfig = {
  baseUrl: 'https://api.exemplo.com.br/',
  exigirProtocolo: true,
  exigirNascimento: true,
  limites: {
    partner_post_parceiro: { limite: 77, janela_segundos: 60 },
    fila_pendentes_parceiro: { limite: 321, janela_segundos: 60 },
  },
}

describe('Etapa 5 — fonte única do PDF e /docs', () => {
  it('monta todos os endereços pela URL configurada e muda ao trocar a base', () => {
    const doc = buildPartnerApiDocumentation(config)
    expect(doc.tokenUrl).toBe('https://api.exemplo.com.br/functions/v1/oauth-token')
    expect(doc.ordersUrl).toBe('https://api.exemplo.com.br/functions/v1/partner-orders')
    expect(doc.examsUrl).toBe('https://api.exemplo.com.br/functions/v1/list-exams-for-integration')
    const outros = buildPartnerApiDocumentation({ ...config, baseUrl: 'https://nova.exemplo.com.br' })
    expect(outros.ordersUrl).toContain('https://nova.exemplo.com.br/')
    expect(outros.ordersUrl).not.toContain('api.exemplo.com.br')
    expect(partnerApiDocEndpoints(outros).every(ep => ep.baseUrl === outros.functionsBase)).toBe(true)
    const grupo = buildApiGroups({ ...config, baseUrl: 'https://docs.exemplo.com.br' }).find(g => g.tag === 'parceiros')
    expect(grupo?.endpoints.every(ep => ep.baseUrl === 'https://docs.exemplo.com.br/functions/v1')).toBe(true)
  })

  it('gera o PDF com a URL, os códigos e os exemplos da mesma fonte', async () => {
    const partner: ApiPartner = {
      id: 'p1', companyId: 'c1', type: 'hospital', name: 'Parceiro Fictício', document: '00000000000000',
      contactEmail: 'teste@example.invalid', lastSyncAt: null,
      authMethod: 'oauth2', apiAuthorized: true, status: 'active',
      credentials: [{ method: 'oauth2', clientId: 'axis_cid_teste', masked: 'axis••••teste', createdAt: '2026-12-04', revokedAt: null }],
      createdAt: '2026-12-04', archivedAt: null,
    }
    const pdf = await generatePartnerIntegrationGuide(partner, [{ code: 'TESTE1', name: 'Exame Fictício', workbench: 'Teste' }], config, { salvar: false })
    const texto = (pdf.internal.pages as unknown as string[][]).flat().join('\n')
    expect(pdf.getNumberOfPages()).toBeGreaterThan(1)
    expect(texto).toContain('https://api.exemplo.com.br/functions/v1/partner-orders')
    expect(texto).toContain('DUPLICATE_EXAM_CODE')
    expect(texto).toContain('77/minuto por parceiro')
  })

  it('usa limites lidos da configuração e documenta campos, reenvio e lista reais', () => {
    const doc = buildPartnerApiDocumentation(config)
    expect(doc.limitesTexto.join(' ')).toContain('77/minuto por parceiro')
    expect(doc.limitesTexto.join(' ')).toContain('321 pedidos por parceiro')
    expect(doc.createRequestExample).toContain('"protocolo_parceiro"')
    expect(doc.createRequestExample).toContain('"data_nascimento"')
    expect(doc.errorExamples.duplicateOrder).toContain('"pedido_id"')
    expect(doc.errorExamples.duplicateOrder).toContain('"situacao"')
    expect(doc.errorExamples.duplicateOrder).not.toContain('"paciente"')
    expect(doc.examListResponseExample).toContain('"code"')
    expect(doc.examListResponseExample).toContain('"name"')
    expect(doc.versao).toBe('5.3')
    expect(doc.atualizadoEm).toBe('2026-12-05')
  })

  it('contém todos os códigos exigidos, inclusive Retry-After e bloqueio genérico', () => {
    const codigos = new Set(PARTNER_API_ERRORS.map(e => e.codigo))
    for (const codigo of [
      'UNAUTHORIZED', 'PARTNER_NOT_AUTHORIZED', 'MISSING_FIELD', 'VALIDATION_ERROR', 'INVALID_CPF',
      'INVALID_PROTOCOL', 'INVALID_REFERENCE', 'EXAM_CODE_NOT_FOUND', 'DUPLICATE_EXAM_CODE',
      'TOO_MANY_EXAMS', 'DUPLICATE_ORDER', 'PAYLOAD_TOO_LARGE', 'RATE_LIMITED', 'QUEUE_FULL', 'SANDBOX_NAME_NOT_ALLOWED',
    ]) expect(codigos).toContain(codigo)
    expect(PARTNER_API_ERRORS.find(e => e.codigo === 'RATE_LIMITED')?.acao).toContain('Retry-After')
  })
})

describe('Etapa 5 — consistência entre funções e documentação', () => {
  const arquivos = [
    'supabase/functions/partner-orders/index.ts',
    'supabase/functions/oauth-token/index.ts',
    'supabase/functions/oauth-token/handler.ts',
    'supabase/functions/list-exams-for-integration/index.ts',
    'supabase/functions/_shared/pedidoParceiroValidacao.ts',
    'supabase/functions/_shared/parceiroAcesso.ts',
    'supabase/functions/_shared/integrationAuth.ts',
    'supabase/functions/_shared/apiProtecao.ts',
    'supabase/functions/_shared/partnerIp.ts',
    'supabase/functions/_shared/partnerSandbox.ts',
    'supabase/functions/_shared/partnerHomologacaoOrders.ts',
  ]
  const fontes = arquivos.map(f => readFileSync(f, 'utf8')).join('\n')
  const documentados = new Set(PARTNER_API_ERRORS.map(e => e.codigo))

  it('todo código documentado existe no código das funções', () => {
    for (const codigo of documentados) expect(fontes, codigo).toContain(`'${codigo}'`)
  })

  it('todo código de erro público usado pelas funções está documentado', () => {
    const usados = new Set<string>()
    for (const match of fontes.matchAll(/\b(?:err|error|oauthError)\(\s*'([A-Za-z_]+)'/g)) usados.add(match[1])
    for (const match of fontes.matchAll(/\b(?:error|code):\s*'([A-Za-z_]+)'/g)) usados.add(match[1])
    // Códigos exclusivos do registro interno, nunca retornados como erro público.
    for (const code of ['BLOCK_BYPASSED_VALID_CREDENTIAL', 'IP_CHECK_ERROR', 'IP_BLOCKED', 'IP_MONITOR', 'LOCKED']) usados.delete(code)
    expect([...usados].sort()).toEqual([...usados].filter(c => documentados.has(c)).sort())
  })
})

// Rules, not layout/copy snapshots: the two documents consume these exact effective values.
describe('Etapa 6A — configuração publicada nos dois documentos', () => {
  it.each([[false,true],[true,false],[false,false]])('obrigatoriedades independentes: protocolo %s, nascimento %s', async (protocolo,nascimento) => {
    const doc = buildPartnerApiDocumentation({...config,exigirProtocolo:protocolo,exigirNascimento:nascimento})
    const create = partnerApiDocEndpoints(doc).find(e=>e.id==='fn-partner-orders-create')
    expect(create?.params?.find(p=>p.name==='protocolo_parceiro')?.required).toBe(protocolo)
    expect(create?.params?.find(p=>p.name==='paciente.data_nascimento')?.required).toBe(nascimento)
    expect(doc.campos.protocolo.required).toBe(protocolo)
    expect(doc.campos.nascimento.required).toBe(nascimento)
  })
  it('publica limites de uso normal, sem parâmetros internos do bloqueio', () => {
    const doc=buildPartnerApiDocumentation({...config,limites:{partner_post_parceiro:{limite:77,janela_segundos:120},oauth_falhas_par:{limite:8,janela_segundos:300,bloqueio_segundos:1800},oauth_falhas_ip:{limite:40,janela_segundos:600,bloqueio_segundos:3600}}})
    expect(doc.limitesTexto.join(' ')).toContain('77/2 minutos')
    expect(doc.limitesTexto.join(' ')).not.toContain('8 falhas')
    expect(doc.limitesTexto.join(' ')).not.toContain('40 falhas')
    expect(doc.limitesTexto.join(' ')).toContain('Bloqueio temporário após tentativas inválidas repetidas, com Retry-After.')
    expect(doc.errors.find(e=>e.codigo==='IP_NOT_ALLOWED')?.http).toBe('403')
  })
})
