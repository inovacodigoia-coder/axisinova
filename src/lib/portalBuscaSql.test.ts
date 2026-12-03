import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const C = '00000000-0000-4000-8000-000000000001'
const O = '00000000-0000-4000-8000-000000000010'
const P = '00000000-0000-4000-8000-000000000020'
let db: PGlite
interface Payload { ok: boolean; error?: string; orders: { id: string; patient_name: string; exams: { blocked: boolean; status: string }[] }[] }
const buscar = async (nome = '', inicio = '2026-12-03', fim = '2026-12-03', code = 'LOCAL', password = '1234') =>
  (await db.query<{ r: Payload }>('SELECT portal_fetch($1,$2,$3,$4::date,$5::date) r', [code, password, nome, inicio, fim])).rows[0].r

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE TABLE attendance_orders(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid, origin_id uuid,
      origin_name text, status text, lab_guides jsonb, patient_name text, patient_id uuid, doctor_id uuid, protocol text,
      order_number text, delivery_date timestamptz, doctor_name text, convenio_name text, created_at timestamptz);
    CREATE TABLE lab_exam_results(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid, exam_ref text, exam_name text,
      exam_code text, status text, typed_at timestamptz, released_at timestamptz, portal_blocked_types text[]);
    CREATE TABLE external_accesses(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid, type text, name text,
      status text DEFAULT 'active', access_code text, origin_id uuid, doctor_id uuid, patient_id uuid, partner_origin_ids uuid[]);
    CREATE TABLE company_branding(company_id uuid, brand_name text, logo_url text);
    CREATE TABLE companies(id uuid, name text);
    CREATE FUNCTION portal__verificar(code text, password text, action text) RETURNS jsonb LANGUAGE sql AS $$
      SELECT coalesce((SELECT jsonb_build_object('ok',true,'id',id) FROM external_accesses
        WHERE access_code=code AND status='active' AND password='1234'),jsonb_build_object('ok',false,'error','invalid_password'))
    $$;
    INSERT INTO external_accesses(company_id,type,name,access_code,origin_id,patient_id,doctor_id,partner_origin_ids)
    SELECT '${C}',type,type,code,'${O}','${P}','${P}',ARRAY['${O}']::uuid[]
      FROM (VALUES ('local','LOCAL'),('parceiro','PARCEIRO'),('medico','MEDICO'),('paciente','PACIENTE')) t(type,code);
    INSERT INTO attendance_orders(company_id,origin_id,patient_id,doctor_id,status,patient_name,created_at,lab_guides)
      VALUES ('${C}','${O}','${P}','${P}','completed','JOÃO GABRIEL','2026-08-12 12:00Z','[{"exams":[{"id":"hemo","name":"Hemograma"}]}]'),
      ('${C}','${O}','${P}','${P}','waiting','Joao Gabriel','2026-12-03 03:00Z','[]'),
      ('${C}','${O}','${P}','${P}','waiting','MARIA','2026-12-04 02:59:59Z','[]'),
      ('${C}','${O}','${P}','${P}','waiting','FORA','2026-12-04 03:00Z','[]'),
      ('${C}','${O}','${P}','${P}','waiting','ANTES','2026-12-03 02:59:59Z','[]'),
      ('${C}','00000000-0000-4000-8000-000000000099',null,null,'waiting','JOÃO OUTRA ORIGEM','2026-12-03 12:00Z','[]'),
      ('00000000-0000-4000-8000-000000000099','${O}','${P}','${P}','waiting','JOÃO OUTRA EMPRESA','2026-12-03 12:00Z','[]'),
      ('${C}','${O}','${P}','${P}','deleted','JOÃO DELETED','2026-12-03 12:00Z','[]');
    INSERT INTO lab_exam_results(order_id,exam_ref,exam_name,status,portal_blocked_types)
      SELECT id,id::text||':hemo','Hemograma','released',ARRAY['local'] FROM attendance_orders WHERE patient_name='JOÃO GABRIEL';
    INSERT INTO attendance_orders(company_id,origin_id,status,patient_name,created_at,lab_guides)
      SELECT '${C}','${O}','waiting','PACIENTE '||n,'2026-12-03 12:00Z'::timestamptz,'[]'::jsonb FROM generate_series(1,105) n;
  `)
  await db.exec(readFileSync('drizzle/migrations/0226_portal_busca_nome_periodo.sql', 'utf8'))
})
afterAll(async () => { await db.close() })

describe('Portal: busca no servidor com escopo original', () => {
  it('João/Joao encontra todos os atendimentos autorizados, inclusive de agosto fora do filtro', async () => {
    const semAcento = await buscar('Joao Gabriel', '2026-12-01', '2026-12-01')
    const comAcento = await buscar('João Gabriel')
    expect(semAcento.orders.map(o => o.id)).toEqual(comAcento.orders.map(o => o.id))
    expect(semAcento.orders).toHaveLength(2)
    expect(semAcento.orders[1].patient_name).toBe('JOÃO GABRIEL')
  })
  it('aplica período inclusivo em Brasília sem cortar em 100 pedidos', async () => {
    const res = await buscar()
    expect(res.orders).toHaveLength(107)
    expect(res.orders.some(o => o.patient_name === 'MARIA')).toBe(true)
    expect(res.orders.some(o => o.patient_name === 'Joao Gabriel')).toBe(true)
    expect(res.orders.some(o => ['ANTES','FORA'].includes(o.patient_name))).toBe(false)
  })
  it('aceita 30 dias e recusa 31, inclusive chamadas diretas', async () => {
    expect((await buscar('', '2026-11-04', '2026-12-03')).ok).toBe(true)
    expect((await buscar('', '2026-11-03', '2026-12-03')).error).toBe('invalid_period')
  })
  it('nome tem prioridade mesmo com período maior que 30 dias', async () => {
    expect((await buscar('Joao Gabriel', '2026-01-01', '2026-12-03')).orders).toHaveLength(2)
  })
  it('não mostra outra origem, outra empresa nem atendimento excluído', async () => {
    for (const code of ['LOCAL','PARCEIRO','MEDICO']) {
      expect((await buscar('Joao', undefined, undefined, code)).orders).toHaveLength(2)
    }
  })
  it('senha incorreta ou acesso inativo não retorna pacientes', async () => {
    expect((await buscar('Joao', undefined, undefined, 'LOCAL', '9999')).ok).toBe(false)
    await db.exec("UPDATE external_accesses SET status='inactive' WHERE access_code='LOCAL'")
    expect((await buscar('Joao')).ok).toBe(false)
    await db.exec("UPDATE external_accesses SET status='active' WHERE access_code='LOCAL'")
  })
  it('preserva status liberado e bloqueio de visualização', async () => {
    expect((await buscar('Joao Gabriel')).orders[1].exams).toMatchObject([{ status: 'released', blocked: true }])
  })
  it('paciente conserva seu histórico sem filtro de data ou nome', async () => {
    const res = await buscar('inexistente', undefined, undefined, 'PACIENTE')
    expect(res.orders).toHaveLength(5)
    expect(res.orders.some(o => o.patient_name === 'JOÃO GABRIEL')).toBe(true)
  })
})
