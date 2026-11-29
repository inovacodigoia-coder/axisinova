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
    CREATE TABLE triagem_rota(id uuid PRIMARY KEY, company_id uuid, ativo boolean, origem_ids uuid[]);
    CREATE TABLE triagem_condicao_transporte(id uuid PRIMARY KEY, company_id uuid, nome text, temp_min numeric, temp_max numeric, ativo boolean DEFAULT true);
    INSERT INTO triagem_condicao_transporte VALUES('${AMB}','${C}','Ambiente',15,25,true);
    CREATE TABLE patients(id uuid PRIMARY KEY, name text);
    CREATE TABLE attendance_orders(id uuid PRIMARY KEY, company_id uuid, order_number text, protocol text, empresa_seq int, status text,
      origin_id uuid, origin_name text, patient_id uuid, patient_name text, lab_guides jsonb, created_at timestamptz DEFAULT now());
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
