import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeEach, describe, expect, it } from 'vitest'

// Regras por equipamento testadas somente em PGlite descartável, sem gravar no banco operacional.
const IELMO = '72a06bac-d540-4280-943c-e9e9006a1b0b'
const OUTRA = '00000000-0000-4000-8000-000000000002'
const CINCO_PARTES = '00000000-0000-4000-8000-000000000003'
const LAUDO = '00000000-0000-4000-8000-000000000010'
const ABERTO = '00000000-0000-4000-8000-000000000101'
const LIBERADO = '00000000-0000-4000-8000-000000000102'
const OUTRO_ABERTO = '00000000-0000-4000-8000-000000000201'
const migration = () => readFileSync(process.env.HEMO3P_MIGRATION || 'drizzle/migrations/0224_hemo3p_bastonetes_zero_ielmo.sql', 'utf8')
const migrationEquipamento = () => readFileSync(process.env.HEMO3P_EQUIP_MIGRATION || 'drizzle/migrations/0225_hemo3p_regra_por_equipamento.sql', 'utf8')
const params = [
  ['0', 'Leucócitos totais'], ['1', 'Neutrófilos segmentados (%)'], ['2', 'Linfócitos (%)'],
  ['3', 'Monócitos (%)'], ['4', 'Eosinófilos (%)'], ['5', 'Basófilos (%)'], ['9', 'Neutrófilos bastonetes (%)'],
  ['11', 'Neutrófilos segmentados (absoluto)'], ['12', 'Linfócitos (absoluto)'], ['13', 'Monócitos (absoluto)'],
  ['14', 'Eosinófilos (absoluto)'], ['15', 'Basófilos (absoluto)'], ['19', 'Neutrófilos bastonetes (absoluto)'],
].map(([id, name]) => ({ id, name }))
let db: PGlite

async function criaResultado(id: string, companyId: string, status = 'draft') {
  await db.query(`INSERT INTO lab_exam_results(id,company_id,status,laudo_id,exam_ref,exam_name)
    VALUES($1,$2,$3,$4,$5,'Hemograma Completo')`, [id, companyId, status, LAUDO, `${id}:hemograma`])
}
async function valor(id: string, key: string) {
  return (await db.query<{ value: string | null; source: string | null }>(
    `SELECT value,source FROM lab_result_values WHERE result_id=$1 AND parameter_key=$2`, [id, key])).rows[0]
}
async function instrumento(id: string, companyId: string, serial = 'count380') {
  const rows = [
    ['0', 'Leucócitos totais', '5600'], ['2', 'Linfócitos (%)', '52,0'],
    ['10028', 'MID (%)', '15,1'], ['10029', 'Granulócitos (%)', '32,9'],
  ]
  for (const [key, name, value] of rows) {
    await db.query(`INSERT INTO lab_result_values(company_id,result_id,parameter_key,parameter_name,value,instrument_value,source,instrument_code)
      VALUES($1,$2,$3,$4,$5,$5,'instrument',$6)`, [companyId, id, key, name, value, serial])
  }
}

