import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, afterAll, describe, expect, it } from 'vitest'
import { generateSandboxCpfs } from '../../supabase/functions/_shared/partnerSandbox'

const S = '00000000-0000-4000-8000-000000000007'
const P = '00000000-0000-4000-8000-000000000008'
let db: PGlite
beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth; CREATE SCHEMA private;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '00000000-0000-4000-8000-0000000000ff'::uuid $$;
    CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql AS $$ SELECT coalesce(current_setting('test.role',true),'authenticated') $$;
    CREATE FUNCTION private.is_super_admin() RETURNS boolean LANGUAGE sql AS $$ SELECT coalesce(current_setting('test.super',true),'false')::boolean $$;
    CREATE FUNCTION get_user_company_id(uuid) RETURNS uuid LANGUAGE sql AS $$ SELECT '${S}'::uuid $$;
    CREATE TABLE companies(id uuid PRIMARY KEY,name text);
    CREATE TABLE api_partners(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid,archived_at timestamptz,api_authorized boolean);
    CREATE TABLE exams(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid NOT NULL,name text NOT NULL,internal_code text,type text,is_active boolean DEFAULT true,parameters jsonb,apoio_id uuid);
    CREATE TABLE patients(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid);
    CREATE TABLE attendance_orders(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid);
    CREATE TABLE system_settings(key text PRIMARY KEY,value jsonb);
    INSERT INTO companies VALUES('${S}','teste'),('${P}','produção');
    INSERT INTO exams(company_id,name,internal_code,type,parameters,apoio_id) VALUES('${P}','Hemograma','HEM','lab','{"clinico":true}','${P}'),('${P}','Glicose','GLI','lab',NULL,NULL);
    INSERT INTO system_settings VALUES('partner_api_public_base_url','"https://api.exemplo.invalid"');
  `)
  await db.exec(readFileSync('docs/etapa7-sandbox-preparacao.sql', 'utf8'))
})
afterAll(async () => { await db.close() })

describe('Etapa 7 — banco isolado, sem aplicar em empresas reais', () => {
  it('não marca nenhuma empresa automaticamente', async () => {
    const r = await db.query<{ n: number }>('select count(*)::int n from companies where is_sandbox')
    expect(r.rows[0].n).toBe(0)
  })
  it('usuário comum não marca sandbox', async () => {
    await db.exec("SET test.super='false'")
    await expect(db.query('select partner_sandbox_configurar($1,true)', [S])).rejects.toThrow(/Super Admin/)
  })
  it('administrador da empresa não marca sandbox por update direto', async () => {
    await db.exec("SET test.super='false'; SET test.role='authenticated'")
    await expect(db.query('update companies set is_sandbox=true where id=$1', [S])).rejects.toThrow(/Super Admin/)
  })
  it('Super Admin marca só o destino e registra auditoria', async () => {
    await db.exec("SET test.super='true'")
    await db.query('select partner_sandbox_configurar($1,true)', [S])
    const r = await db.query<{ id: string; is_sandbox: boolean }>('select id,is_sandbox from companies order by id')
    expect(r.rows).toEqual([{ id: S, is_sandbox: true }, { id: P, is_sandbox: false }])
    const audit = await db.query<{ n: number }>("select count(*)::int n from partner_sandbox_auditoria where acao='ambiente' and company_id=$1", [S])
    expect(audit.rows[0].n).toBe(1)
  })
  it('cadastra 20 CPFs válidos; visitante não executa nenhuma RPC nova', async () => {
    for (const [i, cpf] of generateSandboxCpfs().entries()) await db.query('select partner_sandbox_cpf_salvar($1,$2,$3)', [S, cpf, `Paciente fictício ${i + 1}`])
    const rows = await db.query<{ n: number }>('select count(*)::int n from partner_sandbox_cpfs where company_id=$1', [S])
    expect(rows.rows[0].n).toBe(20)
    const grants = await db.query<{ n: number }>(`select count(*)::int n from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='public' and p.proname like 'partner_sandbox_%' and has_function_privilege('anon',p.oid,'EXECUTE')`)
    expect(grants.rows[0].n).toBe(0)
  })
  it('CPF fora da lista recusa só sandbox; contexto exclusivo do serviço', async () => {
    await expect(db.query('select partner_sandbox_contexto($1,$2)', [S, '12345678909'])).rejects.toThrow(/serviço/)
    await db.exec("SET test.role='service_role'")
    for (const [company, allowed] of [[S, false], [P, true]] as const) {
      const r = await db.query<{ r: { cpf_permitido: boolean } }>('select partner_sandbox_contexto($1,$2) r', [company, '12345678909'])
      expect(r.rows[0].r.cpf_permitido).toBe(allowed)
    }
    await db.exec("SET test.role='authenticated'")
  })
  it('CPF adulterado é recusado e desativar preserva a entrada', async () => {
    await expect(db.query('select partner_sandbox_cpf_salvar($1,$2,$3)', [S, '00000000000', 'Inválido'])).rejects.toThrow(/inválido/)
    const cpf = generateSandboxCpfs()[0]
    await db.query('select partner_sandbox_cpf_salvar($1,$2,$3,false)', [S, cpf, 'Paciente fictício 1'])
    const rows = await db.query<{ ativo: boolean }>('select ativo from partner_sandbox_cpfs where company_id=$1 and cpf=$2', [S, cpf])
    expect(rows.rows).toEqual([{ ativo: false }])
  })
  it('copia 2 códigos/nomes, repetir copia 0; origem e dados extras preservados', async () => {
    for (const expected of [2, 0]) {
      const r = await db.query<{ n: number }>('select partner_sandbox_catalogo_copiar($1,$2) n', [P, S])
      expect(r.rows[0].n).toBe(expected)
    }
    const rows = await db.query('select name,internal_code,parameters,apoio_id from exams where company_id=$1 order by internal_code', [S])
    expect(rows.rows).toEqual([{ name: 'Glicose', internal_code: 'GLI', parameters: null, apoio_id: null }, { name: 'Hemograma', internal_code: 'HEM', parameters: null, apoio_id: null }])
    const origin = await db.query<{ n: number }>('select count(*)::int n from exams where company_id=$1', [P])
    expect(origin.rows[0].n).toBe(2)
  })
  it('não copia para produção, nem por usuário comum', async () => {
    await expect(db.query('select partner_sandbox_catalogo_copiar($1,$2)', [S, P])).rejects.toThrow(/sandbox/)
    await db.exec("SET test.super='false'")
    await expect(db.query('select partner_sandbox_catalogo_copiar($1,$2)', [P, S])).rejects.toThrow(/Super Admin/)
    await db.exec("SET test.super='true'")
  })
  it('bloqueia paciente e atendimento sandbox no servidor; produção continua', async () => {
    for (const table of ['patients', 'attendance_orders']) {
      await expect(db.query(`insert into ${table}(company_id) values($1)`, [S])).rejects.toThrow(/Homologação/)
      await db.query(`insert into ${table}(company_id) values($1)`, [P])
      const rows = await db.query<{ n: number }>(`select count(*)::int n from ${table} where company_id=$1`, [S])
      expect(rows.rows[0].n).toBe(0)
    }
  })
  it('URL da homologação herda produção sem alterar a URL de produção', async () => {
    const initial = await db.query<{ r: { base_url: string; is_sandbox: boolean } }>('select partner_sandbox_guia($1) r', [S])
    expect(initial.rows[0].r).toMatchObject({ base_url: 'https://api.exemplo.invalid', is_sandbox: true })
    await db.query('select partner_sandbox_url_salvar($1,$2)', [S, 'https://sandbox.exemplo.invalid/'])
    const production = await db.query<{ value: string }>("select value#>>'{}' value from system_settings where key='partner_api_public_base_url'")
    expect(production.rows[0].value).toBe('https://api.exemplo.invalid')
    await expect(db.query('select partner_sandbox_url_salvar($1,$2)', [S, 'http://inseguro.invalid'])).rejects.toThrow(/HTTPS/)
  })
  it('reversão exige desautorizar parceiros antes de trocar ambiente', async () => {
    await db.query('insert into api_partners(company_id,api_authorized) values($1,true)', [S])
    await expect(db.query('select partner_sandbox_configurar($1,false)', [S])).rejects.toThrow(/Desautorize/)
  })
})