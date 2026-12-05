// One indexed RPC per partner, no cache; equipment returns without querying.
export interface PartnerSecurityContext {
  companyId: string | null
  partnerId: string | null
  clientId: string | null
  ip: string | null
  securityCode?: 'IP_BLOCKED' | 'IP_MONITOR' | 'IP_CHECK_ERROR' | null
}
export interface PartnerSecurity { permitido: boolean; legacyUntil: string | null; code: PartnerSecurityContext['securityCode'] }
export async function checkPartnerSecurity(
  db: { rpc: (fn: string, args: Record<string, unknown>) => any },
  companyId: string, partnerId: string | null, ip: string | null,
): Promise<PartnerSecurity> {
  if (!partnerId) return { permitido: true, legacyUntil: null, code: null }
  try {
    const { data, error } = await db.rpc('partner_api_seguranca_contexto',{_company_id:companyId,_ip:ip})
    if (error || !data) throw new Error('IP check unavailable')
    const outside = data.permitido === false
    return {
      permitido: !(outside && data.modo === 'bloquear'),
      legacyUntil: typeof data.legacy_until === 'string' ? data.legacy_until : null,
      code: outside ? (data.modo === 'bloquear' ? 'IP_BLOCKED' : data.modo === 'monitorar' ? 'IP_MONITOR' : null) : null,
    }
  } catch {
    // No database details, secrets or request data in console logs.
    console.error('[partner-ip] consulta indisponível; restrição de IP não aplicada')
    return { permitido: true, legacyUntil: null, code: 'IP_CHECK_ERROR' }
  }
}
export const IP_NOT_ALLOWED = 'IP_NOT_ALLOWED'
export const IP_NOT_ALLOWED_MESSAGE = 'IP não autorizado para a integração desta empresa. Solicite a inclusão do IP público ao laboratório.'
export const INVALID_CLIENT_BODY = { error: 'invalid_client', error_description: 'Credenciais inválidas ou revogadas' }
