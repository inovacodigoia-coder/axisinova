import { beforeAll, afterAll, beforeEach, afterEach, describe, it, expect } from 'vitest'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync, existsSync, readdirSync } from 'node:fs'

const cid = '00000000-0000-0000-0000-000000000001'
const uCentral = '00000000-0000-0000-0000-000000000010', uNorte = '00000000-0000-0000-0000-000000000011', uSul = '00000000-0000-0000-0000-000000000012'
const med = '00000000-0000-0000-0000-000000000020'
const itens = Array.from({ length: 10 }, (_, i) => `00000000-0000-0000-0000-0000000001${String(i).padStart(2, '0')}`)
const central = 'farmacia_central_' + cid.replace(/-/g, '')
const ALL = ['farmacia_multi.catalogo.ver', 'farmacia_multi.solicitacoes.criar', 'farmacia_multi.solicitacoes.ver', 'farmacia_multi.solicitacoes.aprovar', 'farmacia_multi.solicitacoes.recusar', 'farmacia_multi.envio.criar', 'farmacia_multi.movimentos.ver', 'farmacia_multi.estoque.ajustar', 'farmacia_multi.alertas.configurar']
let db: PGlite
const scalar = async <T,>(sql: string, args: unknown[] = []) => (await db.query<{ v: T }>(sql, args)).rows[0]?.v
const as = async (uid: string, manager = false) => db.exec(`RESET ROLE; SET test.uid='${uid}'; SET test.admin='${manager}'; SET test.permissions='true'; SET test.company='${cid}'; SET test.super='false'; SET ROLE authenticated;`)
const root = async () => db.exec(`RESET ROLE; SET test.uid='${uCentral}'; SET test.admin='true'; SET test.super='true';`)
const migration = (prefix: string) => {
  const dir = 'drizzle/migrations'
  const f = readdirSync(dir).find(n => n.startsWith(prefix) && n.endsWith('.sql'))
  return readFileSync(`${dir}/${f}`, 'utf8')
}
const saldo = async (local: string, item = itens[0]) => { await root(); const v = await scalar<string>('select quantidade::text v from almox_saldos where item_id=$1 and local=$2', [item, local]); return Number(v ?? 0) }
let norte = '', sul = ''
const fails = async (sql: string, args: unknown[], re: RegExp) => {
  await db.exec('SAVEPOINT f')
  let msg = ''
  try { await db.query(sql, args) } catch (e) { msg = (e as Error).message }
  await db.exec('ROLLBACK TO SAVEPOINT f')
  expect(msg).toMatch(re)
}

