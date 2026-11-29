import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeEach, describe, expect, it } from 'vitest'

// Pedido novo com "Coletado = Sim" ganha horário da coleta só onde a Triagem está ligada — PGlite isolado.
let db: PGlite
const LIGADA = '00000000-0000-4000-8000-000000000001'
const OUTRA = '00000000-0000-4000-8000-000000000002'
const guias = (exams: any[]) => JSON.stringify([{ id: '1', exams }])
const horarios = async (empresa: string, exams: any[]) =>
  (await db.query<{ h: any }>(`INSERT INTO attendance_orders(company_id,status,lab_guides) VALUES($1,'waiting_collection',$2::jsonb)
    RETURNING jsonb_path_query_array(lab_guides,'$[*].exams[*].collectedAt') h`, [empresa, guias(exams)])).rows[0].h

beforeEach(async () => {
  db = new PGlite()
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated;
    CREATE TABLE triagem_modulo(company_id uuid PRIMARY KEY, ativo boolean);
    INSERT INTO triagem_modulo VALUES('${LIGADA}', true);
    CREATE TABLE attendance_orders(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid, status text, lab_guides jsonb);`)
  await db.exec(readFileSync('drizzle/migrations/0222_coleta_no_cadastro_triagem.sql', 'utf8'))
})

describe('coleta registrada no cadastro', () => {
  it('carimba exame coletado sem horário (interruptor já ligado por padrão) e mantém o status', async () => {
    const h = await horarios(LIGADA, [{ name: 'Hemograma', collected: true }, { name: 'Glicose', collected: true, collectedAt: null }])
    expect(h.every((x: any) => typeof x === 'string' && x.endsWith('Z'))).toBe(true)
    expect((await db.query<{ status: string }>(`SELECT status FROM attendance_orders`)).rows[0].status).toBe('waiting_collection')
  })
  it('não carimba exame não coletado nem troca horário já gravado', async () => {
    const h = await horarios(LIGADA, [{ collected: false }, { collected: true, collectedAt: '2026-12-01T10:00:00.000Z' }])
    expect(h).toEqual(['2026-12-01T10:00:00.000Z'])
  })
  it('nada muda em empresa sem Triagem', async () => {
    expect(await horarios(OUTRA, [{ collected: true }])).toEqual([])
  })
  it('pedido antigo editado não é carimbado', async () => {
    await db.query(`ALTER TABLE attendance_orders DISABLE TRIGGER attendance_orders_coleta_cadastro`)
    await horarios(LIGADA, [{ collected: true }])
    await db.query(`ALTER TABLE attendance_orders ENABLE TRIGGER attendance_orders_coleta_cadastro`)
    const r = await db.query<{ h: any }>(`UPDATE attendance_orders SET status='open' RETURNING jsonb_path_query_array(lab_guides,'$[*].exams[*].collectedAt') h`)
    expect(r.rows[0].h).toEqual([])
  })
})
