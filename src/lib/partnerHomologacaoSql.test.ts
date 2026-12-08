import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, afterAll, beforeEach, afterEach, describe, expect, it } from 'vitest'
const C='00000000-0000-4000-8000-000000000001', P='00000000-0000-4000-8000-000000000002', U='00000000-0000-4000-8000-000000000003', A='00000000-0000-4000-8000-000000000004'
let db:PGlite
beforeAll(async()=>{
 db=new PGlite()
 await db.exec(`CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role;CREATE SCHEMA auth;CREATE SCHEMA private;
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '${U}'::uuid $$;
 CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql AS $$ SELECT coalesce(current_setting('test.role',true),'authenticated') $$;
 CREATE FUNCTION private.is_super_admin() RETURNS boolean LANGUAGE sql AS $$ SELECT coalesce(current_setting('test.super',true),'false')::boolean $$;
 CREATE FUNCTION get_user_company_id(uuid) RETURNS uuid LANGUAGE sql AS $$ SELECT '${C}'::uuid $$;
 CREATE FUNCTION is_company_manager(uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT true $$;
 CREATE TABLE companies(id uuid PRIMARY KEY,is_sandbox boolean DEFAULT false,partner_api_enabled boolean DEFAULT true);
 CREATE TABLE api_partners(id uuid PRIMARY KEY,company_id uuid,credentials jsonb DEFAULT '[]',archived_at timestamptz,status text DEFAULT 'active',api_authorized boolean DEFAULT true,auth_method text);
 CREATE TABLE integration_oauth_clients(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid,partner_id uuid,name text,client_id text,secret_hash text,scopes text[],created_by uuid,is_active boolean DEFAULT true,revoked_at timestamptz,uso text);
 CREATE TABLE partner_orders(id uuid DEFAULT gen_random_uuid(),company_id uuid,client_id text);
 CREATE TABLE partner_sandbox_cpfs(company_id uuid,cpf text,rotulo text,ativo boolean,PRIMARY KEY(company_id,cpf));
 CREATE TABLE partner_sandbox_auditoria(id uuid DEFAULT gen_random_uuid(),company_id uuid,usuario_id uuid,acao text,antes jsonb,depois jsonb);
 CREATE TABLE exams(id uuid DEFAULT gen_random_uuid(),company_id uuid,internal_code text,name text,is_active boolean,type text);
 CREATE TABLE system_settings(key text,value jsonb);CREATE TABLE sector_users(user_id uuid,sector_id uuid,company_id uuid);
 CREATE TABLE company_sectors(id uuid,company_id uuid,allowed_profile_ids uuid[]);CREATE TABLE access_profiles(id uuid,company_id uuid,is_active boolean,permissions jsonb);
 CREATE FUNCTION partner_sandbox_cpf_valido(text) RETURNS boolean LANGUAGE sql AS $$ SELECT length($1)=11 $$;
 INSERT INTO companies(id) VALUES('${C}'),('${P}');INSERT INTO api_partners(id,company_id) VALUES('${A}','${C}');`)
 await db.exec(readFileSync('drizzle/migrations/0232_homologacao_parceiros_independente.sql','utf8'))
 await db.exec(readFileSync('drizzle/migrations/0233_homologacao_autorizacao_isolada.sql','utf8'))
 await db.exec(readFileSync('drizzle/migrations/0234_homologacao_catalogo_exclusivo.sql','utf8'))
 await db.exec(readFileSync('drizzle/migrations/0250_partner_homologacao_simular_andamento.sql','utf8'))

})
afterAll(async()=>{await db.close()})
describe('Homologação independente por empresa',()=>{
 it('não ativa produção automaticamente',async()=>{expect((await db.query('select partner_sandbox_enabled,is_sandbox from companies where id=$1',[C])).rows).toEqual([{partner_sandbox_enabled:false,is_sandbox:false}])})
 it('ativação exige Super Admin e não transforma empresa em teste clínico',async()=>{
 await expect(db.query('select partner_homologacao_configurar($1,true)',[C])).rejects.toThrow(/Super Admin/)
 await db.exec("SET test.super='true'");await db.query('select partner_homologacao_configurar($1,true)',[C]);await db.exec("SET test.super='false'")
 expect((await db.query('select partner_sandbox_enabled,is_sandbox from companies where id=$1',[C])).rows).toEqual([{partner_sandbox_enabled:true,is_sandbox:false}])})
 it('outra empresa não consulta contexto nem autoriza parceiro',async()=>{
 await expect(db.query('select partner_homologacao_contexto($1)',[P])).rejects.toThrow(/negado/)
 await expect(db.query('select partner_homologacao_parceiro_autorizar($1,$2,true)',[P,A])).rejects.toThrow(/negado/)})
 it('autorizar teste não altera produção',async()=>{
 await db.query('update api_partners set api_authorized=false where id=$1',[A]);await db.query('select partner_homologacao_parceiro_autorizar($1,$2,true)',[C,A])
 expect((await db.query('select api_authorized,sandbox_authorized from api_partners where id=$1',[A])).rows).toEqual([{api_authorized:false,sandbox_authorized:true}])})
 it('regeneração preserva credencial do outro ambiente',async()=>{
 await db.exec("SET test.role='service_role'")
 await db.query('select parceiro_credencial_regenerar($1,$2,$3,$4,$5,$6,$7)',[A,C,'axis_cid_production','a'.repeat(64),'fixture',['orders:write'],U])
 await db.query('select partner_homologacao_credencial($1,$2,$3,$4,$5)',[A,C,'axis_cid_test_fixture','b'.repeat(64),U])
 expect((await db.query('select is_active from integration_oauth_clients where client_id=$1',['axis_cid_production'])).rows).toEqual([{is_active:true}])
 await db.query('select parceiro_credencial_regenerar($1,$2,$3,$4,$5,$6,$7)',[A,C,'axis_cid_production2','c'.repeat(64),'fixture',['orders:write'],U])
 expect((await db.query('select is_active from integration_oauth_clients where client_id=$1',['axis_cid_test_fixture'])).rows).toEqual([{is_active:true}])})
 it('teste grava só na fila exclusiva, nunca na produção',async()=>{
 await expect(db.query('insert into partner_orders(company_id,client_id) values($1,$2)',[C,'axis_cid_test_fixture'])).rejects.toThrow(/produção/)
 await db.query('insert into partner_sandbox_orders(company_id,partner_id,client_id,protocolo_parceiro) values($1,$2,$3,$4)',[C,A,'axis_cid_test_fixture','HML-1'])
 expect((await db.query('select count(*)::int n from partner_sandbox_orders where company_id=$1',[C])).rows).toEqual([{n:1}])
 await db.query('insert into partner_orders(company_id,client_id) values($1,$2)',[C,'axis_cid_production2'])
 expect((await db.query('select count(*)::int n from partner_orders where company_id=$1',[C])).rows).toEqual([{n:1}])})
 it('visitantes não executam RPCs e navegador não grava resultado falso',async()=>{
 expect((await db.query(`select count(*)::int n from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='public' and p.proname like 'partner_homologacao_%' and has_function_privilege('anon',p.oid,'EXECUTE')`)).rows).toEqual([{n:0}])
 expect((await db.query(`select has_table_privilege('authenticated','partner_sandbox_runs','INSERT') allowed`)).rows).toEqual([{allowed:false}])})
 it('cópia pelo Super Admin só grava códigos e nomes no catálogo de teste e repetir copia zero',async()=>{
 await db.exec("SET test.role='authenticated'; SET test.super='true'")
 await db.query('update companies set is_sandbox=true where id=$1',[C])
 await db.query('insert into exams(company_id,internal_code,name,is_active,type) values($1,$2,$3,true,$4)',[P,'HEM','Hemograma','lab'])
 for(const n of [1,0]) expect((await db.query('select partner_sandbox_catalogo_copiar($1,$2) n',[P,C])).rows).toEqual([{n}])
 expect((await db.query('select codigo,nome from partner_sandbox_catalogo where company_id=$1',[C])).rows).toEqual([{codigo:'HEM',nome:'Hemograma'}])
 expect((await db.query('select count(*)::int n from exams where company_id=$1',[C])).rows).toEqual([{n:0}])
 expect((await db.query('select count(*)::int n from exams where company_id=$1',[P])).rows).toEqual([{n:1}])
 await expect(db.query('select partner_sandbox_catalogo_copiar($1,$2)',[C,P])).rejects.toThrow(/sandbox/)
 await db.exec("SET test.super='false'")
 await expect(db.query('select partner_sandbox_catalogo_copiar($1,$2)',[P,C])).rejects.toThrow(/Super Admin/)
 })

})


