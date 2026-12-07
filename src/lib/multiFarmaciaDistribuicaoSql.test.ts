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

describe('Etapa 3 — distribuição Central → Unidade (PostgreSQL isolado)', () => {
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
    norte = (await scalar<string>('select farmacia_setor_salvar(null,$1) v', [JSON.stringify({ name: 'Unidade Norte', farmacia_subtipo: 'unidade' })]))!
    sul = (await scalar<string>('select farmacia_setor_salvar(null,$1) v', [JSON.stringify({ name: 'Unidade Sul', farmacia_subtipo: 'unidade' })]))!
    await db.query(`insert into farmacia_usuarios(company_id,farmacia_id,user_id) values($1,$2,$3),($1,$4,$5),($1,$6,$7)`, [cid, central, uCentral, norte, uNorte, sul, uSul])
    await db.exec(`update almox_saldos set farmacia_id='${central}' where local='farmacia'`)
  }, 60000)
  afterAll(async () => { await db.close() })
  beforeEach(async () => { await root(); await db.exec('BEGIN') })
  afterEach(async () => { await db.exec('ROLLBACK; RESET ROLE') })
  const ligar = async (codes = ALL) => { await root(); for (const c of codes) await db.query('select farmacia_funcao_definir($1,$2,true)', [cid, c]) }

  it('com funções desligadas nada novo funciona, mesmo marcado no perfil', async () => {
    await as(uNorte)
    await fails('select * from farmacia_catalogo_solicitacao()', [], /Função inativa/)
    await fails('select farmacia_solicitacao_criar($1,\'normal\',null,$2)', [norte, JSON.stringify([{ item_id: itens[0], quantidade: 1 }])], /Função inativa/)
    await as(uCentral)
    await fails('select farmacia_remessa_enviar($1,$2,null)', [sul, JSON.stringify([{ item_id: itens[0], quantidade: 1 }])], /Função inativa/)
    expect((await scalar<{ funcoes: string[] }>('select farmacia_multi_minhas_funcoes() v'))!.funcoes).toEqual([])
  })

  it('catálogo não expõe saldo da Central', async () => {
    await ligar(); await as(uNorte)
    const r = await db.query<Record<string, unknown>>('select * from farmacia_catalogo_solicitacao()')
    expect(r.rows).toHaveLength(10)
    expect(Object.keys(r.rows[0]).sort()).toEqual(['apresentacao', 'categoria', 'id', 'nome', 'unidade'])
  })

  it('Norte solicita 10 itens, Central aprova parcial e saldos batem nas duas pontas', async () => {
    await ligar(); await as(uNorte)
    const id = await scalar<string>('select farmacia_solicitacao_criar($1,\'urgente\',\'reposição\',$2) v', [norte, JSON.stringify(itens.map(i => ({ item_id: i, quantidade: 10 })))])
    await as(uCentral)
    const status = await scalar<string>('select farmacia_solicitacao_aprovar($1,$2) v', [id, JSON.stringify(itens.map((i, n) => ({ item_id: i, quantidade: n === 0 ? 4 : 10 })))])
    expect(status).toBe('aprovada_parcial')
    expect(await saldo('farmacia')).toBe(96)
    expect(await saldo('farmacia:' + norte)).toBe(4)
    expect(await saldo('farmacia', itens[1])).toBe(90)
    const movs = await db.query<{ farmacia_tipo: string; farmacia_id: string; saldo_antes: string; saldo_depois: string }>('select farmacia_tipo,farmacia_id,saldo_antes::text,saldo_depois::text from almox_movimentos where farmacia_solicitacao_id=$1 and item_id=$2 order by farmacia_tipo', [id, itens[0]])
    expect(movs.rows).toEqual([{ farmacia_tipo: 'transferencia_enviada', farmacia_id: central, saldo_antes: '100', saldo_depois: '96' }, { farmacia_tipo: 'transferencia_recebida', farmacia_id: norte, saldo_antes: '0', saldo_depois: '4' }])
    await as(uCentral)
    await fails('select farmacia_solicitacao_aprovar($1,null)', [id], /não está pendente/)
  })

  it('remessa direta para a Sul credita na hora e bloqueia acima do saldo', async () => {
    await ligar(); await as(uCentral)
    await db.query('select farmacia_remessa_enviar($1,$2,null)', [sul, JSON.stringify([{ item_id: itens[2], quantidade: 30 }])])
    expect(await saldo('farmacia:' + sul, itens[2])).toBe(30)
    await as(uCentral)
    await fails('select farmacia_remessa_enviar($1,$2,null)', [sul, JSON.stringify([{ item_id: itens[2], quantidade: 71 }])], /Saldo insuficiente/)
    expect(await saldo('farmacia', itens[2])).toBe(70)
  })

  it('Norte não lê saldo da Central nem dados da Sul', async () => {
    await ligar(); await as(uCentral)
    await db.query('select farmacia_remessa_enviar($1,$2,null)', [sul, JSON.stringify([{ item_id: itens[3], quantidade: 5 }])])
    await as(uSul)
    await db.query('select farmacia_solicitacao_criar($1,\'normal\',null,$2)', [sul, JSON.stringify([{ item_id: itens[0], quantidade: 1 }])])
    await as(uNorte)
    expect(await scalar<number>('select count(*)::int v from almox_saldos where farmacia_id<>$1', [norte])).toBe(0)
    expect(await scalar<number>('select count(*)::int v from almox_movimentos where farmacia_id<>$1', [norte])).toBe(0)
    expect(await scalar<number>('select count(*)::int v from farmacia_solicitacoes')).toBe(0)
    expect(await scalar<number>('select count(*)::int v from farmacia_remessas')).toBe(0)
        await fails('select farmacia_remessa_enviar($1,$2,null)', [norte, JSON.stringify([{ item_id: itens[0], quantidade: 1 }])], /Função inativa ou sem permissão/)
  })

  it('aprovações sucessivas do mesmo item nunca deixam saldo negativo', async () => {
    await ligar(); await as(uNorte)
    const a = await scalar<string>('select farmacia_solicitacao_criar($1,\'normal\',null,$2) v', [norte, JSON.stringify([{ item_id: itens[4], quantidade: 70 }])])
    await as(uSul)
    const b = await scalar<string>('select farmacia_solicitacao_criar($1,\'normal\',null,$2) v', [sul, JSON.stringify([{ item_id: itens[4], quantidade: 70 }])])
    await as(uCentral)
    await db.query('select farmacia_solicitacao_aprovar($1,null)', [a])
    await fails('select farmacia_solicitacao_aprovar($1,null)', [b], /Saldo insuficiente/)
    expect(await saldo('farmacia', itens[4])).toBe(30)
  })

  it('recusa exige motivo; cancelamento só pendente; histórico imutável; ajuste com justificativa', async () => {
    await ligar(); await as(uNorte)
    const id = await scalar<string>('select farmacia_solicitacao_criar($1,\'normal\',null,$2) v', [norte, JSON.stringify([{ item_id: itens[5], quantidade: 2 }])])
    await as(uCentral)
    await fails('select farmacia_solicitacao_recusar($1,\'\')', [id], /motivo/)
    await db.query('select farmacia_solicitacao_recusar($1,\'Sem estoque\')', [id])
    await as(uNorte)
    await fails('select farmacia_solicitacao_cancelar($1)', [id], /pendente/)
    await fails('select farmacia_estoque_ajustar($1,$2,5,\'\')', [norte, itens[5]], /Justificativa/)
    await db.query('select farmacia_estoque_ajustar($1,$2,5,\'Contagem física\')', [norte, itens[5]])
    await fails('select farmacia_estoque_ajustar($1,$2,-6,\'Perda registrada\')', [norte, itens[5]], /negativo/)
    await root()
    await fails('delete from almox_movimentos where farmacia_tipo=\'ajuste\'', [], /imutável/)
    await fails('update farmacia_solicitacoes set motivo=\'x\' where id=$1', [id], /decidida/)
  })

  it('estoque mínimo por farmácia', async () => {
    await ligar(); await as(uNorte)
    await db.query('select farmacia_minimo_definir($1,$2,8)', [norte, itens[6]])
    await fails('select farmacia_minimo_definir($1,$2,8)', [sul, itens[6]], /Sem acesso/)
    expect(await scalar<string>('select minimo::text v from farmacia_estoque_minimo where farmacia_id=$1', [norte])).toBe('8')
  })

  it('Ver solicitações: Unidade ativa vê só as suas, Central ativa vê todas (no banco)', async () => {
    await ligar(); await as(uNorte)
    await db.query('select farmacia_solicitacao_criar($1,\'normal\',null,$2)', [norte, JSON.stringify([{ item_id: itens[0], quantidade: 1 }])])
    await as(uSul)
    await db.query('select farmacia_solicitacao_criar($1,\'normal\',null,$2)', [sul, JSON.stringify([{ item_id: itens[0], quantidade: 1 }])])
    expect(await scalar<number>('select jsonb_array_length(farmacia_solicitacoes_listar($1)) v', [sul])).toBe(1)
    await fails('select farmacia_solicitacoes_listar($1)', [norte], /Sem acesso/)
    await as(uCentral)
    expect(await scalar<number>('select jsonb_array_length(farmacia_solicitacoes_listar($1)) v', [central])).toBe(2)
    expect(await scalar<number>('select jsonb_array_length(farmacia_solicitacoes_listar($1)) v', [norte])).toBe(1)
    await ligar(ALL.filter(c => c !== 'farmacia_multi.solicitacoes.ver')); await root()
    await db.query("update farmacia_funcoes_empresa set ativo=false where funcao_codigo='farmacia_multi.solicitacoes.ver'")
    await as(uSul)
    await fails('select farmacia_solicitacoes_listar($1)', [sul], /Função inativa/)
  })

  it('dispensação gera movimentação Dispensação com saldo antes/depois e nunca deixa saldo negativo', async () => {
    await root(); await db.query("update farmacia_medicamentos set unidade='un' where id=$1", [med])
    const pr = await scalar<string>("insert into prescriptions(company_id,patient_name,origem) values($1,'Paciente Fictício','leito') returning id v", [cid])
    const pi = await scalar<string>("insert into prescription_items(company_id,prescription_id,medicamento_id,medication) values($1,$2,$3,'Med') returning id v", [cid, pr, med])
    const d = await scalar<string>('insert into pharmacy_dispensations(company_id,prescription_id) values($1,$2) returning id v', [cid, pr])
    await as(uCentral)
    await fails('select farmacia_dispensar($1,$2,\'a\',\'b\')', [d, JSON.stringify([{ item_id: pi, quantidade: 101 }])], /Saldo insuficiente/)
    await db.query('select farmacia_dispensar($1,$2,\'a\',\'b\')', [d, JSON.stringify([{ item_id: pi, quantidade: 3 }])])
    expect(await saldo('farmacia', itens[0])).toBe(97)
    await root()
    const m = (await db.query<{ t: string; a: string; b: string; r: string; f: string }>('select farmacia_tipo t,saldo_antes::text a,saldo_depois::text b,farmacia_referencia r,farmacia_id f from almox_movimentos where dispensacao_id=$1', [d])).rows
    expect(m).toHaveLength(1)
    expect(m[0]).toMatchObject({ t: 'dispensacao', a: '100', b: '97', f: central })
    expect(m[0].r).toContain('Paciente Fictício')
  })

  it('destino: atendimento vai à Unidade do setor do médico; sem farmácia ativa, Central', async () => {
    await root()
    await db.query("insert into company_sectors(id,company_id,name) values('ubs_norte_setor',$1,'UBS Norte'),('sem_farm',$1,'Sem farmácia')", [cid])
    await db.query("update company_sectors set farmacia_atende_id=$1 where id='ubs_norte_setor'", [norte])
    await db.query("insert into sector_users values($1,'ubs_norte_setor',$2),($1,'sem_farm',$2)", [uCentral, cid])
    await fails("update company_sectors set farmacia_atende_id='geral' where id='sem_farm'", [], /inválida/)
    await as(uCentral)
    const a = await scalar<string>("select prescription_create_atendimento('ag-a','P',null,null,'[]','ubs_norte_setor') v")
    const b = await scalar<string>("select prescription_create_atendimento('ag-b','P',null,null,'[]','sem_farm') v")
    await root()
    expect(await scalar<string>('select farmacia_id v from pharmacy_dispensations where prescription_id=$1', [a])).toBe(norte)
    expect(await scalar<string>('select farmacia_id v from pharmacy_dispensations where prescription_id=$1', [b])).toBe(central)
    await db.query("update company_sectors set is_active=false where id=$1", [norte])
    await as(uCentral)
    const c = await scalar<string>("select prescription_create_atendimento('ag-c','P',null,null,'[]','ubs_norte_setor') v")
    await root()
    expect(await scalar<string>('select farmacia_id v from pharmacy_dispensations where prescription_id=$1', [c])).toBe(central)
  })
})
