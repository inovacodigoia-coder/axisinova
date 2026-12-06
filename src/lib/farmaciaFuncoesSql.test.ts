import { beforeAll, afterAll, beforeEach, afterEach, describe, it, expect } from 'vitest'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'

const company = '00000000-0000-4000-8000-000000000001'
const other = '00000000-0000-4000-8000-000000000002'
const uid = '00000000-0000-4000-8000-000000000011'
const codes = [
  'farmacia_multi.farmacias.ver', 'farmacia_multi.farmacias.criar', 'farmacia_multi.farmacias.editar', 'farmacia_multi.farmacias.inativar',
  'farmacia_multi.usuarios.gerenciar', 'farmacia_multi.estoque.ver', 'farmacia_multi.estoque.ajustar', 'farmacia_multi.estoque.outras',
  'farmacia_multi.catalogo.ver', 'farmacia_multi.solicitacoes.criar', 'farmacia_multi.solicitacoes.ver', 'farmacia_multi.solicitacoes.aprovar',
  'farmacia_multi.solicitacoes.recusar', 'farmacia_multi.envio.criar', 'farmacia_multi.movimentos.ver', 'farmacia_multi.movimentos.registrar',
  'farmacia_multi.alertas.ver', 'farmacia_multi.alertas.configurar', 'farmacia_multi.bi.ver', 'farmacia_multi.bi.exportar', 'farmacia_multi.ativa.alternar',
]
let db: PGlite
const scalar = async <T,>(sql: string, args: unknown[] = []) => (await db.query<{ v: T }>(sql, args)).rows[0]?.v
const login = async (superAdmin = false) => db.exec(`RESET ROLE; SET test.uid='${uid}'; SET test.company='${company}'; SET test.super='${superAdmin}';`)
const list = (c = company) => scalar<{gerenciar: boolean; funcoes: {codigo: string; ativo: boolean}[]}>('select farmacia_funcoes_listar($1) v', [c])
const activate = (code = codes[0], active: boolean | null = true, c = company) => db.query('select farmacia_funcao_definir($1,$2,$3)', [c, code, active])
const allowed = (code = codes[0]) => scalar<boolean>('select farmacia_multi_tem_permissao($1) v', [code])

