import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const migracao = (trecho: string) => {
  const f = readdirSync('drizzle/migrations').find(n => n.endsWith('.sql') && n.includes(trecho))
  if (!f) throw new Error(`migração ${trecho} não encontrada`)
  return readFileSync(`drizzle/migrations/${f}`, 'utf8')
}

let db: PGlite
const EMPRESA = '00000000-0000-4000-8000-000000000001'
const PARCEIRO = '00000000-0000-4000-8000-00000000000a'
const USUARIO = '00000000-0000-4000-8000-0000000000ff'

beforeEach(async () => {
  db = new PGlite()
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth; CREATE SCHEMA private;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
    CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql AS $$ SELECT '{}'::jsonb $$;
    CREATE FUNCTION public.get_user_company_id(_uid uuid) RETURNS uuid LANGUAGE sql AS $$ SELECT NULL::uuid $$;
    CREATE FUNCTION public.is_company_manager(_uid uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
    CREATE FUNCTION private.is_super_admin() RETURNS boolean LANGUAGE sql AS $$ SELECT coalesce(current_setting('test.super', true), 'false')::boolean $$;
    CREATE TABLE partner_orders (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL, partner_id uuid,
      protocolo_parceiro text, status text NOT NULL DEFAULT 'received', created_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE system_settings (key text PRIMARY KEY, value jsonb NOT NULL);
  `)
  await db.exec(migracao('api_parceiros_protecao'))
  await db.exec(migracao('oauth_credencial_antes_do_ip'))
  await db.exec(migracao('api_parceiros_teto_fila'))
  await db.exec(migracao('api_parceiros_protocolo_nascimento_documentacao'))
  await db.exec(migracao('api_parceiros_doc_url_texto'))
  await db.exec(`SET test.uid = '${USUARIO}'; SET test.super = 'false';`)
})
afterEach(async () => { await db.close() })

describe('Etapa 5 — configuração e limites no banco', () => {
  it('nasce com as duas obrigatoriedades ligadas e devolve os limites reais', async () => {
    await db.query(`INSERT INTO api_limites_config(regra, limite) VALUES ('partner_post_parceiro', 120) ON CONFLICT (regra) DO UPDATE SET limite = 120`)
    const r = await db.query<{ c: any }>('SELECT partner_api_documentacao_config() c')
    expect(r.rows[0].c).toMatchObject({ exigir_protocolo: true, exigir_nascimento: true })
    expect(r.rows[0].c.base_url).toMatch(/^https:\/\//)
    expect(r.rows[0].c.limites.partner_post_parceiro.limite).toBe(120)
    const pre = await db.query<{ r: any }>('SELECT api_partner_post_pre($1, $2) r', [PARCEIRO, EMPRESA])
    expect(pre.rows[0].r.configuracao).toEqual({ exigir_protocolo: true, exigir_nascimento: true })
  })

  it('somente Super Admin altera URL e chaves, sem deploy', async () => {
    await expect(db.query(`SELECT partner_api_configuracao_salvar('https://api.exemplo.com.br', false, false)`)).rejects.toThrow(/Super Admin/)
    await db.exec(`SET test.super = 'true';`)
    await db.query(`SELECT partner_api_configuracao_salvar('https://api.exemplo.com.br/', false, false)`)
    const r = await db.query<{ c: any }>('SELECT partner_api_documentacao_config() c')
    expect(r.rows[0].c).toMatchObject({ base_url: 'https://api.exemplo.com.br', exigir_protocolo: false, exigir_nascimento: false })
    const pre = await db.query<{ r: any }>('SELECT api_partner_post_pre($1, $2) r', [PARCEIRO, EMPRESA])
    expect(pre.rows[0].r.configuracao).toEqual({ exigir_protocolo: false, exigir_nascimento: false })
  })

  it('URL inválida é recusada e navegador anônimo não lê nem altera', async () => {
    await db.exec(`SET test.super = 'true';`)
    await expect(db.query(`SELECT partner_api_configuracao_salvar('http://inseguro.example', true, true)`)).rejects.toThrow(/HTTPS/)
    const r = await db.query<{ anon_doc: boolean; anon_save: boolean; auth_doc: boolean }>(`SELECT
      has_function_privilege('anon', 'public.partner_api_documentacao_config()', 'EXECUTE') anon_doc,
      has_function_privilege('anon', 'public.partner_api_configuracao_salvar(text, boolean, boolean)', 'EXECUTE') anon_save,
      has_function_privilege('authenticated', 'public.partner_api_documentacao_config()', 'EXECUTE') auth_doc`)
    expect(r.rows[0]).toEqual({ anon_doc: false, anon_save: false, auth_doc: true })
  })
})
