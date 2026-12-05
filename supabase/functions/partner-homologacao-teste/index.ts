import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3'
import { runSandboxChecks } from '../_shared/partnerSandboxChecks.ts'

const schema = z.object({ partner_id: z.string().uuid(), secret: z.string().min(20).max(256), exam_code: z.string().min(1).max(64) }).strict()
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405)
  const url = Deno.env.get('SUPABASE_URL')
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  if (!url || !service || !anonKey) return json({ error: 'Serviço indisponível.' }, 500)
  const authorization = req.headers.get('Authorization') || ''
  if (!authorization.startsWith('Bearer ')) return json({ error: 'Sessão inválida.' }, 401)
  const userDb = createClient(url, anonKey, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false } })
  const { data: auth } = await userDb.auth.getUser()
  if (!auth.user) return json({ error: 'Sessão inválida.' }, 401)
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return json({ error: 'Informe parceiro, exame e segredo de homologação válidos.' }, 400)
  const db = createClient(url, service, { auth: { persistSession: false } })
  const { data: profile } = await db.from('profiles').select('company_id,is_active').eq('id', auth.user.id).maybeSingle()
  if (!profile?.company_id || profile.is_active === false) return json({ error: 'Acesso sem empresa ativa.' }, 403)
  const companyId = profile.company_id
  const { data: context, error: contextError } = await userDb.rpc('partner_homologacao_contexto', { _company_id: companyId })
  if (contextError || !context?.can_manage || !context?.is_sandbox) return json({ error: 'Homologação não ativada ou acesso sem permissão administrativa.' }, 403)
  const { data: partner } = await db.from('api_partners').select('company_id,status,sandbox_authorized,archived_at').eq('id', parsed.data.partner_id).eq('company_id', companyId).maybeSingle()
  const { data: client } = await db.from('integration_oauth_clients').select('client_id').eq('company_id', companyId).eq('partner_id', parsed.data.partner_id).eq('is_sandbox', true).eq('is_active', true).is('revoked_at', null).order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (!partner || !client) return json({ error: 'Gere a credencial de homologação para um parceiro autorizado.' }, 400)
  const protocol = `HML-${crypto.randomUUID()}`
  try {
    const checks = await runSandboxChecks({ companyId, context, partner: { companyId, status: partner.status, apiAuthorized: partner.sandbox_authorized, archivedAt: partner.archived_at, credentials: [{ clientId: client.client_id }] }, secret: parsed.data.secret, examCode: parsed.data.exam_code, protocol, transport: (endpoint, init) => fetch(`${url}/functions/v1/${endpoint}`, { ...init, signal: AbortSignal.timeout(15000) }) })
    const approved = checks.length === 6 && checks.every(c => c.ok)
    const { data: saved, error } = await db.from('partner_sandbox_runs').insert({ company_id: companyId, partner_id: parsed.data.partner_id, usuario_id: auth.user.id, protocolo_parceiro: protocol, checks, aprovado: approved }).select('id').single()
    if (error) return json({ error: 'Teste executado, mas não foi possível salvar o resultado. Consulte os pedidos antes de repetir.', checks, protocolo_parceiro: protocol }, 500)
    return json({ id: saved.id, checks, aprovado: approved, protocolo_parceiro: protocol })
  } catch { return json({ error: 'Não foi possível iniciar o teste. Confira a credencial de homologação.' }, 400) }
})