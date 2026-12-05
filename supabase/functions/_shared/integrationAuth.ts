// Autenticação das integrações máquina-a-máquina.
// Suporta OAuth2 (Bearer <access_token>) e a API Key legada (X-API-Key).
import { avaliarCliente, carregarCliente, type Db } from './parceiroAcesso.ts'
import { signIntegrationToken, verifyIntegrationToken, tokenMatchesClient } from './partnerToken.ts'
import { checkPartnerSecurity, IP_NOT_ALLOWED, IP_NOT_ALLOWED_MESSAGE, type PartnerSecurityContext } from './partnerIp.ts'

export async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function base64url(bytes: Uint8Array) {
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const masterKey = () => {
  const runtime = globalThis as typeof globalThis & { Deno?: { env: { get: (name: string) => string | undefined } } }
  const secret = runtime.Deno?.env.get('INTEGRATION_OAUTH_SIGNING_KEY')
  if (!secret) throw new Error('INTEGRATION_OAUTH_SIGNING_KEY não configurada')
  return secret
}
export async function signAccessToken(payload: Record<string, unknown>, partner = false) {
  return signIntegrationToken(payload, masterKey(), partner)
}
export async function verifyAccessToken(token: string): Promise<Record<string, unknown> | null> {
  return (await verifyIntegrationToken(token, masterKey()))?.payload ?? null
}

export type IntegrationAuth =
  | {
      ok: true
      companyId: string
      scopes: string[]
      method: 'oauth2' | 'api_key'
      /** client_id OAuth2 do token (null na API Key) */
      clientId: string | null
      /** parceiro dono da credencial (null em credencial de equipamento ou API Key) */
      partnerId: string | null
      isSandbox?: boolean
    }
  | { ok: false; status: number; error: string; code: 'UNAUTHORIZED' | 'PARTNER_NOT_AUTHORIZED' | 'FORBIDDEN' | 'IP_NOT_ALLOWED' }

/**
 * Autentica a requisição. `requiredScope` só é exigido no fluxo OAuth2;
 * a API Key legada continua com acesso total (compatibilidade).
 */
export async function authenticateIntegration(
  req: Request,
  supabase: Db & { rpc: (fn: string, args: Record<string, unknown>) => any },
  requiredScope?: string,
  ctx?: PartnerSecurityContext,
): Promise<IntegrationAuth> {
  const authHeader = req.headers.get('Authorization') || req.headers.get('authorization')
  if (authHeader?.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim()
    const verified = await verifyIntegrationToken(token, masterKey())
    const payload = verified?.payload
    if (verified && payload) {
      // Token assinado não basta: credencial e parceiro são conferidos a cada chamada,
      // então revogar, regenerar ou desativar bloqueia na hora (sem esperar o exp).
      const clientId = String(payload.sub ?? '')
      const client = await carregarCliente(supabase, clientId, typeof payload.company_id === 'string' ? payload.company_id : undefined)
      const acesso = await avaliarCliente(supabase, client)
      if (acesso.ok === false) return { ok: false, status: acesso.status, error: acesso.message, code: acesso.code }
      if (acesso.isSandbox) {
        const path = new URL(req.url).pathname
        if (!/\/(partner-orders(?:\/[^/]+)?|list-exams-for-integration)\/?$/.test(path)) return { ok: false, status: 403, error: 'Credencial de homologação não acessa operações clínicas ou equipamentos.', code: 'FORBIDDEN' }
      }
      const security = await checkPartnerSecurity(supabase, acesso.client.company_id, acesso.partnerId, ctx?.ip ?? null)
      if (!tokenMatchesClient(verified, acesso.client.company_id, !!acesso.partnerId, security.legacyUntil)) {
        return { ok: false, status: 401, error: 'Token de acesso inválido ou expirado', code: 'UNAUTHORIZED' }
      }
      if (ctx && acesso.partnerId) {
        ctx.companyId = acesso.client.company_id
        ctx.partnerId = acesso.partnerId
        ctx.clientId = clientId
        ctx.securityCode = security.code
        if (!security.permitido) return { ok: false, status: 403, error: IP_NOT_ALLOWED_MESSAGE, code: IP_NOT_ALLOWED }
      }
      const scopes: string[] = String(payload.scope ?? '').split(' ').filter(Boolean)
      if (requiredScope && !scopes.includes(requiredScope)) {
        return { ok: false, status: 403, error: `Token sem o escopo necessário: ${requiredScope}`, code: 'FORBIDDEN' }
      }
      await supabase
        .from('integration_oauth_clients')
        .update({ last_used_at: new Date().toISOString() })
        .eq('id', acesso.client.id)
        .eq('company_id', acesso.client.company_id)
      return {
        ok: true,
        companyId: String(acesso.client.company_id),
        scopes,
        method: 'oauth2',
        clientId,
        partnerId: acesso.partnerId,
        isSandbox: acesso.isSandbox === true,
      }
    }
    // Bearer inválido só é erro se não houver API Key como alternativa
    if (!req.headers.get('X-API-Key') && !req.headers.get('x-api-key')) {
      return { ok: false, status: 401, error: 'Token de acesso inválido ou expirado', code: 'UNAUTHORIZED' }
    }
  }

  const apiKey = req.headers.get('X-API-Key') || req.headers.get('x-api-key')
  if (!apiKey) {
    return { ok: false, status: 401, error: 'Credenciais ausentes: envie Authorization: Bearer <token> ou X-API-Key', code: 'UNAUTHORIZED' }
  }

  const keyHash = await sha256Hex(apiKey.trim())
  const { data: keyRow } = await supabase
    .from('instrument_integration_keys')
    .select('id, company_id, is_active, revoked_at')
    .eq('key_hash', keyHash)
    .maybeSingle()

  if (!keyRow || !keyRow.is_active || keyRow.revoked_at) {
    return { ok: false, status: 401, error: 'Chave de integração inválida ou revogada', code: 'UNAUTHORIZED' }
  }

  await supabase
    .from('instrument_integration_keys')
    .update({ last_used_at: new Date().toISOString() })
    .eq('id', keyRow.id)

  return {
    ok: true,
    companyId: keyRow.company_id as string,
    scopes: ['exams:read', 'orders:read', 'results:write'],
    method: 'api_key',
    clientId: null,
    partnerId: null,
  }
}
