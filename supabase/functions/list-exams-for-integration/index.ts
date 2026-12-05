import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { authenticateIntegration } from '../_shared/integrationAuth.ts'
import { parametrosParaCasar } from '../_shared/laudoEscolha.ts'
import {
  codigoDeErro, consumirLimites, emSegundoPlano, gravarLog, linhaDeLog, mensagemLimite, novoContexto,
  protegerListaExames,
} from '../_shared/apiProtecao.ts'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'GET') return json({ error: 'Método não permitido' }, 405)

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  )

  // ---- 1. Autenticação: OAuth2 (Bearer) ou API Key legada ----
  const ctx = novoContexto(req, 'list-exams-for-integration')
  const auth = await authenticateIntegration(req, supabase, 'exams:read', ctx)
  if (!auth.ok) {
    const res = json({ error: auth.code, code: auth.code, message: auth.error }, auth.status)
    if (ctx.partnerId) emSegundoPlano(gravarLog(supabase, linhaDeLog(ctx, res.status, auth.code)))
    return res
  }
  if (auth.isSandbox && auth.partnerId) {
    const limite = await consumirLimites(supabase, [{ regra: 'list_exams_parceiro', chave: `hml:${auth.partnerId}` }])
    if (!limite.permitido) return json({ error: 'RATE_LIMITED', message: mensagemLimite(limite.retryAfter) }, 429)
    const url = new URL(req.url)
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1)
    const { data, error } = await supabase.from('partner_sandbox_catalogo').select('codigo,nome').eq('company_id', auth.companyId).order('codigo').range((page - 1) * 1000, page * 1000 - 1)
    const res = error ? json({ error: 'INTERNAL_ERROR' }, 500) : json({ ambiente: 'homologacao', exams: (data || []).map(e => ({ code: e.codigo, name: e.nome, parent_code: null, is_active: true })) })
    emSegundoPlano(gravarLog(supabase, linhaDeLog(ctx, res.status, await codigoDeErro(res))))
    return res
  }

  // Credencial de equipamento (ou API Key): sem log, sem limite, sem consulta extra.
  if (!protegerListaExames(auth)) return await listar(req, supabase, auth.companyId)

  // Credencial de parceiro: limite por minuto + log (gravado depois da resposta).
  Object.assign(ctx, { companyId: auth.companyId, partnerId: auth.partnerId, clientId: auth.clientId })
  let res: Response
  const limite = await consumirLimites(supabase, [{ regra: 'list_exams_parceiro', chave: auth.partnerId }])
  if (!limite.permitido) {
    res = new Response(JSON.stringify({ error: 'RATE_LIMITED', code: 'RATE_LIMITED', message: mensagemLimite(limite.retryAfter), retry_after: limite.retryAfter }), {
      status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Retry-After': String(limite.retryAfter) },
    })
  } else {
    try {
      res = await listar(req, supabase, auth.companyId)
    } catch (e) {
      console.error('[list-exams-for-integration] erro interno:', e instanceof Error ? e.message : e)
      res = json({ error: 'INTERNAL_ERROR', message: 'Erro interno ao ler o catálogo' }, 500)
    }
  }
  emSegundoPlano(gravarLog(supabase, linhaDeLog(ctx, res.status, await codigoDeErro(res))))
  return res
})

