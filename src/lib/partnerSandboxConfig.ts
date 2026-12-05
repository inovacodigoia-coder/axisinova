import { supabase } from '@/integrations/supabase/client'
import { fetchPartnerApiDocumentationConfig } from '@/lib/partnerApiConfig'
import { generatePartnerIntegrationGuide } from '@/lib/partnerIntegrationGuide'
import type { ApiPartner } from '@/types/api-partners.types'
import type { PartnerCatalogExam } from '@/lib/partnerExamCatalog'

export interface SandboxGuideContext {
  is_sandbox: boolean
  cpfs: { cpf: string; rotulo: string; ativo: boolean }[]
  base_url: string | null
}

// Pending Etapa 7 schema: this module is intentionally not wired into production yet.
const client = supabase as unknown as { rpc: (name: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }> }

export async function sandboxRpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await client.rpc(name, args)
  if (error) throw new Error(error.message)
  return data as T
}

export async function fetchSandboxGuideContext(companyId: string) {
  return sandboxRpc<SandboxGuideContext>('partner_sandbox_guia', { _company_id: companyId })
}

/** Wire this after schema deployment; environment is determined by the server, not the prefix. */
export async function generatePartnerGuideForEnvironment(partner: ApiPartner, catalog: PartnerCatalogExam[], salvar = true) {
  const [config, context] = await Promise.all([fetchPartnerApiDocumentationConfig(), fetchSandboxGuideContext(partner.companyId)])
  if (context.is_sandbox) {
    const cpfs = context.cpfs.filter(c => c.ativo).map(c => c.cpf)
    if (!cpfs.length) throw new Error('Cadastre ao menos um CPF de teste ativo antes de gerar o guia.')
    config.sandbox = { cpfs, baseUrl: context.base_url || config.baseUrl }
  }
  return generatePartnerIntegrationGuide(partner, catalog, config, { salvar })
}