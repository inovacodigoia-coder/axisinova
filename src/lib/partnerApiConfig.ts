import { supabase } from '@/integrations/supabase/client'
import type { PartnerApiDocumentationConfig, PartnerApiLimit } from '@/lib/partnerApiDocumentation'

const ENV_API_ROOT = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, '') ?? ''

export const DEFAULT_PARTNER_API_CONFIG: PartnerApiDocumentationConfig = {
  baseUrl: ENV_API_ROOT,
  exigirProtocolo: true,
  exigirNascimento: true,
  limites: {},
}

interface RpcConfig {
  base_url?: unknown
  exigir_protocolo?: unknown
  exigir_nascimento?: unknown
  limites?: unknown
}

export function normalizePartnerApiConfig(data: RpcConfig | null | undefined): PartnerApiDocumentationConfig {
  return {
    baseUrl: typeof data?.base_url === 'string' && data.base_url.trim() ? data.base_url.trim() : ENV_API_ROOT,
    exigirProtocolo: data?.exigir_protocolo !== false,
    exigirNascimento: data?.exigir_nascimento !== false,
    limites: (data?.limites && typeof data.limites === 'object' ? data.limites : {}) as Record<string, PartnerApiLimit>,
  }
}

/** Lê URL, chaves e limites reais no momento de gerar a documentação. */
export async function fetchPartnerApiDocumentationConfig(): Promise<PartnerApiDocumentationConfig> {
  const { data, error } = await supabase.rpc('partner_api_documentacao_config')
  if (error) throw error
  return normalizePartnerApiConfig(data as RpcConfig)
}

/** A guarda do Super Admin é conferida novamente no banco. */
export async function savePartnerApiDocumentationConfig(config: PartnerApiDocumentationConfig): Promise<void> {
  const { error } = await supabase.rpc('partner_api_configuracao_salvar', {
    _base_url: config.baseUrl,
    _exigir_protocolo: config.exigirProtocolo,
    _exigir_nascimento: config.exigirNascimento,
  })
  if (error) throw error
}
