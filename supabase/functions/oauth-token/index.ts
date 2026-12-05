import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { oauthTokenHandler } from './handler.ts'

Deno.serve((req) => {
  const url = Deno.env.get('SUPABASE_URL')
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !key) return new Response(JSON.stringify({ error: 'server_error', error_description: 'Serviço indisponível' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  return oauthTokenHandler(createClient(url, key), corsHeaders)(req)
})
