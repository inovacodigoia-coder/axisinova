import { beforeAll, afterAll, beforeEach, afterEach, describe, it, expect } from 'vitest'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'

const cid = '00000000-0000-0000-0000-000000000001', other = '00000000-0000-0000-0000-000000000002'
const admin = '00000000-0000-0000-0000-000000000010', member = '00000000-0000-0000-0000-000000000011'
const outsider = '00000000-0000-0000-0000-000000000012'
const med = '00000000-0000-0000-0000-000000000020', item = '00000000-0000-0000-0000-000000000021'
const central = 'farmacia_central_' + cid.replace(/-/g, ''), otherCentral = 'farmacia_central_' + other.replace(/-/g, '')
let db: PGlite
const scalar = async <T,>(sql: string, args: unknown[] = []) => (await db.query<{ v: T }>(sql, args)).rows[0]?.v
const login = async (uid = admin, manager = true) => db.exec(`RESET ROLE; SET test.uid='${uid}'; SET test.admin='${manager}'; SET test.permissions='${manager}'; SET test.company='${cid}';`)
const create = (id: string, name: string) => scalar<string>('select farmacia_setor_salvar($1,$2) v', [id, JSON.stringify({ name, farmacia_subtipo: 'unidade' })])
const link = (ids: string[]) => db.query('select farmacia_vinculos_salvar($1,$2)', [member, ids])
const balance = (pharmacy: string, qty: number) => db.query('insert into almox_saldos(company_id,item_id,local,quantidade) values($1,$2,$3,$4)', [cid, item, pharmacy === central ? 'farmacia' : 'farmacia:' + pharmacy, qty])
const prescription = async (pharmacy: string) => {
  const p = await scalar<string>('insert into prescriptions(company_id) values($1) returning id v', [cid])
  const pi = await scalar<string>('insert into prescription_items(company_id,prescription_id,medicamento_id,medication,dose) values($1,$2,$3,\'Dipirona\',\'1 cp\') returning id v', [cid, p, med])
  const d = await scalar<string>('insert into pharmacy_dispensations(company_id,prescription_id,farmacia_id) values($1,$2,$3) returning id v', [cid, p, pharmacy])
  return { d, pi }
}
const dispense = (d: string | undefined, pi: string | undefined, pharmacy: string, qty = 4) => db.query('select farmacia_dispensar_local($1,$2,\'Técnico\',\'Responsável\',null,$3)', [d, JSON.stringify([{ item_id: pi, quantidade: qty }]), pharmacy])