describe('Simulação de andamento — regras isoladas', () => {
 let fixtureId = ''
 beforeEach(async () => {
  await db.exec("BEGIN; SET test.super='true'; SET test.role='authenticated'")
  const row = (await db.query<{id:string}>('select id from partner_sandbox_orders where protocolo_parceiro=$1',['HML-1'])).rows[0]
  if (!row) throw new Error('Fixture ausente')
  fixtureId = row.id
  await db.query(`update partner_sandbox_orders set payload='{"_resolved":{"exams":[{"codigo":"HEM","nome":"Exame Fictício","status":"RECEBIDO"}]}}'::jsonb where id=$1`, [fixtureId])
 })
 afterEach(async () => { await db.exec('ROLLBACK') })
 const simulate = (status: string, company = C) => db.query('select partner_homologacao_simular_andamento($1,$2,$3)', [company,fixtureId,status])
 it('gestor sem Super Admin não simula', async () => {
  await db.exec("SET test.super='false'")
  await expect(simulate('ready')).rejects.toThrow(/Super Admin/)
 })
 it('sem login não simula, mesmo se o helper de papel retornar verdadeiro', async () => {
  await db.exec("CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT NULL::uuid $$")
  await expect(simulate('ready')).rejects.toThrow(/Super Admin/)
 })
 it('empresa inativa não simula', async () => {
  await expect(simulate('ready', P)).rejects.toThrow(/não ativada/)
 })
 it('pedido de outra empresa não simula', async () => {
  await db.query('select partner_homologacao_configurar($1,true)',[P])
  await expect(simulate('ready', P)).rejects.toThrow(/não encontrado/)
 })
 it('parceiro desautorizado não simula', async () => {
  await db.query('select partner_homologacao_parceiro_autorizar($1,$2,false)',[C,A])
  await expect(simulate('ready')).rejects.toThrow(/não autorizado/)
 })
 it('PRONTO atualiza pedido e todos os exames, avança horário e audita sem mexer na produção', async () => {
  await simulate('ready')
  expect((await db.query("select status, updated_at>created_at advanced, payload#>>'{_resolved,exams,0,status}' exam_status from partner_sandbox_orders where id=$1",[fixtureId])).rows).toEqual([{status:'ready',advanced:true,exam_status:'PRONTO'}])
  expect((await db.query("select count(*)::int n from partner_sandbox_auditoria where acao='simular_andamento'")).rows).toEqual([{n:1}])
  expect((await db.query('select count(*)::int n from partner_orders where company_id=$1',[C])).rows).toEqual([{n:1}])
 })
 it('confirmar novamente o mesmo estado não duplica auditoria', async () => {
  await simulate('ready'); await simulate('ready')
  expect((await db.query("select count(*)::int n from partner_sandbox_auditoria where acao='simular_andamento'")).rows).toEqual([{n:1}])
 })
 it('não permite regressão de PRONTO para coleta', async () => {
  await simulate('ready')
  await expect(simulate('collection_done')).rejects.toThrow(/regredir/)
 })
 it('pedido concluído não muda de estado', async () => {
  await simulate('completed')
  await expect(simulate('ready')).rejects.toThrow(/encerrado/)
 })
 it.each(['cancelled','error'])('estado terminal %s só encerra pedido ainda não pronto', async state => {
  await simulate(state)
  await expect(simulate('ready')).rejects.toThrow(/encerrado/)
 })
 it('PRONTO não pode ser cancelado', async () => {
  await simulate('ready')
  await expect(simulate('cancelled')).rejects.toThrow(/encerrado/)
 })
 it('estado arbitrário não é aceito', async () => {
  await expect(simulate('inventado')).rejects.toThrow(/inválido/)
 })
})
