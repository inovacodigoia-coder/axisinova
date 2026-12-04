import { partnerFunctionsBase } from '@/lib/partnerApiDocumentation'

/** URLs públicas montadas a partir da configuração; o domínio do site não roteia as funções. */
const API_HOST = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, '') ?? ''

export function partnerApiEndpoints(baseUrl = API_HOST) {
  const functionsBase = partnerFunctionsBase(baseUrl)
  return {
    root: baseUrl.replace(/\/+$/, ''),
    functionsBase,
    tokenUrl: `${functionsBase}/oauth-token`,
    ordersUrl: `${functionsBase}/partner-orders`,
    examsUrl: `${functionsBase}/list-exams-for-integration`,
  }
}

export const PARTNER_API_ROOT = API_HOST
export const PARTNER_TOKEN_URL = partnerApiEndpoints().tokenUrl
export const PARTNER_ORDERS_URL = partnerApiEndpoints().ordersUrl