describe('Etapa 4 — BI da Farmácia (PostgreSQL isolado)', () => {
  beforeAll(async () => {
    db = new PGlite()
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth; CREATE SCHEMA private;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT nullif(current_setting('test.uid',true),'')::uuid$$;
      CREATE FUNCTION private.is_super_admin() RETURNS boolean LANGUAGE sql AS $$SELECT current_setting('test.super',true)='true'$$;
      GRANT USAGE ON SCHEMA auth,private,public TO authenticated;
      CREATE FUNCTION get_user_company_id(uuid) RETURNS uuid LANGUAGE sql AS $$SELECT nullif(current_setting('test.company',true),'')::uuid$$;
      CREATE FUNCTION is_company_manager(uuid) RETURNS boolean LANGUAGE sql AS $$SELECT coalesce(current_setting('test.admin',true),'false')='true'$$;
      CREATE FUNCTION perm_modulo(text,text) RETURNS boolean LANGUAGE sql AS $$SELECT coalesce(current_setting('test.permissions',true),'false')='true'$$;
      CREATE FUNCTION almox_setor_acesso(text) RETURNS boolean LANGUAGE sql AS $$SELECT false$$;
      CREATE FUNCTION almox_permissao(text) RETURNS boolean LANGUAGE sql AS $$SELECT false$$;
      CREATE TABLE companies(id uuid primary key);
      CREATE TABLE profiles(id uuid primary key,company_id uuid,is_active boolean default true);
      CREATE TABLE company_sectors(id text primary key,company_id uuid,name text,is_active boolean default true,description text,allowed_profile_ids text[] default '{}',allowed_queue_types text[] default '{}',allowed_deadline_profile_ids text[] default '{}',module_overrides jsonb default '{}');
      CREATE TABLE sector_users(user_id uuid,sector_id text,company_id uuid);
      ALTER TABLE sector_users ENABLE ROW LEVEL SECURITY;
      GRANT SELECT,INSERT,UPDATE,DELETE ON sector_users TO authenticated;
      GRANT SELECT ON profiles,company_sectors TO authenticated;
      CREATE POLICY "Company members can add sector users" ON sector_users FOR INSERT TO authenticated WITH CHECK(true);
      CREATE POLICY "Company members can remove sector users" ON sector_users FOR DELETE TO authenticated USING(true);
      CREATE POLICY "Company members can update sector users" ON sector_users FOR UPDATE TO authenticated USING(true) WITH CHECK(true);
      CREATE POLICY sector_users_sel ON sector_users FOR SELECT TO authenticated USING(true);
      CREATE TABLE access_profiles(id text,company_id uuid,is_active boolean,permissions jsonb);
      CREATE TABLE apoio_auditoria(id uuid default gen_random_uuid(), company_id uuid,antes jsonb,depois jsonb,usuario_id uuid);
      CREATE FUNCTION apoio_auditar() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN RETURN NEW; END$$;
      CREATE TABLE farmacia_medicamentos(id uuid primary key,company_id uuid,codigo int,ativo boolean,unidade text,custo numeric,apresentacao text);
      CREATE TABLE almox_itens(id uuid primary key,company_id uuid,nome text,categoria text default 'medicamento',medicamento_id uuid,unidade text,ativo boolean,dados_medicamento jsonb default '{}');
      CREATE TABLE prescriptions(id uuid primary key default gen_random_uuid(),company_id uuid,occupancy_id uuid,bed_id uuid,patient_name text,origem text default 'leito',appointment_ref text,created_by uuid);
      CREATE TABLE beds(id uuid primary key,name text);
      CREATE TABLE prescription_items(id uuid primary key default gen_random_uuid(),company_id uuid,prescription_id uuid,medicamento_id uuid,medication text,dose text,quantidade_dispensada numeric);
      CREATE TABLE pharmacy_dispensations(id uuid primary key default gen_random_uuid(),company_id uuid,prescription_id uuid,status text default 'pending',created_at timestamptz default now(),dispensed_by uuid,dispensed_at timestamptz,solicitante text,retirado_por text,setor_solicitante text);
      CREATE TABLE bed_occupancies(id uuid primary key,company_id uuid,hospital_episode_id uuid,patient_id uuid);
      CREATE TABLE bi_consumo_itens(company_id uuid,hospital_episode_id uuid,patient_id uuid,tipo text,item_codigo text,item_nome text,quantidade numeric,dose text,administrado_em timestamptz,valor_unitario numeric,sem_valor_cadastrado boolean,origem_tabela text,origem_id uuid,detalhes jsonb);
      CREATE TABLE almox_saldos(id uuid primary key default gen_random_uuid(),company_id uuid,item_id uuid,local text,setor_id text,quantidade numeric default 0 check(quantidade>=0),unique(company_id,item_id,local));
      CREATE TABLE almox_movimentos(id uuid primary key default gen_random_uuid(),company_id uuid,item_id uuid,origem text,destino text,setor_id text,quantidade numeric,ator uuid,solicitacao_id uuid,created_at timestamptz default now());
      CREATE TABLE almox_solicitacoes(id uuid primary key default gen_random_uuid(),company_id uuid,setor_id text,destino text);
      CREATE FUNCTION almox_movimento_imutavel() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN RAISE EXCEPTION 'Movimento imutável'; END$$;
      CREATE TRIGGER almox_movimento_imutavel BEFORE DELETE OR UPDATE ON almox_movimentos FOR EACH ROW EXECUTE FUNCTION almox_movimento_imutavel();
      ALTER TABLE almox_saldos ENABLE ROW LEVEL SECURITY; ALTER TABLE almox_movimentos ENABLE ROW LEVEL SECURITY; ALTER TABLE pharmacy_dispensations ENABLE ROW LEVEL SECURITY;
      GRANT SELECT ON almox_saldos,almox_movimentos,pharmacy_dispensations,almox_itens TO authenticated;
      CREATE POLICY almox_saldos_ler ON almox_saldos FOR SELECT TO authenticated USING(true);
      CREATE POLICY almox_movimentos_ler ON almox_movimentos FOR SELECT TO authenticated USING(true);
      CREATE POLICY pharmacy_dispensations_sel ON pharmacy_dispensations FOR SELECT TO authenticated USING(true);
      INSERT INTO companies VALUES('${cid}');
      INSERT INTO profiles(id,company_id) VALUES('${uCentral}','${cid}'),('${uNorte}','${cid}'),('${uSul}','${cid}');
      INSERT INTO access_profiles VALUES('perfil','${cid}',true,'${JSON.stringify({ farmacia_multi: ALL })}');
      INSERT INTO company_sectors(id,company_id,name,allowed_profile_ids) VALUES('geral','${cid}','Geral',ARRAY['perfil']);
      INSERT INTO sector_users VALUES('${uCentral}','geral','${cid}'),('${uNorte}','geral','${cid}'),('${uSul}','geral','${cid}');
      INSERT INTO farmacia_medicamentos VALUES('${med}','${cid}',1,true,'comprimido',0.5,'500 mg');
      ${itens.map((id, i) => `INSERT INTO almox_itens(id,company_id,nome,medicamento_id,unidade,ativo) VALUES('${id}','${cid}','Item ${i}',${i === 0 ? `'${med}'` : 'null'},'un',true);`).join('\n')}
      ${itens.map(id => `INSERT INTO almox_saldos(company_id,item_id,local,quantidade) VALUES('${cid}','${id}','farmacia',100);`).join('\n')}
      SET test.uid='${uCentral}'; SET test.admin='true'; SET test.permissions='true'; SET test.company='${cid}'; SET test.super='true';`)
    for (const p of ['0235', '0236', '0237', '0238', '0239']) await db.exec(migration(p))
    await db.exec(process.env.MIG_0240 && existsSync(process.env.MIG_0240) ? readFileSync(process.env.MIG_0240, 'utf8') : migration('0240'))
    await db.exec(`CREATE FUNCTION prescription_create_atendimento(_r text,_n text,_d text,_o text,_i jsonb) RETURNS uuid LANGUAGE plpgsql AS $$DECLARE pid uuid; BEGIN SELECT id INTO pid FROM prescriptions WHERE origem='atendimento' AND appointment_ref=_r; IF FOUND THEN RETURN pid; END IF; INSERT INTO prescriptions(company_id,patient_name,origem,appointment_ref) VALUES(get_user_company_id(auth.uid()),_n,'atendimento',_r) RETURNING id INTO pid; INSERT INTO pharmacy_dispensations(company_id,prescription_id) VALUES(get_user_company_id(auth.uid()),pid); RETURN pid; END$$;`)
    for (const p of ['0241', '0242', '0243', '0244', '0245']) await db.exec(migration(p))
    await db.exec(`ALTER TABLE farmacia_medicamentos ADD COLUMN nome text; UPDATE farmacia_medicamentos SET nome='Dipirona'; UPDATE almox_itens SET unidade='comprimido' WHERE medicamento_id IS NOT NULL;
      ALTER TABLE profiles ADD COLUMN full_name text;
      CREATE TABLE patients(id uuid primary key default gen_random_uuid(),company_id uuid,name text,cpf text,birth_date date,phone text,address_data jsonb,convenios jsonb default '[]',registered_by uuid,status text);
      GRANT SELECT ON patients TO authenticated;
      CREATE TABLE farmacia_medicamento_custos(company_id uuid,medicamento_id uuid,custo_anterior numeric,custo_novo numeric,alterado_por uuid);
      UPDATE access_profiles SET permissions=jsonb_set(permissions,'{farmacia_multi}',(permissions->'farmacia_multi')||'["farmacia_multi.balcao.dispensar","farmacia_multi.balcao.configurar"]');`)
    await db.exec(migration('0247')); await db.exec(process.env.MIG_0249 ? readFileSync(process.env.MIG_0249, 'utf8') : migration('0249')); await db.exec(`UPDATE access_profiles SET permissions=jsonb_set(permissions,'{farmacia_multi}',(permissions->'farmacia_multi')||'["farmacia_multi.bi.ver"]')`)
    norte = (await scalar<string>('select farmacia_setor_salvar(null,$1) v', [JSON.stringify({ name: 'Unidade Norte', farmacia_subtipo: 'unidade' })]))!
    sul = (await scalar<string>('select farmacia_setor_salvar(null,$1) v', [JSON.stringify({ name: 'Unidade Sul', farmacia_subtipo: 'unidade' })]))!
    await db.query(`insert into farmacia_usuarios(company_id,farmacia_id,user_id) values($1,$2,$3),($1,$4,$5),($1,$6,$7)`, [cid, central, uCentral, norte, uNorte, sul, uSul])
    await db.exec(`update almox_saldos set farmacia_id='${central}' where local='farmacia'`)
  }, 60000)
  afterAll(async () => { await db.close() })
  beforeEach(async () => { await root(); await db.exec('BEGIN') })
  afterEach(async () => { await db.exec('ROLLBACK; RESET ROLE') })
  const ligar = async (codes = ALL) => { await root(); for (const c of codes) await db.query('select farmacia_funcao_definir($1,$2,true)', [cid, c]) }

  const BALCAO = [...ALL, 'farmacia_multi.balcao.dispensar', 'farmacia_multi.balcao.configurar']
  const diasAtras = (n: number) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10)
  const prepararNorte = async (qtd = 20) => {
    await ligar(BALCAO); await as(uCentral)
    await db.query('select farmacia_remessa_enviar($1,$2,null)', [norte, JSON.stringify([{ item_id: itens[0], quantidade: qtd }])])
    await as(uNorte)
    return (await scalar<string>('select farmacia_balcao_paciente_criar($1,$2) v', [norte, JSON.stringify({ nome: 'Paciente Fictício Balcão', cpf: '123.456.789-09', cns: '898001234567890', nascimento: '1980-05-01', telefone: '84999990000', municipio: 'Natal' })]))!
  }
  const receita = (pid: string, extra: Record<string, unknown> = {}, item: Record<string, unknown> = {}) => JSON.stringify({
    patient_id: pid, receita_tipo: 'medica', receita_origem: 'sus', receita_emissao: diasAtras(5), uso_continuo: false,
    prescritor_nome: 'Dra. Fictícia', prescritor_conselho: 'CRM', prescritor_numero: '1234', prescritor_uf: 'RN',
    documentos: ['receita_legivel', 'documento_foto'], itens: [{ medicamento_id: med, prescrita: 10, dispensada: 5, posologia: '1 cp 8/8h', ...item }], ...extra })

  const BI = [...BALCAO, 'farmacia_multi.bi.ver']
  const hoje = new Date().toISOString().slice(0, 10), de = diasAtras(9)
  type Resumo = { cards: Record<string, number>; por_unidade: { unidade: string; recebido: number; dispensado: number; saldo: number }[] | null; cobertura: { farmacia: string; item: string; saldo: number; consumo: number; dias: number | null }[] }
  const resumo = async (ativa: string, filtro: string | null = null) => (await scalar<Resumo>('select farmacia_bi_resumo($1,$2,$3,$4) v', [ativa, filtro, de, hoje]))!
  const cenario = async () => {
    const pid = await prepararNorte(20)
    await ligar(BI); await as(uNorte)
    await db.query('select farmacia_balcao_registrar($1,$2)', [norte, receita(pid)])
    await db.query('select farmacia_estoque_ajustar($1,$2,$3,$4)', [norte, itens[0], -1, 'Perda fictícia'])
    await as(uCentral)
    await db.query('select farmacia_estoque_ajustar($1,$2,$3,$4)', [central, itens[0], 3, 'Contagem fictícia'])
  }

  it('com a função desligada o BI não abre', async () => {
    await ligar(); await as(uCentral)
    await fails('select farmacia_bi_resumo($1,null,$2,$3)', [central, de, hoje], /Função inativa/)
  })

  it('Central vê todas: entradas, saídas, dispensação, transferências e visão por Unidade', async () => {
    await cenario(); await as(uCentral)
    const r = await resumo(central)
    expect(r.cards).toMatchObject({ entradas: 23, saidas: 26, dispensacoes: 1, dispensado_qtd: 5, transf_enviadas: 20, transf_recebidas: 20, ajustes: 2 })
    expect(r.por_unidade!.find(u => u.unidade === 'Unidade Norte')).toMatchObject({ recebido: 20, dispensado: 5, saldo: 14 })
    expect(r.cobertura.find(c => c.farmacia === 'Unidade Norte' && c.item === 'Item 0')).toMatchObject({ saldo: 14, consumo: 5, dias: 28 })
    expect(r.cobertura.find(c => c.item === 'Item 5')).toMatchObject({ consumo: 0, dias: null })
  })

  it('conciliação: saldo inicial + entradas − saídas = saldo final, por farmácia e item', async () => {
    await cenario(); await as(uCentral)
    const c = (await scalar<{ divergentes: number; linhas: { farmacia: string; item: string; inicial: number; entradas: number; saidas: number; final: number; confere: boolean | null }[] }>('select farmacia_bi_conciliacao($1,null,$2,$3,null,500) v', [central, de, hoje]))!
    expect(c.divergentes).toBe(0)
    for (const l of c.linhas) expect(l.inicial + l.entradas - l.saidas).toBe(l.final)
    expect(c.linhas.find(l => l.farmacia === 'Unidade Norte' && l.item === 'Item 0')).toMatchObject({ inicial: 0, entradas: 20, saidas: 6, final: 14, confere: true })
    expect(c.linhas.find(l => l.farmacia !== 'Unidade Norte' && l.item === 'Item 0')).toMatchObject({ inicial: 100, entradas: 3, saidas: 20, final: 83, confere: true })
  })

  it('Norte vê só a Norte e nunca a Central ou a Sul', async () => {
    await cenario(); await as(uNorte)
    const r = await resumo(norte)
    expect(r.cards).toMatchObject({ entradas: 20, saidas: 6 }); expect(r.por_unidade).toBeNull()
    const m = (await scalar<{ total: number; linhas: { farmacia: string }[] }>('select farmacia_bi_movimentos($1,null,$2,$3) v', [norte, de, hoje]))!
    expect(m.total).toBe(3); expect(new Set(m.linhas.map(l => l.farmacia))).toEqual(new Set(['Unidade Norte']))
    await fails('select farmacia_bi_resumo($1,$2,$3,$4)', [norte, central, de, hoje], /Sem acesso/)
    await fails('select farmacia_bi_resumo($1,$2,$3,$4)', [norte, sul, de, hoje], /Sem acesso/)
    await fails('select farmacia_bi_resumo($1,null,$2,$3)', [central, de, hoje], /Sem acesso/)
    await fails('select farmacia_bi_movimentos($1,null,$2,$3)', [sul, de, hoje], /Sem acesso/)
  })

  it('exportação exige "Exportar BI da Farmácia"', async () => {
    await cenario(); await as(uCentral)
    expect((await scalar<{ exportar: boolean }>('select farmacia_bi_opcoes($1) v', [central]))!.exportar).toBe(false)
    await fails('select farmacia_bi_movimentos($1,null,$2,$3,null,null,5000,0,true)', [central, de, hoje], /Função inativa/)
    await ligar([...BI, 'farmacia_multi.bi.exportar'])
    await db.query(`update access_profiles set permissions=jsonb_set(permissions,'{farmacia_multi}',(permissions->'farmacia_multi')||'["farmacia_multi.bi.exportar"]')`)
    await as(uCentral)
    expect((await scalar<{ exportar: boolean }>('select farmacia_bi_opcoes($1) v', [central]))!.exportar).toBe(true)
    expect((await scalar<{ total: number }>('select farmacia_bi_movimentos($1,null,$2,$3,null,null,5000,0,true) v', [central, de, hoje]))!.total).toBe(5)
  })

  it('classifica entrada do Almoxarifado sem tipo como entrada', async () => {
    await ligar(BI); await root()
    await db.query(`insert into almox_movimentos(company_id,item_id,origem,destino,quantidade,farmacia_id) values($1,$2,'almoxarifado','farmacia',7,$3)`, [cid, itens[2], central])
    await as(uCentral)
    const m = (await scalar<{ linhas: { classe: string; sentido: number }[] }>('select farmacia_bi_movimentos($1,null,$2,$3,null,$4) v', [central, de, hoje, 'entrada_almoxarifado']))!
    expect(m.linhas).toEqual([expect.objectContaining({ classe: 'entrada_almoxarifado', sentido: 1 })])
  })
  it('volume de teste: 20 mil movimentações agregadas no banco', async () => {
    await ligar(BI); await root()
    await db.query(`insert into almox_movimentos(company_id,item_id,origem,destino,quantidade,farmacia_id,farmacia_tipo,created_at)
      select $1,($2::uuid[])[1+g%10],'farmacia:'||$3,'dispensacao',1,$3,'dispensacao',now()-((g%9)||' days')::interval from generate_series(1,20000) g`, [cid, itens, norte])
    await as(uCentral)
    const t0 = performance.now()
    const r = await resumo(central)
    const m = (await scalar<{ total: number; linhas: unknown[] }>('select farmacia_bi_movimentos($1,null,$2,$3) v', [central, de, hoje]))!
    const ms = performance.now() - t0
    console.log(`BI com 20.000 movimentações: ${Math.round(ms)} ms`)
    expect(r.cards.dispensacoes).toBe(20000); expect(m.total).toBe(20000); expect(m.linhas).toHaveLength(50)
  })
})
