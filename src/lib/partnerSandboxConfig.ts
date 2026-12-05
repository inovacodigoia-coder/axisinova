import { supabase } from '@/integrations/supabase/client'
import { fetchPartnerApiDocumentationConfig } from '@/lib/partnerApiConfig'
import { generatePartnerIntegrationGuide } from '@/lib/partnerIntegrationGuide'
import type { ApiPartner } from '@/types/api-partners.types'
import type { PartnerCatalogExam } from '@/lib/partnerExamCatalog'

export interface SandboxGuideContext {
  is_sandbox: boolean
  cpfs: { cpf: string; rotulo: string; ativo: boolean }[]
  base_url: string | null
  legacy_sandbox?: boolean
  can_manage?: boolean
  catalog?: PartnerCatalogExam[]
}

// Server-side environment context; never inferred from a credential prefix.
const client = supabase as unknown as { rpc: (name: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }> }

export async function sandboxRpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await client.rpc(name, args)
  if (error) throw new Error(error.message)
  return data as T
}

export async function fetchSandboxGuideContext(companyId: string) {
  return sandboxRpc<SandboxGuideContext>('partner_homologacao_contexto', { _company_id: companyId })
}

/** Environment is determined by the server, not the credential prefix. */
export async function generatePartnerGuideForEnvironment(partner: ApiPartner, catalog: PartnerCatalogExam[], salvar = true, sandbox = false) {
  const [config, context, company] = await Promise.all([fetchPartnerApiDocumentationConfig(), fetchSandboxGuideContext(partner.companyId), supabase.from('companies').select('name').eq('id', partner.companyId).single()])
  if (company.error || !company.data?.name) throw new Error('Não foi possível identificar a empresa do guia.')
  config.companyName = company.data.name
  if (sandbox || context.legacy_sandbox) {
    if (!context.is_sandbox) throw new Error('Homologação não ativada para esta empresa.')
    const cpfs = context.cpfs.filter(c => c.ativo).map(c => c.cpf)
    if (!cpfs.length) throw new Error('Cadastre ao menos um CPF de teste ativo antes de gerar o guia.')
    config.sandbox = { cpfs, baseUrl: context.base_url || config.baseUrl }
    catalog = context.catalog || []
    const credentials = partner.sandboxCredentials?.length ? partner.sandboxCredentials : partner.credentials.filter(c => c.clientId?.startsWith('axis_cid_test_'))
    if (!credentials.some(c => !c.revokedAt && c.clientId)) throw new Error('Gere a credencial de homologação deste parceiro antes do guia.')
    partner = { ...partner, credentials }
  }
  return generatePartnerIntegrationGuide(partner, catalog, config, { salvar })
}