describe('Etapa 2 — funções multi-farmácia no PostgreSQL isolado', () => {
  beforeAll(async () => {
    db = new PGlite()
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth; CREATE SCHEMA private;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT nullif(current_setting('test.uid',true),'')::uuid$$;
      CREATE FUNCTION get_user_company_id(uuid) RETURNS uuid LANGUAGE sql AS $$SELECT current_setting('test.company')::uuid$$;
      CREATE FUNCTION private.is_super_admin() RETURNS boolean LANGUAGE sql AS $$SELECT current_setting('test.super',true)='true'$$;
      GRANT USAGE ON SCHEMA auth,private TO authenticated;
      CREATE TABLE companies(id uuid primary key);
      CREATE TABLE profiles(id uuid primary key,company_id uuid,is_active boolean);
      CREATE TABLE access_profiles(id text primary key,company_id uuid,is_active boolean,permissions jsonb);
      CREATE TABLE company_sectors(id text primary key,company_id uuid,is_active boolean,allowed_profile_ids text[]);
      CREATE TABLE sector_users(user_id uuid,sector_id text,company_id uuid);
      CREATE TABLE apoio_auditoria(id uuid default gen_random_uuid(), company_id uuid,antes jsonb,depois jsonb,usuario_id uuid);
      CREATE FUNCTION apoio_auditar() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN INSERT INTO apoio_auditoria(company_id,antes,depois,usuario_id) VALUES(NEW.company_id,CASE WHEN TG_OP='UPDATE' THEN to_jsonb(OLD) END,to_jsonb(NEW),auth.uid()); RETURN NEW; END$$;
      INSERT INTO companies VALUES('${company}'),('${other}');
      INSERT INTO profiles VALUES('${uid}','${company}',true);
      INSERT INTO access_profiles VALUES('ti','${company}',true,'{"settings":["view","create","edit","delete"],"pharmacy":["view","create","edit","approve"]}');
      INSERT INTO company_sectors VALUES('ti','${company}',true,ARRAY['ti']);
      INSERT INTO sector_users VALUES('${uid}','ti','${company}');`)
    await login(true)
    await db.exec(readFileSync('drizzle/migrations/0239_multi_farmacia_funcoes_inativas.sql', 'utf8'))
  }, 30000)
  afterAll(async () => { await db.close() })
  beforeEach(async () => { await db.exec('BEGIN'); await login() })
  afterEach(async () => { await db.exec('ROLLBACK; RESET ROLE') })

  it('cadastra exatamente as 21 funções especificadas', async () => {
    await login(true)
    expect((await list())?.funcoes.map(f => f.codigo)).toEqual(codes)
  })
  it.each(codes)('%s nasce inativa e bloqueia chamada direta mesmo marcada no perfil', async code => {
    await db.query('update access_profiles set permissions=jsonb_set(permissions,\'{farmacia_multi}\',$1)', [JSON.stringify([code])])
    expect(await allowed(code)).toBe(false)
    await expect(db.query('select farmacia_multi_exigir($1)', [code])).rejects.toThrow(/Função inativa/)
  })
  it('usuário comum não vê funções inativas', async () => { expect((await list())?.funcoes).toEqual([]) })
  it('Super Admin vê todas como inativas', async () => { await login(true); expect((await list())?.funcoes.filter(f => !f.ativo)).toHaveLength(21) })
  it('preserva permissões anteriores e não marca nada novo no perfil', async () => {
    expect(await scalar('select permissions v from access_profiles')).toEqual({settings:['view','create','edit','delete'],pharmacy:['view','create','edit','approve']})
  })
  it('ativação mostra uma função e desativação a oculta', async () => {
    await login(true); await activate(); await login()
    expect((await list())?.funcoes).toEqual([{codigo: codes[0],nome:'Ver farmácias de Unidade',acao:'view',ativo:true}])
    await login(true); await activate(codes[0],false); await login()
    expect((await list())?.funcoes).toEqual([])
  })
  it('ativar não concede permissão nem a um administrador legado', async () => { await login(true); await activate(); await login(); expect(await allowed()).toBe(false) })
  it('função ativa com permissão explícita libera a guarda', async () => {
    await login(true); await activate(); await login()
    await db.query('update access_profiles set permissions=jsonb_set(permissions,\'{farmacia_multi}\',$1)', [JSON.stringify([codes[0]])])
    expect(await allowed()).toBe(true)
    await expect(db.query('select farmacia_multi_exigir($1)', [codes[0]])).resolves.toBeDefined()
  })
  it('desativar bloqueia novamente mesmo mantendo permissão marcada', async () => {
    await login(true); await activate()
    await db.query('update access_profiles set permissions=jsonb_set(permissions,\'{farmacia_multi}\',$1)', [JSON.stringify([codes[0]])])
    expect(await allowed()).toBe(true)
    await activate(codes[0], false)
    expect(await allowed()).toBe(false)
  })
  it('ativação é isolada por empresa', async () => { await login(true); await activate(codes[0],true,other); await login(); expect((await list())?.funcoes).toEqual([]); expect(await allowed()).toBe(false) })
  it('usuário comum não consulta funções de outra empresa', async () => { await expect(list(other)).rejects.toThrow(/Acesso negado/) })
  it('administrador da empresa não ativa funções', async () => { await expect(activate()).rejects.toThrow(/Somente Super Admin/) })
  it('não aceita função desconhecida', async () => { await login(true); await expect(activate('farmacia_multi.inventada')).rejects.toThrow(/inválida/) })
  it('não aceita situação nula', async () => { await login(true); await expect(activate(codes[0],null)).rejects.toThrow(/inválida/) })
  it('conta inativa não ativa funções', async () => { await login(true); await db.exec('update profiles set is_active=false'); await expect(activate()).rejects.toThrow(/Somente Super Admin/) })
  it('sem login não ativa nem lista', async () => { await db.exec("SET test.uid=''"); await expect(list()).rejects.toThrow(/Acesso negado/) })
  it('RLS não mostra catálogo inativo diretamente', async () => { await db.exec('SET ROLE authenticated'); expect(await scalar<number>('select count(*)::int v from farmacia_funcoes')).toBe(0) })
  it('navegador não pode atualizar ativação diretamente', async () => { await db.exec('SET ROLE authenticated'); await expect(db.exec('update farmacia_funcoes_empresa set ativo=true')).rejects.toThrow(/permission denied/) })
  it('registra ativação e desativação na auditoria', async () => {
    await login(true); await activate(); await activate(codes[0],false)
    expect((await db.query<{ativo: boolean}>("select (depois->>'ativo')::boolean ativo from apoio_auditoria order by ctid")).rows.map(r => r.ativo)).toEqual([true,false])
  })
  it('visitantes não podem executar qualquer RPC nova', async () => {
    for (const fn of ['farmacia_funcoes_listar(uuid)','farmacia_funcao_definir(uuid,text,boolean)','farmacia_multi_tem_permissao(text)','farmacia_multi_exigir(text)']) {
      expect(await scalar<boolean>('select has_function_privilege(\'anon\',$1,\'EXECUTE\') v',[fn])).toBe(false)
    }
  })
  it('perfil inativo não concede permissão ativa', async () => {
    await login(true); await activate()
    await db.query('update access_profiles set is_active=false, permissions=jsonb_set(permissions,\'{farmacia_multi}\',$1)', [JSON.stringify([codes[0]])])
    expect(await allowed()).toBe(false)
  })
  it('setor de outra empresa não concede permissão', async () => {
    await login(true); await activate()
    await db.query('update access_profiles set permissions=jsonb_set(permissions,\'{farmacia_multi}\',$1)', [JSON.stringify([codes[0]])])
    await db.query('update company_sectors set company_id=$1',[other])
    expect(await allowed()).toBe(false)
  })
})