beforeEach(async () => {
  db = new PGlite()
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE TABLE lab_settings(company_id uuid PRIMARY KEY, hemo3p_estimativa_ativa boolean NOT NULL DEFAULT false,
      hemo3p_limite_leucocitos numeric NOT NULL DEFAULT 9000, hemo3p_limite_mid numeric NOT NULL DEFAULT 15);
    CREATE TABLE lab_equipments(company_id uuid, serial_number text, is_active boolean, differential_type text);
    CREATE TABLE exam_laudos(id uuid PRIMARY KEY, parameters jsonb);
    CREATE TABLE exams(id uuid, company_id uuid, parameters jsonb);
    CREATE TABLE lab_exam_results(id uuid PRIMARY KEY, company_id uuid, status text, laudo_id uuid,
      exam_catalog_id uuid, exam_ref text, exam_name text);
    CREATE TABLE lab_result_values(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid, result_id uuid,
      parameter_key text, parameter_name text, value text, instrument_value text, source text, instrument_code text,
      updated_at timestamptz DEFAULT now(), UNIQUE(result_id,parameter_key));`)
  await db.exec(readFileSync('drizzle/migrations/0209_hemograma_3_partes_automatico.sql', 'utf8'))
  await db.exec(readFileSync('drizzle/migrations/0223_hemo3p_sem_limites.sql', 'utf8'))
  await db.query(`INSERT INTO lab_settings(company_id,hemo3p_estimativa_ativa,hemo3p_limite_mid)
    VALUES($1,true,16),($2,false,16)`, [IELMO, OUTRA])
  await db.query(`UPDATE lab_settings SET hemo3p_sem_limites=true`)
  await db.query(`INSERT INTO lab_equipments VALUES($1,'count380',true,'3 partes'),($2,'count380',true,'3 partes')`, [IELMO, OUTRA])
  await db.query(`INSERT INTO exam_laudos VALUES($1,$2::jsonb)`, [LAUDO, JSON.stringify(params)])
  await criaResultado(ABERTO, IELMO)
  await criaResultado(LIBERADO, IELMO, 'released')
  await criaResultado(OUTRO_ABERTO, OUTRA)
  for (const [id, company, value] of [[ABERTO, IELMO, '0'], [LIBERADO, IELMO, '1'], [OUTRO_ABERTO, OUTRA, '0']] as const) {
    await db.query(`INSERT INTO lab_result_values(company_id,result_id,parameter_key,parameter_name,value,source)
      VALUES($1,$2,'9','Neutrófilos bastonetes (%)',$3,'manual')`, [company, id, value])
    await instrumento(id, company)
  }
  await db.exec(migration())
  await db.exec(migrationEquipamento())
})

describe('regra decidida pelo equipamento de 3 ou 5 partes', () => {
  it('pedido aberto recebe zero estimado e o diferencial fecha 100%', async () => {
    expect(await valor(ABERTO, '9')).toEqual({ value: '0', source: 'estimado_3_partes' })
    expect((await valor(ABERTO, '19')).value).toBe('0')
    const total = (await db.query<{ total: string }>(`SELECT sum(value::numeric)::text total FROM lab_result_values
      WHERE result_id=$1 AND parameter_key IN ('1','2','3','4','5','9')`, [ABERTO])).rows[0].total
    expect(total).toBe('100')
  })
  it('laudo liberado não é alterado', async () => {
    expect(await valor(LIBERADO, '9')).toEqual({ value: '1', source: 'manual' })
    expect(await valor(LIBERADO, '1')).toBeUndefined()
  })
  it('empresa ainda não liberada não recebe a estimativa', async () => {
    expect(await valor(OUTRO_ABERTO, '9')).toEqual({ value: '0', source: 'manual' })
    expect(await valor(OUTRO_ABERTO, '1')).toBeUndefined()
    expect((await db.query<{ status: string }>(`SELECT hemo3p_estimar($1) status`, [OUTRO_ABERTO])).rows[0].status).toBe('desligado')
  })
  it('ao liberar outra empresa, o mesmo aparelho 3 partes herda toda a regra sem outra configuração', async () => {
    await db.query(`UPDATE lab_settings SET hemo3p_estimativa_ativa=true WHERE company_id=$1`, [OUTRA])
    expect((await db.query<{ status: string }>(`SELECT hemo3p_estimar($1) status`, [OUTRO_ABERTO])).rows[0].status).toBe('aplicado')
    expect(await valor(OUTRO_ABERTO, '9')).toEqual({ value: '0', source: 'estimado_3_partes' })
    expect((await valor(OUTRO_ABERTO, '1')).source).toBe('estimado_3_partes')
  })
  it('aparelho de 5 partes não recebe a estimativa de 3 partes', async () => {
    const id = '00000000-0000-4000-8000-000000000301'
    await db.query(`INSERT INTO lab_settings(company_id,hemo3p_estimativa_ativa) VALUES($1,true)`, [CINCO_PARTES])
    await db.query(`INSERT INTO lab_equipments VALUES($1,'vida860',true,'5 partes')`, [CINCO_PARTES])
    await criaResultado(id, CINCO_PARTES)
    await instrumento(id, CINCO_PARTES, 'vida860')
    expect((await db.query<{ status: string }>(`SELECT hemo3p_estimar($1) status`, [id])).rows[0].status).toBe('nao_3_partes')
    expect(await valor(id, '9')).toBeUndefined()
    expect(await valor(id, '1')).toBeUndefined()
  })
  it('limites antigos não interferem na regra do aparelho de 3 partes', async () => {
    await db.query(`UPDATE lab_settings SET hemo3p_sem_limites=false,hemo3p_limite_leucocitos=1,hemo3p_limite_mid=1 WHERE company_id=$1`, [IELMO])
    expect((await db.query<{ status: string }>(`SELECT hemo3p_estimar($1) status`, [ABERTO])).rows[0].status).toBe('aplicado')
  })
  it('novo resultado com bastonetes manual zero não fica bloqueado como lâmina', async () => {
    const id = '00000000-0000-4000-8000-000000000103'
    await criaResultado(id, IELMO)
    await db.query(`INSERT INTO lab_result_values(company_id,result_id,parameter_key,parameter_name,value,source)
      VALUES($1,$2,'9','Neutrófilos bastonetes (%)','0','manual')`, [IELMO, id])
    await instrumento(id, IELMO)
    expect(await valor(id, '9')).toEqual({ value: '0', source: 'estimado_3_partes' })
    expect((await valor(id, '1')).source).toBe('estimado_3_partes')
  })
  it('bastonetes manual diferente de zero continua sendo preservado como lâmina', async () => {
    const id = '00000000-0000-4000-8000-000000000104'
    await criaResultado(id, IELMO)
    await db.query(`INSERT INTO lab_result_values(company_id,result_id,parameter_key,parameter_name,value,source)
      VALUES($1,$2,'9','Neutrófilos bastonetes (%)','1','manual')`, [IELMO, id])
    await instrumento(id, IELMO)
    expect(await valor(id, '9')).toEqual({ value: '1', source: 'manual' })
    expect(await valor(id, '1')).toBeUndefined()
  })
})