describe('Multi-farmácia — regras reais no PostgreSQL isolado', () => {
  beforeAll(async () => {
    db = new PGlite()
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT nullif(current_setting('test.uid',true),'')::uuid$$;
      GRANT USAGE ON SCHEMA auth TO authenticated;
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
      CREATE POLICY sector_users_sel ON sector_users FOR SELECT TO authenticated USING(company_id=get_user_company_id(auth.uid()));
      CREATE TABLE access_profiles(id text,company_id uuid,is_active boolean,permissions jsonb);
      CREATE TABLE farmacia_medicamentos(id uuid primary key,company_id uuid,codigo int,ativo boolean,unidade text,custo numeric);
      CREATE TABLE almox_itens(id uuid primary key,company_id uuid,medicamento_id uuid,unidade text,ativo boolean);
      CREATE TABLE prescriptions(id uuid primary key default gen_random_uuid(),company_id uuid,occupancy_id uuid);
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
      GRANT SELECT ON almox_saldos,almox_movimentos,pharmacy_dispensations TO authenticated;
      CREATE POLICY almox_saldos_ler ON almox_saldos FOR SELECT TO authenticated USING(true);
      CREATE POLICY almox_movimentos_ler ON almox_movimentos FOR SELECT TO authenticated USING(true);
      CREATE POLICY pharmacy_dispensations_sel ON pharmacy_dispensations FOR SELECT TO authenticated USING(true);
      INSERT INTO companies VALUES('${cid}'),('${other}');
      INSERT INTO profiles(id,company_id) VALUES('${admin}','${cid}'),('${member}','${cid}'),('${outsider}','${other}');
      INSERT INTO company_sectors(id,company_id,name) VALUES('legado','${cid}','Farmácia');
      INSERT INTO farmacia_medicamentos VALUES('${med}','${cid}',1,true,'comprimido',0.5);
      INSERT INTO almox_itens VALUES('${item}','${cid}','${med}','comprimido',true);
      INSERT INTO almox_saldos(company_id,item_id,local,quantidade) VALUES('${cid}','${item}','farmacia',105);
      INSERT INTO almox_movimentos(company_id,item_id,origem,destino,quantidade) VALUES('${cid}','${item}','almoxarifado','farmacia',105);
      SET test.uid='${admin}'; SET test.admin='true'; SET test.permissions='true'; SET test.company='${cid}';`)
    await db.exec(readFileSync('drizzle/migrations/0235_multi_farmacia_estrutura.sql', 'utf8'))
    await db.exec(readFileSync('drizzle/migrations/0236_multi_farmacia_dispensacao.sql', 'utf8'))
    await db.exec(readFileSync('drizzle/migrations/0237_multi_farmacia_validacao_ativos.sql', 'utf8'))
    await db.exec(readFileSync('drizzle/migrations/0238_multi_farmacia_vinculos_setores_guard.sql', 'utf8'))
  }, 30000)
  beforeEach(async () => { await db.exec('BEGIN'); await login() })
  afterEach(async () => { await db.exec('ROLLBACK'); await db.exec('RESET ROLE') })
  afterAll(async () => { await db.close() })
  it('exatamente uma Central por empresa existente', async () => {
    const r = await db.query<{ n: number }>("select count(*)::int n from company_sectors where farmacia_subtipo='central' group by company_id")
    expect(r.rows.map(x => x.n)).toEqual([1, 1])
  })
  it('nova empresa nasce com Central', async () => {
    const c = '00000000-0000-0000-0000-000000000003'
    await db.query('insert into companies values($1)', [c])
    expect(await scalar<number>("select count(*)::int v from company_sectors where company_id=$1 and farmacia_subtipo='central'", [c])).toBe(1)
  })
  it('preserva 105 unidades e movimento histórico na Central', async () => {
    expect(Number(await scalar('select quantidade v from almox_saldos where farmacia_id=$1', [central]))).toBe(105)
    expect(await scalar('select farmacia_id v from almox_movimentos')).toBe(central)
    expect(await scalar('select destino v from almox_movimentos')).toBe('farmacia')
  })
  it('preserva setor legado chamado Farmácia', async () => { expect(await scalar("select tipo v from company_sectors where id='legado'")).toBe('geral') })
  it('Norte e Sul nascem com estoque zero', async () => {
    await create('norte', 'Farmácia Norte'); await create('sul', 'Farmácia Sul')
    expect(Number(await scalar("select coalesce(sum(quantidade),0) v from almox_saldos where farmacia_id in ('norte','sul')"))).toBe(0)
  })
  it('não permite segunda Central nem pela escrita direta', async () => {
    await expect(db.query("insert into company_sectors(id,company_id,name,tipo,farmacia_subtipo) values('central2',$1,'Outra Central','farmacia','central')", [cid])).rejects.toThrow(/unique/)
  })
  it('não permite excluir Central', async () => { await expect(db.query('delete from company_sectors where id=$1', [central])).rejects.toThrow(/Central/) })
  it('não permite alterar subtipo da Central', async () => { await expect(db.query("update company_sectors set farmacia_subtipo='unidade' where id=$1", [central])).rejects.toThrow(/tipo/) })
  it('Central pode ser renomeada', async () => { await db.query("update company_sectors set name='Central Municipal' where id=$1", [central]); expect(await scalar('select name v from company_sectors where id=$1', [central])).toBe('Central Municipal') })
  it('Central não pode ficar inativa', async () => { await expect(db.query('update company_sectors set is_active=false where id=$1', [central])).rejects.toThrow(/permanecer ativa|saldo diferente de zero/) })
  it('nomes únicos por empresa sem diferença de maiúsculas/espaços', async () => { await create('norte', 'Farmácia Norte'); await expect(create('dup', ' farmácia norte ')).rejects.toThrow(/unique/) })
  it('bloqueia inativar Unidade com saldo diferente de zero', async () => { await create('norte', 'Farmácia Norte'); await balance('norte', 5); await expect(db.exec("update company_sectors set is_active=false where id='norte'")).rejects.toThrow(/saldo diferente de zero/) })
  it('Unidade sem saldo pode ser inativada e sai da seleção', async () => { await create('norte', 'Farmácia Norte'); await db.exec("update company_sectors set is_active=false where id='norte'"); const ctx = await scalar<{ farmacias: { id: string }[] }>('select farmacia_contexto() v'); expect(ctx?.farmacias.some(f => f.id === 'norte')).toBe(false) })
  it('vínculo Norte + Sul retorna as duas e não a Central', async () => { await create('norte', 'Farmácia Norte'); await create('sul', 'Farmácia Sul'); await link(['norte', 'sul']); await login(member, false); const ctx = await scalar<{ farmacias: { id: string }[] }>('select farmacia_contexto() v'); expect(ctx?.farmacias.map(f => f.id)).toEqual(['norte', 'sul']) })
  it('sem vínculo não tem acesso', async () => { await login(member, false); expect(await scalar<boolean>('select farmacia_acesso($1) v', [central])).toBe(false) })
  it('admin existente tem Central automaticamente', async () => { expect(await scalar<boolean>('select farmacia_acesso($1) v', [central])).toBe(true) })
  it('vínculo Central permite consultar todas as unidades da mesma empresa', async () => { await create('sul', 'Farmácia Sul'); await link([central]); await login(member, false); expect(await scalar<boolean>("select farmacia_acesso('sul') v")).toBe(true); expect(await scalar<boolean>('select farmacia_acesso($1) v', [otherCentral])).toBe(false) })
  it('RLS direto: Norte não lê saldos nem dispensações de Sul ou Central', async () => {
    await create('norte', 'Farmácia Norte'); await create('sul', 'Farmácia Sul'); await balance('norte', 10); await balance('sul', 20); await prescription('norte'); await prescription('sul'); await link(['norte']); await login(member, false); await db.exec('SET ROLE authenticated')
    const b = await db.query<{ farmacia_id: string }>('select farmacia_id from almox_saldos'); const d = await db.query<{ farmacia_id: string }>('select farmacia_id from pharmacy_dispensations')
    expect(b.rows).toEqual([{ farmacia_id: 'norte' }]); expect(d.rows).toEqual([{ farmacia_id: 'norte' }])
  })
  it('usuário comum não pode atribuir vínculos a si próprio', async () => { await login(member, false); await expect(link([central])).rejects.toThrow(/Sem permissão/) })
  it('não vincula usuário nem farmácia de outra empresa', async () => { await expect(db.query('select farmacia_vinculos_salvar($1,$2)', [outsider, [central]])).rejects.toThrow(/Usuário não encontrado/) })
  it('recebimento legado do Almoxarifado é marcado na Central', async () => { await db.query("insert into almox_movimentos(company_id,item_id,origem,destino,quantidade) values($1,$2,'almoxarifado','farmacia',2)", [cid, item]); expect(await scalar<number>('select count(*)::int v from almox_movimentos where farmacia_id=$1', [central])).toBe(2) })
  it('dispensação debita apenas farmácia ativa e congela custo', async () => {
    await create('norte', 'Farmácia Norte'); await create('sul', 'Farmácia Sul'); await balance('norte', 10); await balance('sul', 20); const { d, pi } = await prescription('norte'); await dispense(d, pi, 'norte')
    expect(Number(await scalar("select quantidade v from almox_saldos where farmacia_id='norte'"))).toBe(6)
    expect(Number(await scalar("select quantidade v from almox_saldos where farmacia_id='sul'"))).toBe(20)
    expect(Number(await scalar("select detalhes->>'valor_total' v from bi_consumo_itens"))).toBe(2)
    expect(await scalar('select farmacia_id v from almox_movimentos where dispensacao_id=$1', [d])).toBe('norte')
  })
  it('saldo insuficiente desfaz toda a baixa e mantém prescrição pendente', async () => {
    await create('norte', 'Farmácia Norte'); await balance('norte', 2); const { d, pi } = await prescription('norte'); await db.exec('SAVEPOINT tentativa')
    await expect(dispense(d, pi, 'norte')).rejects.toThrow(/Saldo insuficiente/); await db.exec('ROLLBACK TO tentativa')
    expect(Number(await scalar("select quantidade v from almox_saldos where farmacia_id='norte'"))).toBe(2); expect(await scalar('select status v from pharmacy_dispensations where id=$1', [d])).toBe('pending')
  })
  it('não entrega duas vezes a mesma prescrição', async () => { await create('norte', 'Farmácia Norte'); await balance('norte', 10); const { d, pi } = await prescription('norte'); await dispense(d, pi, 'norte'); await expect(dispense(d, pi, 'norte')).rejects.toThrow(/não pendente/) })
  it('chamada direta não dispensa em farmácia sem vínculo', async () => { await create('sul', 'Farmácia Sul'); const { d, pi } = await prescription('sul'); await login(member, false); await db.exec("SET test.permissions='true'"); await expect(dispense(d, pi, 'sul')).rejects.toThrow(/Sem acesso/) })
  it('movimento permanece imutável após migração', async () => { await expect(db.exec('update almox_movimentos set quantidade=1')).rejects.toThrow(/imutável/) })
  it('visitante não pode executar RPCs de farmácia', async () => { expect(await scalar<boolean>("select has_function_privilege('anon','public.farmacia_dispensar_local(uuid,jsonb,text,text,text,text)','EXECUTE') v")).toBe(false) })
  it('situação nula não contorna a proteção da Central', async () => { await expect(db.query('update company_sectors set is_active=null where id=$1', [central])).rejects.toThrow(/permanecer ativa|saldo diferente de zero/) })
  it('não vincula farmácia de outra empresa', async () => { await expect(link([otherCentral])).rejects.toThrow(/apenas farmácias ativas da empresa/) })
  it('não vincula farmácia inativa', async () => { await create('norte', 'Farmácia Norte'); await db.exec("update company_sectors set is_active=false where id='norte'"); await expect(link(['norte'])).rejects.toThrow(/apenas farmácias ativas/) })
  it('admin não consulta farmácias de outra empresa', async () => { expect(await scalar<boolean>('select farmacia_acesso($1) v', [otherCentral])).toBe(false) })
  it('perfil administrativo completo mantém acesso sem vínculo explícito', async () => {
    await db.exec(`INSERT INTO company_sectors(id,company_id,name,allowed_profile_ids) VALUES('ti','${cid}','TI',ARRAY['ti']);
      INSERT INTO sector_users VALUES('${member}','ti','${cid}');
      INSERT INTO access_profiles VALUES('ti','${cid}',true,'{"settings":["view","create","edit","delete"],"pharmacy":["view","create","edit","approve"]}');`)
    await login(member, false); expect(await scalar<boolean>('select farmacia_acesso($1) v', [central])).toBe(true)
  })
  it('RLS direto também esconde movimentos de outra farmácia', async () => {
    await create('norte', 'Farmácia Norte'); await create('sul', 'Farmácia Sul')
    await db.query("insert into almox_movimentos(company_id,item_id,origem,destino,quantidade) values($1,$2,'farmacia:norte','dispensacao',1),($1,$2,'farmacia:sul','dispensacao',2)", [cid, item])
    await link(['norte']); await login(member, false); await db.exec('SET ROLE authenticated')
    expect((await db.query<{ farmacia_id: string }>('select farmacia_id from almox_movimentos')).rows).toEqual([{ farmacia_id: 'norte' }])
  })
  it('novo recebimento solicitado por setor Farmácia aponta para Central', async () => {
    await create('norte', 'Farmácia Norte')
    expect(await scalar("insert into almox_solicitacoes(company_id,setor_id,destino) values($1,'norte','setor') returning destino v", [cid])).toBe('farmacia')
  })
  it('não muda o destino de solicitações dos demais setores', async () => {
    expect(await scalar("insert into almox_solicitacoes(company_id,setor_id,destino) values($1,'legado','setor') returning destino v", [cid])).toBe('setor')
  })
  it('status clínico do leito continua disponível sem abrir estoque', async () => {
    const o = '00000000-0000-0000-0000-000000000088'
    const { d } = await prescription(central)
    await db.query('insert into bed_occupancies(id,company_id) values($1,$2)', [o, cid])
    await db.query('update prescriptions set occupancy_id=$1 where id=(select prescription_id from pharmacy_dispensations where id=$2)', [o, d])
    await login(member, false); await db.exec("SET test.permissions='true'; SET ROLE authenticated")
    expect(await scalar<number>('select count(*)::int v from pharmacy_dispensations')).toBe(0)
    expect((await db.query<{ status: string }>('select status from farmacia_status_clinico($1)', [o])).rows).toEqual([{ status: 'pending' }])
  })
  it('dispensação de outra farmácia não pode usar o saldo da Central', async () => {
    await create('norte', 'Farmácia Norte'); const { d, pi } = await prescription('norte')
    await expect(dispense(d, pi, central)).rejects.toThrow(/pertence a outra farmácia/)
  })
  it('usuário comum não se atribui setor administrativo para contornar isolamento', async () => {
    await login(member, false); await db.exec('SET ROLE authenticated')
    await expect(db.query("insert into sector_users(user_id,sector_id,company_id) values($1,'legado',$2)", [member, cid])).rejects.toThrow(/row-level security/)
  })
  it('administrador pode atribuir setor da mesma empresa', async () => {
    await db.exec('SET ROLE authenticated')
    await db.query("insert into sector_users(user_id,sector_id,company_id) values($1,'legado',$2)", [member, cid])
    expect(await scalar<number>('select count(*)::int v from sector_users where user_id=$1', [member])).toBe(1)
  })
  it('vínculo de setor também bloqueia usuário de outra empresa', async () => {
    await db.exec('SET ROLE authenticated')
    await expect(db.query("insert into sector_users(user_id,sector_id,company_id) values($1,'legado',$2)", [outsider, cid])).rejects.toThrow(/row-level security/)
  })
  it('usuário comum não remove vínculos de setores', async () => {
    await db.query("insert into sector_users(user_id,sector_id,company_id) values($1,'legado',$2)", [admin, cid])
    await login(member, false); await db.exec('SET ROLE authenticated')
    const removed = await db.query('delete from sector_users returning user_id')
    expect(removed.rows).toEqual([])
    expect(await scalar<number>('select count(*)::int v from sector_users')).toBe(1)
  })
})
