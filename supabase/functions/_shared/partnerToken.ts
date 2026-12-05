// Pure WebCrypto implementation: equipment keeps the global key; partners use a domain-separated company key.
const encoder = new TextEncoder()
const encode = (bytes: Uint8Array) => btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
const decode = (s: string) => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/') + '='.repeat((4-s.length%4)%4)), c => c.charCodeAt(0))
const COMPANY_KID = 'partner-company-v1'
const companyValid = (id: unknown): id is string => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
async function key(master: string, company?: string) {
  const root = await crypto.subtle.importKey('raw',encoder.encode(master),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
  if (!company) return root
  const derived = await crypto.subtle.sign('HMAC',root,encoder.encode(`axisinova:partner-company:v1:${company.toLowerCase()}`))
  return crypto.subtle.importKey('raw',derived,{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
}
export async function signIntegrationToken(payload: Record<string,unknown>, master: string, partner = false): Promise<string> {
  if (partner && !companyValid(payload.company_id)) throw new Error('Empresa inválida para assinatura')
  const signing = await key(master,partner ? String(payload.company_id) : undefined)
  const header = encode(encoder.encode(JSON.stringify({alg:'HS256',typ:'JWT',...(partner ? {kid:COMPANY_KID} : {})})))
  const body = encode(encoder.encode(JSON.stringify(payload)))
  const data = `${header}.${body}`
  return `${data}.${encode(new Uint8Array(await crypto.subtle.sign('HMAC',signing,encoder.encode(data))))}`
}
export async function verifyIntegrationToken(token: string, master: string, now = Date.now()): Promise<{payload: Record<string,unknown>; derived: boolean} | null> {
  try {
    if (token.length > 8192) return null
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const header = JSON.parse(new TextDecoder().decode(decode(parts[0])))
    const payload = JSON.parse(new TextDecoder().decode(decode(parts[1])))
    if (header.alg !== 'HS256' || (header.kid && header.kid !== COMPANY_KID)) return null
    const derived = header.kid === COMPANY_KID
    if (derived && !companyValid(payload.company_id)) return null
    const signing = await key(master,derived ? payload.company_id : undefined)
    if (!await crypto.subtle.verify('HMAC',signing,decode(parts[2]),encoder.encode(`${parts[0]}.${parts[1]}`))) return null
    if (payload.iss !== 'axisinova' || typeof payload.exp !== 'number' || payload.exp*1000 <= now || typeof payload.sub !== 'string' || !payload.sub) return null
    return {payload,derived}
  } catch { return null }
}
export function tokenMatchesClient(token: {payload: Record<string,unknown>; derived: boolean}, companyId: string, partner: boolean, legacyUntil: string | null, now=Date.now()) {
  if (token.payload.company_id && token.payload.company_id !== companyId) return false
  if (partner) return token.derived ? token.payload.company_id === companyId : !!legacyUntil && Date.parse(legacyUntil)>now
  return !token.derived && token.payload.company_id === companyId
}
