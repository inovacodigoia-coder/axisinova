import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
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
const erro = async (sql: string, p: unknown[] = []) => { try { await db.query(sql, p); return '' } catch (e) { return (e as Error).message } }
const um = async <T = any>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows[0] as T
const coletado = (n: string) => ({ id: n, name: n, collectedAt: '2026-11-28T10:00:00Z' })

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
  const guias = JSON.stringify([{ exams: [coletado('a'), coletado('b'), coletado('c')] }])
  await db.query(`INSERT INTO attendance_orders VALUES($1,$2,'1-01','1-01',1,'in_analysis',$3,'NORTE',NULL,'PACIENTE TESTE',$4)`, [PED, C, NORTE, guias])
  await db.query(`INSERT INTO attendance_orders VALUES($1,$2,'2-02','2-02',1,'in_analysis',$3,'SUL',NULL,'PACIENTE SUL',$4)`, [PED_SUL, C, SUL, guias])
  await db.exec(`SET test.uid = '${U}';`)
})
afterAll(async () => { await db.close() })

describe('T02 malote NORTE → MATRIZ', () => {
  let mal = ''
  it('só a empresa ligada usa o malote', async () => {
    expect((await um(`SELECT ativo FROM triagem_modulo WHERE company_id = $1`, [C])).ativo).toBe(true)
    expect(await um(`SELECT count(*)::int n FROM triagem_modulo WHERE company_id = $1`, [C2])).toEqual({ n: 0 })
    const r = await um<{ r: any }>(`SELECT triagem_malote_criar($1,$2,NULL,NULL,$3,NULL) r`, [NORTE, MATRIZ, AMB])
    expect(r.r.numero).toBe(1)
    mal = r.r.id
  })
  it('localiza pelos dois códigos e sem troca de O por zero', async () => {
    const cod = buildSampleCode('1-01', 2, 1)
    const h = generateSampleHash(cod)
    expect((await um<{ r: any }>(`SELECT triagem_malote_localizar($1) r`, [h])).r).toMatchObject({ order_id: PED, tubo_indice: 2 })
    expect((await um<{ r: any }>(`SELECT triagem_malote_localizar($1) r`, [cod])).r).toMatchObject({ order_id: PED, tubo_indice: 2 })
    const trocado = h.includes('O') ? h.replace('O', '0') : h.slice(0, 8) + 'Z'
    expect((await um<{ r: any }>(`SELECT triagem_malote_localizar($1) r`, [trocado])).r).toBeNull()
  })
  it('inclui 3 tubos, recusa repetido e de outra unidade', async () => {
    for (const i of [1, 2, 3]) await db.query(`SELECT triagem_malote_incluir_tubo($1,$2,$3,'{}',now(),NULL)`, [mal, PED, i])
    expect(await erro(`SELECT triagem_malote_incluir_tubo($1,$2,1,'{}',now(),NULL)`, [mal, PED])).toMatch('Tubo já está no malote Nº 1')
    expect(await erro(`SELECT triagem_malote_incluir_tubo($1,$2,1,'{}',now(),NULL)`, [mal, PED_SUL])).toMatch('outra unidade')
    expect(await erro(`SELECT triagem_malote_incluir_tubo($1,$2,1,'{}',NULL,NULL)`, [mal, PED])).toMatch(/sem coleta|já está/)
  })
  it('30 °C em Ambiente exige justificativa e registra não conformidade; despacha em trânsito', async () => {
    expect(await erro(`SELECT triagem_malote_fechar($1,'L1',30,'')`, [mal])).toMatch('fora da faixa')
    const f = await um<{ r: any }>(`SELECT triagem_malote_fechar($1,'L1',30,'Sol forte na saída da unidade') r`, [mal])
    expect(f.r.fora_faixa).toBe(true)
    expect(await erro(`SELECT triagem_malote_remover_tubo(id) FROM triagem_malote_tubo LIMIT 1`)).toMatch('malote aberto')
    await db.query(`SELECT triagem_malote_despachar($1,'Motorista Teste')`, [mal])
    expect(await um(`SELECT status, temp_saida_fora_faixa FROM triagem_malote WHERE id=$1`, [mal])).toEqual({ status: 'em_transito', temp_saida_fora_faixa: true })
    expect(await erro(`SELECT triagem_malote_cancelar($1,'teste de cancelar')`, [mal])).toMatch('aberto ou fechado')
  })
  it('auditoria registrou criação, tubos e mudanças de status', async () => {
    const a = await um<{ n: number }>(`SELECT count(*)::int n FROM apoio_auditoria WHERE tabela IN ('triagem_malote','triagem_malote_tubo')`)
    expect(a.n).toBeGreaterThanOrEqual(7)
  })
  it('cancelar devolve os tubos para fora de malote', async () => {
    const r = await um<{ r: any }>(`SELECT triagem_malote_criar($1,$2,NULL,NULL,$3,NULL) r`, [SUL, MATRIZ, AMB])
    await db.query(`SELECT triagem_malote_incluir_tubo($1,$2,1,'{}',now(),NULL)`, [r.r.id, PED_SUL])
    await db.query(`SELECT triagem_malote_cancelar($1,'malote errado')`, [r.r.id])
    expect(await um(`SELECT count(*)::int n FROM triagem_malote_tubo WHERE order_id=$1 AND ativo`, [PED_SUL])).toEqual({ n: 0 })
  })
})

