import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, beforeEach, afterAll, describe, it, expect } from 'vitest'
const A='00000000-0000-4000-8000-000000000001', B='00000000-0000-4000-8000-000000000002', USER='00000000-0000-4000-8000-000000000099'
let db:PGlite
beforeAll(async() => {
 db=new PGlite()
 await db.exec(`CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role;CREATE SCHEMA auth;CREATE SCHEMA private;
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT nullif(current_setting('test.uid',true),'')::uuid$$;
 CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql AS $$SELECT jsonb_build_object('role',current_setting('test.role',true))$$;
 CREATE FUNCTION private.is_super_admin() RETURNS boolean LANGUAGE sql AS $$SELECT coalesce(current_setting('test.super',true),'false')::boolean$$;
 GRANT USAGE ON SCHEMA auth,private TO authenticated,service_role;
 GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA auth,private TO authenticated,service_role;
 CREATE TABLE companies(id uuid PRIMARY KEY);INSERT INTO companies VALUES('${A}'),('${B}');
 CREATE TABLE system_settings(key text PRIMARY KEY,value jsonb);
 CREATE TABLE api_request_logs(id uuid DEFAULT gen_random_uuid(),company_id uuid,created_at timestamptz DEFAULT now(),error_code text);`)
 const file=readdirSync('drizzle/migrations').find(f => f.includes('api_parceiros_ip_empresa') && f.endsWith('.sql'))
 if(!file) throw new Error('Migração de IP ausente')
 await db.exec(readFileSync(`drizzle/migrations/${file}`,'utf8'))
})
beforeEach(async() => {await db.exec(`RESET ROLE;SET test.uid='${USER}';SET test.super='true';SET test.role='authenticated';TRUNCATE partner_api_ips,partner_api_ip_config,partner_api_ip_auditoria,api_request_logs;UPDATE system_settings SET value='null';`)})
afterAll(async() => {await db.close()})
const add=async(company=A,rede='203.0.113.10',confirm=false,reason:string|null=null) => (await db.query<{id:string}>('SELECT partner_api_ip_salvar($1,$2,$3,$4,$5) id',[company,rede,'Hospital fictício',confirm,reason])).rows[0].id
const mode=(m:string,company=A) => db.query('SELECT partner_api_ip_modo($1,$2)',[company,m])
const check=async(ip:string|null,company=A) => {await db.exec(`SET test.role='service_role'`);return (await db.query<{c:any}>('SELECT partner_api_seguranca_contexto($1,$2) c',[company,ip])).rows[0].c}
describe('Etapa 6A — banco isolado, duas empresas',() => {
 it('nenhuma empresa nasce bloqueada; desligado e lista vazia permitem',async() => {expect(await check(null)).toMatchObject({modo:'desligado',permitido:true});await db.exec(`INSERT INTO partner_api_ip_config(company_id,modo) VALUES('${A}','bloquear')`);expect((await check('8.8.8.8')).permitido).toBe(true)})
 it('bloquear exige ao menos um IP ativo',async() => {await expect(mode('bloquear')).rejects.toThrow(/ao menos um IP/);await add();await mode('bloquear');expect((await check('203.0.113.10')).permitido).toBe(true)})
 it('IP fora recusa apenas na empresa bloqueada; IP indeterminável recusa',async() => {await add();await mode('bloquear');expect((await check('203.0.113.11')).permitido).toBe(false);expect((await check(null)).permitido).toBe(false);expect((await check('203.0.113.11',B)).permitido).toBe(true)})
 it('IPv4 CIDR e IPv6 reconhecem IP dentro e fora',async() => {await add(A,'203.0.113.0/24');await add(A,'2001:db8:1234::/48');await mode('bloquear');expect((await check('203.0.113.200')).permitido).toBe(true);expect((await check('2001:db8:1234::20')).permitido).toBe(true);expect((await check('2001:db8:1235::20')).permitido).toBe(false)})
 it('monitorar informa IP fora sem decidir bloqueio no banco; desligar reverte imediatamente',async() => {await add();await mode('monitorar');expect(await check('8.8.8.8')).toMatchObject({modo:'monitorar',permitido:false});await db.exec(`SET test.role='authenticated'`);await mode('desligado');expect((await check('8.8.8.8')).permitido).toBe(true)})
 it.each(['0.0.0.0/0','::/0','127.0.0.1','10.0.0.1','172.16.1.1','192.168.1.1','169.254.0.1','100.64.0.1','::1','fc00::1','fe80::1','::ffff:192.168.1.1','invalid'])('recusa endereço proibido %s',async(rede) => {await expect(add(A,rede)).rejects.toThrow()})
 it('faixa IPv4 maior que /24 exige confirmação e justificativa',async() => {await expect(add(A,'203.0.112.0/23')).rejects.toThrow(/confirmação/);await expect(add(A,'203.0.112.0/23',true,'curta')).rejects.toThrow(/justificativa/);await expect(add(A,'203.0.112.0/23',true,'Equipe fictícia autorizada')).resolves.toBeTruthy()})
 it('máximo de 50 entradas por empresa e duplicatas normalizadas recusadas',async() => {for(let i=1;i<=50;i++) await add(A,`203.0.113.${i}`);await expect(add(A,'203.0.113.51')).rejects.toThrow(/50/);await expect(add(B,'203.0.113.51')).resolves.toBeTruthy()})
 it('somente Super Admin lê ou grava; gestor e usuário comum não',async() => {await add();for(const uid of [USER,'00000000-0000-4000-8000-000000000088']) {await db.exec(`SET test.uid='${uid}';SET test.super='false';SET ROLE authenticated`);expect((await db.query('SELECT * FROM partner_api_ips')).rows).toHaveLength(0);expect((await db.query('SELECT * FROM partner_api_ip_config')).rows).toHaveLength(0);await expect(add()).rejects.toThrow(/Super Admin/);await expect(mode('monitorar')).rejects.toThrow(/Super Admin/);await expect(db.query('SELECT partner_api_ip_painel($1)',[A])).rejects.toThrow(/Super Admin/);await db.exec('RESET ROLE')}})
 it('visitante não executa; contexto só servidor; sem escrita direta do navegador',async() => {const r=await db.query<{a:boolean;b:boolean;c:boolean}>(`SELECT has_function_privilege('anon','partner_api_ip_painel(uuid)','EXECUTE') a,has_function_privilege('authenticated','partner_api_seguranca_contexto(uuid,text)','EXECUTE') b,has_table_privilege('authenticated','partner_api_ips','INSERT') c`);expect(r.rows[0]).toEqual({a:false,b:false,c:false});await db.exec(`SET test.role='authenticated'`);await expect(db.query('SELECT partner_api_seguranca_contexto($1,$2)',[A,'8.8.8.8'])).rejects.toThrow(/servidor/)})
 it('remover último IP desliga bloqueio e mantém auditoria antes/depois',async() => {const id=await add();await mode('bloquear');await db.query('SELECT partner_api_ip_remover($1,$2)',[A,id]);expect((await check(null)).modo).toBe('desligado');const audit=await db.query<{acao:string;antes:any;depois:any}>('SELECT acao,antes,depois FROM partner_api_ip_auditoria');expect(audit.rows.some(r=>r.acao==='DELETE' && r.antes.rede==='203.0.113.10/32' && r.depois===null)).toBe(true);expect(audit.rows.some(r=>r.antes?.modo==='bloquear' && r.depois?.modo==='desligado')).toBe(true)})
 it('remoção em outra empresa não altera a lista original',async() => {const id=await add();await expect(db.query('SELECT partner_api_ip_remover($1,$2)',[B,id])).rejects.toThrow(/não encontrada/);expect((await db.query('SELECT * FROM partner_api_ips')).rows).toHaveLength(1)})
 it('janela de transição dura exatamente 2 horas e pode ser encerrada',async() => {const r=await db.query<{seconds:number}>(`SELECT extract(epoch FROM(partner_api_token_transicao(true)-now())) seconds`);expect(Number(r.rows[0].seconds)).toBe(7200);await db.query('SELECT partner_api_token_transicao(false)');expect((await check(null)).legacy_until).toBeNull()})
 it('painel conta somente IP_MONITOR/IP_BLOCKED dos últimos 7 dias da empresa',async() => {await db.exec(`INSERT INTO api_request_logs(company_id,error_code,created_at) VALUES('${A}','IP_MONITOR',now()),('${A}','IP_BLOCKED',now()),('${A}','IP_BLOCKED',now()-interval '8 days'),('${B}','IP_MONITOR',now())`);const r=await db.query<{p:any}>('SELECT partner_api_ip_painel($1) p',[A]);expect(r.rows[0].p).toMatchObject({monitor:1,bloqueados:1})})
})