async function listar(req: Request, supabase: any, companyId: string): Promise<Response> {

  // ---- 2. Paginação opcional ----
  const url = new URL(req.url)
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1)
  const limit = Math.min(5000, Math.max(1, parseInt(url.searchParams.get('limit') || '2000', 10) || 2000))
  const from = (page - 1) * limit

  // ---- 3. Catálogo da empresa da chave ----
  const { data: exams, error } = await supabase
    .from('exams')
    .select('id, name, internal_code, tuss_code, is_active, type, default_material, selected_materials, measurement_unit, parameters, interfacing_parameters, workbench_id')
    .eq('company_id', companyId)
    .eq('is_active', true)
    // Apenas exames de Laboratório entram na integração com equipamentos;
    // exames do tipo "clinical" (ex.: Raio X) nunca são devolvidos.
    .neq('type', 'clinical')
    .order('name', { ascending: true })
    .range(from, from + limit - 1)

  if (error) {
    console.error('[list-exams-for-integration] erro ao ler exames:', error.message)
    return json({ error: 'Não foi possível ler o catálogo' }, 500)
  }

  const { data: benches } = await supabase
    .from('lab_workbenches')
    .select('id, name')
    .eq('company_id', companyId)

  const benchName = new Map((benches || []).map((b: any) => [String(b.id), b.name as string]))

  // Laudos cadastrados por exame (o equipamento informa o laudo em laudo_code)
  const { data: laudoRows } = await supabase
    .from('exam_laudos')
    .select('id, exam_id, code, name, sort_order, is_active, parameters')
    .eq('company_id', companyId)
    .order('sort_order', { ascending: true })

  const laudosByExam = new Map<string, any[]>()
  const laudoRowsByExam = new Map<string, any[]>()
  const laudoCodeById = new Map<string, string>()
  for (const l of laudoRows || []) {
    laudoCodeById.set(String((l as any).id), String((l as any).code))
    const rows = laudoRowsByExam.get(String((l as any).exam_id)) || []
    rows.push(l)
    laudoRowsByExam.set(String((l as any).exam_id), rows)
    const key = String((l as any).exam_id)
    const list = laudosByExam.get(key) || []
    list.push({
      code: (l as any).code,
      name: (l as any).name,
      order: (l as any).sort_order,
      is_active: (l as any).is_active !== false,
    })
    laudosByExam.set(key, list)
  }

  // Laudo por bancada (só para exibição no servidor do laboratório): bancada → código do laudo
  const { data: benchLaudoRows } = await supabase
    .from('exame_laudo_bancada')
    .select('exame_id, bancada_id, laudo_id, ativo')
    .eq('company_id', companyId)
    .eq('ativo', true)
  const benchLaudosByExam = new Map<string, any[]>()
  for (const b of benchLaudoRows || []) {
    const laudo = (b as any).laudo_id ? laudoCodeById.get(String((b as any).laudo_id)) : null
    if (!laudo) continue
    const key = String((b as any).exame_id)
    const list = benchLaudosByExam.get(key) || []
    list.push({ bench: benchName.get(String((b as any).bancada_id)) ?? null, laudo_code: laudo })
    benchLaudosByExam.set(key, list)
  }

  const materialOf = (e: any): string | null => {
    if (e.default_material) return String(e.default_material)
    const sel = e.selected_materials
    if (Array.isArray(sel) && sel.length) {
      const first = sel[0]
      return typeof first === 'string' ? first : (first?.name ?? null)
    }
    return null
  }

  const out: any[] = []

  for (const e of exams || []) {
    const code = String(e.internal_code || e.tuss_code || e.id)
    const sector = e.workbench_id ? benchName.get(String(e.workbench_id)) ?? null : null
    const material = materialOf(e)

    out.push({
      code,
      name: e.name,
      material,
      sector,
      is_active: e.is_active !== false,
      parent_code: null,
      parameter_order: null,
      laudos: laudosByExam.get(String(e.id)) || [],
      bench_laudos: benchLaudosByExam.get(String(e.id)) || [],
    })

    // Parâmetros do exame + dos laudos ativos, sem repetir. Ocultos também saem (hidden: true):
    // não aparecem no laudo, mas o aparelho envia valor para eles (ex.: WBCFlag, texto).
    const params = parametrosParaCasar(e.parameters, laudoRowsByExam.get(String(e.id)) || []).todos
    const mapping: any[] = Array.isArray(e.interfacing_parameters) ? e.interfacing_parameters : []

    const codigosVistos = new Set<string>()
    params
      .filter((p: any) => p)
      .forEach((p: any, idx: number) => {
        const mapped = mapping.find(
          (m: any) => String(m?.parameterName ?? '').trim().toUpperCase() === String(p?.name ?? '').trim().toUpperCase(),
        )
        const paramCode = String(
          mapped?.machineCode || p.equipCode || p.equipment_code || p.internalCode || p.internal_code || p.code || '',
        ).trim()
        if (!paramCode || paramCode === code) return
        if (codigosVistos.has(paramCode.toUpperCase())) return
        codigosVistos.add(paramCode.toUpperCase())
        out.push({
          code: paramCode,
          name: p.name ?? paramCode,
          material,
          sector,
          is_active: true,
          parent_code: code,
          parameter_order: typeof p.sortOrder === 'number' ? p.sortOrder : idx + 1,
          hidden: p.isHidden === true || p.is_hidden === true,
          // numerical → numeric; text/selection → text (o aparelho manda o texto como veio)
          result_type: String(p.type ?? 'numerical').toLowerCase() === 'numerical' ? 'numeric' : 'text',
        })
      })
  }

  return json({ exams: out })
}