describe('T03 recebimento e triagem', () => {
  let mal = ''
  const REJ = '00000000-0000-4000-8000-0000000000e1', RES = '00000000-0000-4000-8000-0000000000e2', ADIAR = '00000000-0000-4000-8000-0000000000e3'
  const hashDo = (i: number) => generateSampleHash(buildSampleCode('1-01', i, 1))
  it('recebe a 12 °C em Ambiente → não conformidade de temperatura', async () => {
    mal = (await um<{ id: string }>(`SELECT id FROM triagem_malote WHERE numero = 1`)).id
    const r = await um<{ r: any }>(`SELECT triagem_malote_receber($1,'integro',12) r`, [mal])
    expect(r.r.nao_conformidades).toEqual(['Temperatura de transporte fora da faixa'])
  })
  it('bipa 2 de 3, fecha: 1 faltante, divergência e aviso para NORTE', async () => {
    expect((await um<{ r: any }>(`SELECT triagem_conferir_tubo($1,$2,1) r`, [mal, PED])).r.situacao).toBe('recebido')
    expect((await um<{ r: any }>(`SELECT triagem_conferir_tubo($1,$2,2) r`, [mal, PED])).r.situacao).toBe('recebido')
    const f = await um<{ r: any }>(`SELECT triagem_conferencia_fechar($1) r`, [mal])
    expect(f.r).toEqual({ faltantes: 1, sobras: 0 })
    expect((await um(`SELECT status FROM triagem_malote WHERE id=$1`, [mal]))).toEqual({ status: 'recebido_divergencia' })
    const n = await um<{ message: string }>(`SELECT message FROM user_notifications`)
    expect(n.message).toBe(`Tubo ${hashDo(3)} não chegou no malote Nº 1`)
  })
  it('faltante bipado depois baixa a divergência', async () => {
    const r = await um<{ r: any }>(`SELECT triagem_malote_criar($1,$2,NULL,NULL,$3,NULL) r`, [NORTE, MATRIZ, AMB])
    await db.query(`SELECT triagem_malote_incluir_tubo($1,$2,3,'{}',now(),NULL)`, [r.r.id, PED])
    await db.query(`SELECT triagem_malote_fechar($1,NULL,20,NULL)`, [r.r.id])
    await db.query(`SELECT triagem_malote_despachar($1,'Motorista')`, [r.r.id])
    await db.query(`SELECT triagem_malote_receber($1,'integro',20)`, [r.r.id])
    await db.query(`SELECT triagem_conferir_tubo($1,$2,3)`, [r.r.id, PED])
    await db.query(`SELECT triagem_triar($1,3,'aceito',NULL,NULL,'[]',NULL,'ok')`, [PED])
    const b = await um<{ divergencia_baixada_em: string | null }>(`SELECT divergencia_baixada_em FROM triagem_malote_tubo WHERE status='faltante'`)
    expect(b.divergencia_baixada_em).not.toBeNull()
  })
  it('aceita o tubo recebido e recusa triar de novo', async () => {
    await db.query(`SELECT triagem_triar($1,1,'aceito',NULL,NULL,'[{"nome":"BIOQUÍMICA"}]',ARRAY['a'],'ok')`, [PED])
    expect(await erro(`SELECT triagem_triar($1,1,'aceito',NULL,NULL,'[]',NULL,'ok')`, [PED])).toMatch('já triado')
  })
  it('estabilidade vencida não aceita sem rejeitar ou ressalva; motivo da Coleta é recusado', async () => {
    expect(await erro(`SELECT triagem_triar($1,2,'aceito',NULL,NULL,'[]',NULL,'vermelho')`, [PED])).toMatch('Estabilidade vencida')
    expect(await erro(`SELECT triagem_triar($1,2,'rejeitado',$2,NULL,'[]',NULL,'vermelho')`, [PED, ADIAR])).toMatch('motivo da Triagem')
    expect(await erro(`SELECT triagem_triar($1,2,'aceito_ressalva',$2,'',  '[]',NULL,'vermelho')`, [PED, RES])).toMatch('justificativa')
    await db.query(`SELECT triagem_triar($1,2,'rejeitado',$2,NULL,'[]',NULL,'vermelho')`, [PED, REJ])
    expect(await um(`SELECT resultado, motivo_texto FROM triagem_tubo WHERE tubo_indice=2`)).toEqual({ resultado: 'rejeitado', motivo_texto: 'Hemólise' })
  })
  it('tubo de unidade com malote e não recebido não é triado', async () => {
    expect(await erro(`SELECT triagem_triar($1,1,'aceito',NULL,NULL,'[]',NULL,'ok')`, [PED_SUL])).toMatch('não foi recebido')
  })
})
