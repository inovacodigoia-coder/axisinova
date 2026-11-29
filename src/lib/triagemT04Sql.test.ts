import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { buildSampleCode, generateSampleHash } from '@/utils/orderHash'

// Roteiro do T02 (NORTE → MATRIZ) em banco isolado com dados fictícios; nada toca empresas reais.
let db: PGlite
const C = '00000000-0000-4000-8000-000000000001'
const C2 = '00000000-0000-4000-8000-000000000002'
const U = '00000000-0000-4000-8000-000000000011'
const NORTE = '00000000-0000-4000-8000-0000000000a1'
const SUL = '00000000-0000-4000-8000-0000000000a2'
const MATRIZ = '00000000-0000-4000-8000-0000000000a0'
const AMB = '00000000-0000-4000-8000-0000000000c1'
const PED = '00000000-0000-4000-8000-0000000000d1'
const PED_SUL = '00000000-0000-4000-8000-0000000000d2'
const erro = async (sql: string, p: unknown[] = []) => { await db.exec('SAVEPOINT expected_error'); try { await db.query(sql, p); await db.exec('RELEASE SAVEPOINT expected_error'); return '' } catch (e) { await db.exec('ROLLBACK TO SAVEPOINT expected_error'); return (e as Error).message } }
const um = async <T = any>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows[0] as T
const A='00000000-0000-4000-8000-000000000101', B='00000000-0000-4000-8000-000000000102', D='00000000-0000-4000-8000-000000000103';
const coletado = (n: string) => ({ id: n, examId:n, name: n===A?'Glicose':n===B?'TSH':'Outro', code:n===A?'GLI':'TSH', material:'Soro', collected:true, isColeta:true, collectedBy:{id:U,name:'Coletor Teste'}, workbench:n===A?'Bioquímica':'Hormônio', bancadaId:n===A?'bio':'hor', collectedAt: '2026-11-28T10:00:00Z' })

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth; CREATE SCHEMA private;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
    CREATE FUNCTION private.is_super_admin() RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
    CREATE TABLE companies(id uuid PRIMARY KEY, sequence_id int);
    INSERT INTO companies VALUES('${C}', 1), ('${C2}', 2);
    CREATE FUNCTION get_user_company_id(uuid) RETURNS uuid LANGUAGE sql AS $$ SELECT '${C}'::uuid $$;
    CREATE FUNCTION triagem_tem_permissao(text) RETURNS boolean LANGUAGE sql AS $$ SELECT auth.uid() IS NOT NULL $$;
    CREATE FUNCTION soroteca__usuario_nome() RETURNS text LANGUAGE sql AS $$ SELECT 'Técnico Teste' $$;
    CREATE TABLE soroteca_modulo(company_id uuid PRIMARY KEY, ativo boolean, alterado_por uuid, alterado_por_nome text, alterado_em timestamptz);
    CREATE TABLE lab_painel_modulo(company_id uuid PRIMARY KEY, ativo boolean, alterado_por uuid, alterado_em timestamptz);
    CREATE TABLE lab_relatorios_modulo(company_id uuid PRIMARY KEY, ativo boolean, alterado_por uuid, alterado_em timestamptz);
    CREATE TABLE origins(id uuid PRIMARY KEY, company_id uuid, name text, papel_laboratorio boolean DEFAULT false, laboratorio_destino_id uuid);
    INSERT INTO origins VALUES('${MATRIZ}','${C}','MATRIZ',true,NULL),('${NORTE}','${C}','NORTE',false,'${MATRIZ}'),('${SUL}','${C}','SUL',false,'${MATRIZ}');
    CREATE TABLE triagem_rota(id uuid PRIMARY KEY, company_id uuid, ativo boolean, origem_ids uuid[], transito_max_min int);
    CREATE TABLE triagem_condicao_transporte(id uuid PRIMARY KEY, company_id uuid, nome text, temp_min numeric, temp_max numeric, ativo boolean DEFAULT true);
    INSERT INTO triagem_condicao_transporte VALUES('${AMB}','${C}','Ambiente',15,25,true);
    CREATE TABLE patients(id uuid PRIMARY KEY, name text, birth_date date);
    CREATE TABLE lab_motivo_coleta(id uuid PRIMARY KEY, company_id uuid, tipo text, descricao text, ativo boolean, aparece_triagem boolean, exige_justificativa boolean);
    INSERT INTO lab_motivo_coleta VALUES('00000000-0000-4000-8000-0000000000e1','${C}','rejeitar','Hemólise',true,true,false),
      ('00000000-0000-4000-8000-0000000000e2','${C}','ressalva','Lipemia',true,true,false),
      ('00000000-0000-4000-8000-0000000000e3','${C}','adiar','Jejum',true,false,false);
    CREATE TABLE user_notifications(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, company_id uuid, title text, message text, category text, priority text, action_route text);
    CREATE TABLE user_origin_preferences(user_id uuid, company_id uuid, origin_id uuid);
    INSERT INTO user_origin_preferences VALUES('00000000-0000-4000-8000-000000000012','${C}','${NORTE}');
    CREATE TABLE attendance_orders(id uuid PRIMARY KEY, company_id uuid, order_number text, protocol text, empresa_seq int, status text,
      origin_id uuid, origin_name text, patient_id uuid, patient_name text, lab_guides jsonb, created_at timestamptz DEFAULT now(), is_urgent boolean DEFAULT false);
    CREATE TABLE apoio_auditoria(company_id uuid, tabela text, registro_id text, acao text, antes jsonb, depois jsonb, usuario_id uuid);
    CREATE FUNCTION apoio_auditar() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE rec jsonb := to_jsonb(coalesce(NEW, OLD));
    BEGIN INSERT INTO apoio_auditoria VALUES((rec->>'company_id')::uuid, TG_TABLE_NAME, rec->>'id', lower(TG_OP), NULL, rec, auth.uid()); RETURN coalesce(NEW, OLD); END $$;
    CREATE FUNCTION soroteca_codigo_tubo(p_protocolo text, p_indice integer, p_seq integer) RETURNS text LANGUAGE sql IMMUTABLE AS $$
      SELECT trim(coalesce(p_protocolo, '')) || '-' || p_indice || CASE WHEN coalesce(p_seq, 0) <> 0 THEN '-' || p_seq ELSE '' END $$;
    CREATE FUNCTION soroteca_base36(p_n bigint) RETURNS text LANGUAGE plpgsql IMMUTABLE AS $$
    DECLARE d text := '0123456789abcdefghijklmnopqrstuvwxyz'; n bigint := p_n; s text := '';
    BEGIN IF n = 0 THEN RETURN '0'; END IF; WHILE n > 0 LOOP s := substr(d, (n % 36)::int + 1, 1) || s; n := n / 36; END LOOP; RETURN s; END $$;
    CREATE FUNCTION soroteca_hash_amostra(p_codigo text) RETURNS text LANGUAGE plpgsql IMMUTABLE AS $$
    DECLARE inp text := upper(coalesce(p_codigo, '')); a bigint := 2166136261; b bigint := 2654435769; c int; i int; raw text; h text;
    BEGIN
      IF inp = '' THEN RETURN ''; END IF;
      FOR i IN 1..length(inp) LOOP c := ascii(substr(inp, i, 1)); a := ((a # c) * 16777619) % 4294967296; b := ((b # c) * 16777619) % 4294967296; END LOOP;
      raw := regexp_replace(upper(soroteca_base36(a) || soroteca_base36(b)), '[^A-Z0-9]', '', 'g');
      h := substr(raw || '000000000', 1, 9);
      RETURN chr(65 + (position(substr(h, 1, 1) IN '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ') - 1) % 26) || substr(h, 2, 7)
        || ((position(substr(h, 9, 1) IN '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ') - 1) % 10)::text;
    END $$;
  `)
  await db.exec(readFileSync('drizzle/migrations/0211_triagem_malote_t02.sql', 'utf8').replace(/'7858af33-878e-40c4-9305-e912cc6655c3'/g, `'${C}'`))
  await db.exec(readFileSync('drizzle/migrations/0212_triagem_malote_localizar_fix.sql', 'utf8'))
  await db.exec(readFileSync('drizzle/migrations/0213_triagem_t03_recebimento_triagem.sql', 'utf8'))
  await db.exec(readFileSync('drizzle/migrations/0214_triagem_localizar_receber_triar.sql', 'utf8'))
  await db.exec(readFileSync('drizzle/migrations/0215_triagem_receber_nc_fix.sql', 'utf8'))
  await db.exec(readFileSync('drizzle/migrations/0216_triagem_triar_fix.sql', 'utf8'))
  const guias = JSON.stringify([{ exams: [coletado(A), coletado(B), coletado(D)] }])
  await db.query(`INSERT INTO attendance_orders VALUES($1,$2,'1-01','1-01',1,'in_analysis',$3,'NORTE',NULL,'PACIENTE TESTE',$4)`, [PED, C, NORTE, guias])
  await db.query(`INSERT INTO attendance_orders VALUES($1,$2,'2-02','2-02',1,'in_analysis',$3,'SUL',NULL,'PACIENTE SUL',$4)`, [PED_SUL, C, SUL, guias])
  await db.exec(`
    ALTER TABLE lab_motivo_coleta ADD COLUMN categoria text DEFAULT 'qualidade', ADD COLUMN gera_recoleta boolean DEFAULT true,
      ADD COLUMN texto_ressalva text DEFAULT 'Amostra lipêmica; o resultado pode estar alterado';
    CREATE TABLE profiles(id uuid PRIMARY KEY,company_id uuid,is_active boolean DEFAULT true);
    INSERT INTO profiles VALUES('${U}','${C}',true),('00000000-0000-4000-8000-000000000012','${C}',true),('00000000-0000-4000-8000-000000000013','${C}',false);
    CREATE FUNCTION is_company_manager(uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT $1='${U}'::uuid $$;
    CREATE TABLE sector_users(user_id uuid,sector_id text);
    CREATE TABLE company_sectors(id text,company_id uuid,is_active boolean,allowed_profile_ids text[]);
    CREATE TABLE access_profiles(id text,company_id uuid,is_active boolean,permissions jsonb);
    INSERT INTO sector_users VALUES('00000000-0000-4000-8000-000000000012','coleta');
    INSERT INTO company_sectors VALUES('coleta','${C}',true,ARRAY['coleta']);
    INSERT INTO access_profiles VALUES('coleta','${C}',true,'{"coleta":["coleta.registrar"]}');
    CREATE TABLE lab_exam_results(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid,order_id uuid,exam_ref text,
     exam_catalog_id uuid,exam_code text,exam_name text,patient_id uuid,patient_name text,status text,notes text,released_at timestamptz, UNIQUE(company_id,exam_ref));
    CREATE TABLE apoio_pedido_exame(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid,pedido_id uuid,exame_id uuid,amostra_id uuid,apoio_id uuid,
     codigo_apoio text,status text,modo text,custo_previsto numeric,preco_ficticio boolean,prazo_contagem text,info_complementar jsonb);
    CREATE TABLE apoio_pendencia_tecnica(pedido_exame_id uuid,resolvida_em timestamptz,resolvida_por uuid,resolucao text);
    CREATE TABLE apoio_acao_pendente(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid,pedido_exame_id uuid,tipo text,descricao text,criada_por uuid,dados jsonb);
    ALTER TABLE patients ADD COLUMN phone text,ADD COLUMN phone2 text,ADD COLUMN email text;
    CREATE FUNCTION apoio_tem_permissao(text) RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
    CREATE TYPE apoio_status AS ENUM('aguardando_remessa','em_remessa','transmitido','recebido_apoio','em_analise','liberado_apoio','importado','liberado_local','erro_transmissao','pendencia_tecnica','nova_coleta','cancelado','importado_com_pendencia');
    ALTER TABLE apoio_pedido_exame ALTER COLUMN status TYPE apoio_status USING status::apoio_status;
    CREATE TABLE apoio_pedido_exame_historico(company_id uuid,pedido_exame_id uuid,status_de apoio_status,status_para apoio_status,origem text,motivo text,usuario_id uuid,dados jsonb);
    CREATE FUNCTION apoio_modulo_liberado(uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT true $$;
    CREATE FUNCTION coleta_tem_permissao(text) RETURNS boolean LANGUAGE sql AS $$ SELECT auth.uid()='${U}'::uuid $$;
    UPDATE origins SET laboratorio_destino_id=NULL WHERE id='${NORTE}';
    SET test.uid = '${U}';
  `)
  const statuses=readFileSync('drizzle/migrations/0019_apoio_permissions_holidays_collection.sql','utf8');
  await db.exec(statuses.slice(statuses.indexOf('CREATE OR REPLACE FUNCTION public.apoio_mudar_status('),statuses.indexOf('CREATE OR REPLACE FUNCTION public.apoio_exame_coletado(')));
  const support = readFileSync('drizzle/migrations/0055_kanban_avisar_paciente.sql','utf8')
  const start=support.indexOf('CREATE OR REPLACE FUNCTION public.notificar_paciente_recoleta(')
  const end=support.indexOf('CREATE OR REPLACE FUNCTION public.apoio_acao_registrar_contato')
  await db.exec(support.slice(start,end))
  const recStart=support.indexOf('CREATE OR REPLACE FUNCTION public.apoio_recoleta(');
  await db.exec(support.slice(recStart,support.indexOf('CREATE OR REPLACE FUNCTION',recStart+40)));
  const file = readdirSync('drizzle/migrations').find(f=>f.endsWith('_triagem_t04_acoes.sql'))
  const sqlPath = process.env.T04_SQL_PATH || (file ? `drizzle/migrations/${file}` : '')
  if (!sqlPath) throw new Error('Migração T04 não encontrada')
  await db.exec(readFileSync(sqlPath,'utf8').replace(/'7858af33-878e-40c4-9305-e912cc6655c3'/g, `'${C}'`))
  if (process.env.T04_FOLLOWUP_PATH) await db.exec(readFileSync(process.env.T04_FOLLOWUP_PATH, 'utf8'));
  for (const followup of readdirSync('drizzle/migrations').filter(f => f.includes('_triagem_t04_') && !f.endsWith('_triagem_t04_acoes.sql') && f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(`drizzle/migrations/${followup}`, 'utf8'))
  }
})
afterAll(async () => { await db.close() })
beforeEach(async()=>{ await db.exec('BEGIN') })
afterEach(async()=>{ await db.exec('ROLLBACK') })
const REJ='00000000-0000-4000-8000-0000000000e1', RES='00000000-0000-4000-8000-0000000000e2';
const triar=async(resultado='rejeitado',ids=[A])=> (await um<{id:string}>(`SELECT triagem_triar($1,1,$2,$3,$4,'[]',$5,'ok') id`,[PED,resultado,resultado==='aceito'?null:resultado==='rejeitado'?REJ:RES,resultado==='aceito_ressalva'?'Amostra avaliada pelo técnico':null,ids])).id;

describe('T04 em banco isolado',()=>{
 it('só empresa ligada aplica T04; desativada mantém T03',async()=>{
  await db.exec(`UPDATE triagem_modulo SET t04_ativo=false WHERE company_id='${C}'`)
  await triar()
  expect(await um(`SELECT status FROM attendance_orders WHERE id=$1`,[PED])).toEqual({status:'in_analysis'})
  expect(await erro(`SELECT triagem_t04_aliquotar(id,ARRAY[$1],1,'Microtubo') FROM triagem_tubo`,[A])).toContain('T04 não está ativo')
 })
 it('rejeita hemólise, usa recollection, fila na NORTE, sininho só autorizado e indicador',async()=>{
  const id=await triar();
  const o=await um(`SELECT status,origin_id,lab_guides FROM attendance_orders WHERE id=$1`,[PED]);
  expect(o.status).toBe('waiting_collection');expect(o.origin_id).toBe(NORTE)
  expect(o.lab_guides[0].exams[0]).toMatchObject({collected:false,collectedAt:null,recollection:{triagemId:id,reason:'Hemólise',geraRecoleta:true}})
  expect((await db.query(`SELECT user_id FROM user_notifications ORDER BY user_id`)).rows).toEqual([{user_id:U},{user_id:'00000000-0000-4000-8000-000000000012'}])
  expect(await um(`SELECT total::int FROM triagem_t04_indicadores()`)).toEqual({total:1})
  expect((await um(`SELECT count(*)::int n FROM triagem_t04_recoletas($1)`,[NORTE])).n).toBe(1)
 })
 it('sem gera recoleta rejeita mas não cria fila nem aviso',async()=>{
  await db.exec(`UPDATE lab_motivo_coleta SET gera_recoleta=false WHERE id='${REJ}'`)
  await triar();expect(await um(`SELECT status FROM attendance_orders WHERE id=$1`,[PED])).toEqual({status:'in_analysis'})
  expect((await um(`SELECT count(*)::int n FROM user_notifications`)).n).toBe(0)
 })
 it('Avisar paciente registra pessoa/horário e recusa outra unidade ou sem login',async()=>{
  const id=await triar();await db.query(`SELECT triagem_t04_avisar($1,true)`,[id]);
  expect(await um(`SELECT paciente_avisado_por,paciente_avisado_em IS NOT NULL avisado FROM triagem_tubo WHERE id=$1`,[id])).toEqual({paciente_avisado_por:U,avisado:true})
  await db.exec(`SET test.uid='00000000-0000-4000-8000-000000000012'`)
  expect(await erro(`SELECT triagem_t04_recoletas($1)`,[SUL])).toContain('Sem permissão')
  await db.exec(`SET test.uid=''`);expect(await erro(`SELECT triagem_t04_avisar($1,true)`,[id])).toContain('T04 não está ativo')
 })
 it('desfaz antes da coleta com justificativa e preserva horário original e auditoria',async()=>{
  const id=await triar();await db.query(`SELECT triagem_t04_desfazer($1,'Tubo correto encontrado')`,[id]);
  expect(await um(`SELECT status,lab_guides->0->'exams'->0->>'collectedAt' horario FROM attendance_orders WHERE id=$1`,[PED])).toEqual({status:'in_analysis',horario:'2026-11-28T10:00:00Z'})
  expect(await um(`SELECT recoleta_estado,desfeito_justificativa FROM triagem_tubo WHERE id=$1`,[id])).toEqual({recoleta_estado:'desfeita',desfeito_justificativa:'Tubo correto encontrado'})
 })
 it('coleta concluída não permite desfazer rejeição',async()=>{
  const id=await triar();await db.query(`SELECT triagem_t04_coletar($1,now()+interval '1 second')`,[id]);
  expect(await um(`SELECT recoleta_estado FROM triagem_tubo WHERE id=$1`,[id])).toEqual({recoleta_estado:'realizada'})
  expect(await erro(`SELECT triagem_t04_desfazer($1,'Tubo errado')`,[id])).toContain('Recoleta já realizada')
 })
 it('exame de Apoio reutiliza recoleta e tarefa existente, não fica despachável até coletar',async()=>{
  await db.query(`INSERT INTO apoio_pedido_exame(company_id,pedido_id,exame_id,status,modo,info_complementar) VALUES($1,$2,$3,'aguardando_remessa','manual','{}')`,[C,PED,A])
  const id=await triar();expect((await db.query<{status:string}>(`SELECT status FROM apoio_pedido_exame`)).rows.map(x=>x.status)).toEqual(['nova_coleta','nova_coleta'])
  expect((await um(`SELECT tipo FROM apoio_acao_pendente`)).tipo).toBe('avisar_paciente')
  await db.query(`SELECT triagem_t04_coletar($1,now()+interval '1 second')`,[id])
  expect((await db.query<{status:string}>(`SELECT status FROM apoio_pedido_exame`)).rows.map(x=>x.status)).toContain('aguardando_remessa')
 })
 it('ressalva lipemia vai à observação individual, não duplica texto e exige justificativa',async()=>{
  expect(await erro(`SELECT triagem_triar($1,1,'aceito_ressalva',$2,'','[]',$3,'ok')`,[PED,RES,[A]])).toContain('justificativa')
  const id=await triar('aceito_ressalva');
  expect(await um(`SELECT notes,triagem_ressalva->>'tuboId' tubo FROM lab_exam_results`)).toEqual({notes:'Amostra lipêmica; o resultado pode estar alterado',tubo:id})
  await db.exec(`UPDATE lab_exam_results SET notes='Nota do analista' WHERE company_id='${C}'`)
  expect((await um(`SELECT notes FROM lab_exam_results`)).notes).toBe('Nota do analista\nAmostra lipêmica; o resultado pode estar alterado')
 })
 it('retirada da ressalva auditada só antes de liberar; nota do analista preservada',async()=>{
  const id=await triar('aceito_ressalva');await db.query(`SELECT triagem_t04_desfazer($1,'Amostra reavaliada sem lipemia')`,[id])
  expect(await um(`SELECT triagem_ressalva,notes FROM lab_exam_results`)).toEqual({triagem_ressalva:null,notes:''})
 })
 it('não altera liberados nem permite apagarem ressalva depois de liberar',async()=>{
  const id=await triar('aceito_ressalva');await db.exec(`UPDATE lab_exam_results SET status='released',released_at=now() WHERE company_id='${C}'`)
  expect(await erro(`UPDATE lab_exam_results SET notes='' WHERE company_id=$1`,[C])).toContain('liberado')
  expect(await erro(`SELECT triagem_t04_desfazer($1,'Retirar nota')`,[id])).toContain('liberado')
 })
 it('TSH vai para filho A1, mãe mantém Glicose; códigos, coleta, coletor e material herdados',async()=>{
  const id=await triar('aceito',[A,B]);
  const r=await um(`SELECT * FROM triagem_t04_aliquotar($1,$2,1,'Microtubo')`,[id,[B]])
  expect(r.aliquota_mae_id).toBe(id);expect(r.codigo_alfanumerico).toBe(generateSampleHash(buildSampleCode('1-01',1,1))+'-A1')
  expect(r.exame_ids).toEqual([B]);expect(r.dados_tubo).toMatchObject({material:'Soro',coletadoEm:'2026-11-28T10:00:00Z',recipiente:'Microtubo',paciente:'PACIENTE TESTE',pedido:'1-01'})
  expect(await um(`SELECT exame_ids FROM triagem_tubo WHERE id=$1`,[id])).toEqual({exame_ids:[A]})
  expect(await erro(`SELECT * FROM triagem_t04_aliquotar($1,$2,1,'Microtubo')`,[id,[B]])).toContain('disponíveis')
 })
 it('múltiplos filhos não duplicam exames e não alteram pedido nem remessa/XML',async()=>{
  const id=await triar('aceito',[A,B,D]);const antes=(await um(`SELECT lab_guides FROM attendance_orders WHERE id=$1`,[PED])).lab_guides
  const rows=(await db.query(`SELECT * FROM triagem_t04_aliquotar($1,$2,2,'Microtubo')`,[id,[B,D]])).rows as any[]
  expect(rows.map(r=>r.exame_ids)).toEqual([[B],[D]])
  expect((await um(`SELECT lab_guides FROM attendance_orders WHERE id=$1`,[PED])).lab_guides).toEqual(antes)
 })
 it('Apoio continua recusando alterações diretas sem sua permissão',async()=>{
  const pe=await um<{id:string}>(`INSERT INTO apoio_pedido_exame(company_id,pedido_id,exame_id,status) VALUES($1,$2,$3,'aguardando_remessa') RETURNING id`,[C,PED,A])
  expect(await erro(`SELECT apoio_mudar_status($1,'nova_coleta','sistema','teste')`,[pe.id])).toContain('permissão')
 })
 it('não rejeita nem divide exame já liberado',async()=>{
  await db.query(`INSERT INTO lab_exam_results(company_id,order_id,exam_ref,status,released_at) VALUES($1,$2,$3,'released',now())`,[C,PED,`${PED}:${A}`])
  expect(await erro(`SELECT triagem_triar($1,1,'rejeitado',$2,'','[]',$3,'ok')`,[PED,REJ,[A]])).toContain('liberado')
  const id=await triar('aceito',[A,B])
  expect(await erro(`SELECT * FROM triagem_t04_aliquotar($1,$2,1,'Microtubo')`,[id,[A]])).toContain('liberado')
 })
 it('recoleta retorna à triagem sem perder o histórico de rejeição',async()=>{
  const id=await triar();await db.query(`SELECT triagem_t04_coletar($1,now()+interval '1 second')`,[id])
  await db.query(`SELECT triagem_t04_decidir($1,'aceito',NULL,'')`,[id])
  expect(await um(`SELECT resultado FROM triagem_tubo WHERE id=$1`,[id])).toEqual({resultado:'aceito'})
  expect((await um(`SELECT count(*)::int n FROM apoio_auditoria WHERE tabela='triagem_tubo' AND depois->>'resultado'='rejeitado'`)).n).toBeGreaterThan(0)
 })
})
