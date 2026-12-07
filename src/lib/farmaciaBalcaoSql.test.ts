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

describe('Etapa 3B — retirada por receita no balcão (PostgreSQL isolado)', () => {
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
    await db.exec(migration('0247'))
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

  it('com funções desligadas nada novo aparece nem funciona', async () => {
    await ligar(); await as(uNorte)
    await fails('select farmacia_balcao_paciente_buscar($1,$2)', [norte, 'Paciente'], /Função inativa/)
    await fails('select farmacia_balcao_config_obter()', [], /Função inativa/)
    await fails('select farmacia_balcao_registrar($1,$2)', [norte, '{}'], /Função inativa/)
    const f = (await scalar<{ funcoes: string[] }>('select farmacia_multi_minhas_funcoes() v'))!.funcoes
    expect(f.some(c => c.startsWith('farmacia_multi.balcao'))).toBe(false)
  })

  it('retirada completa na Norte baixa o estoque da Norte e gera Dispensação com saldo antes/depois', async () => {
    const pid = await prepararNorte()
    const rid = await scalar<string>('select farmacia_balcao_registrar($1,$2) v', [norte, receita(pid)])
    expect(await saldo('farmacia:' + norte)).toBe(5 + 10)
    await root()
    const mv = await db.query<Record<string, string>>('select farmacia_id,farmacia_tipo,origem,quantidade::text q,saldo_antes::text a,saldo_depois::text d,farmacia_referencia ref from almox_movimentos where farmacia_balcao_id=$1', [rid])
    expect(mv.rows).toHaveLength(1)
    expect(mv.rows[0]).toMatchObject({ farmacia_id: norte, farmacia_tipo: 'dispensacao', origem: 'farmacia:' + norte, q: '5', a: '20', d: '15' })
    expect(mv.rows[0].ref).toMatch(/^Balcão · Receita CRM 1234\/RN · Dra\. Fictícia · Paciente Fictício Balcão/)
    expect(await saldo('farmacia')).toBe(80)
    await as(uNorte)
    const comp = (await scalar<{ itens: { dispensada: number }[]; farmacia: string; cpf: string }>('select farmacia_balcao_comprovante($1) v', [rid]))!
    expect(comp.itens[0].dispensada).toBe(5); expect(comp.cpf).toBe('***.456.789-**')
  })

  it('bloqueia saldo insuficiente, acima do prescrito, receita vencida, controlado e checklist incompleto', async () => {
    const pid = await prepararNorte(3)
    await fails('select farmacia_balcao_registrar($1,$2)', [norte, receita(pid)], /Saldo insuficiente .* disponível 3, solicitado 5/)
    await fails('select farmacia_balcao_registrar($1,$2)', [norte, receita(pid, {}, { prescrita: 2, dispensada: 3 })], /maior que a prescrita/)
    await fails('select farmacia_balcao_registrar($1,$2)', [norte, receita(pid, { receita_emissao: diasAtras(31) }, { dispensada: 1 })], /Receita vencida: emitida há 31 dias, validade de 30 dias/)
    await fails('select farmacia_balcao_registrar($1,$2)', [norte, receita(pid, { documentos: ['receita_legivel'] }, { dispensada: 1 })], /documentos obrigatórios/)
    await root(); await db.exec(`update farmacia_medicamentos set controlado=true where id='${med}'`); await as(uNorte)
    await fails('select farmacia_balcao_registrar($1,$2)', [norte, receita(pid, {}, { dispensada: 1 })], /Dispensação de controlados exige fluxo específico, indisponível nesta versão/)
    expect(await saldo('farmacia:' + norte)).toBe(3)
  })

  it('uso contínuo usa o prazo estendido e terceiro exige nome e documento', async () => {
    const pid = await prepararNorte()
    await fails('select farmacia_balcao_registrar($1,$2)', [norte, receita(pid, { terceiro: true })], /Informe nome e documento/)
    const rid = await scalar<string>('select farmacia_balcao_registrar($1,$2) v', [norte, receita(pid, { receita_emissao: diasAtras(90), uso_continuo: true, terceiro: true, terceiro_nome: 'Filha Fictícia', terceiro_documento: 'RG 123' })])
    const comp = (await scalar<{ terceiro: string; uso_continuo: boolean }>('select farmacia_balcao_comprovante($1) v', [rid]))!
    expect(comp).toMatchObject({ terceiro: 'Filha Fictícia (doc. RG 123)', uso_continuo: true })
    await fails('select farmacia_balcao_registrar($1,$2)', [norte, receita(pid, { receita_emissao: diasAtras(181), uso_continuo: true })], /validade de 180 dias \(uso contínuo\)/)
    const cat = (await scalar<{ id: string; ultima_dias: number; saldo: number }[]>('select farmacia_balcao_catalogo($1,$2) v', [norte, pid]))!
    expect(cat.find(c => c.id === med)).toMatchObject({ ultima_dias: 0, saldo: 15 })
  })

  it('usuário da Sul não vê nem imprime retiradas da Norte', async () => {
    const pid = await prepararNorte()
    const rid = await scalar<string>('select farmacia_balcao_registrar($1,$2) v', [norte, receita(pid)])
    expect(Number(await scalar<string>('select count(*)::text v from farmacia_balcao_retiradas'))).toBe(1)
    await as(uSul)
    expect(Number(await scalar<string>('select count(*)::text v from farmacia_balcao_retiradas'))).toBe(0)
    expect(Number(await scalar<string>('select count(*)::text v from farmacia_balcao_itens'))).toBe(0)
    await fails('select farmacia_balcao_comprovante($1)', [rid], /Sem acesso a esta farmácia/)
    await fails('select farmacia_balcao_paciente_buscar($1,$2)', [norte, 'Paciente'], /Sem acesso a esta farmácia/)
    await fails('select farmacia_balcao_registrar($1,$2)', [norte, receita(pid)], /Sem acesso a esta farmácia/)
  })

  it('reaproveita o cadastro: busca por CPF, Cartão SUS ou nome sem acento e recusa CPF repetido', async () => {
    const pid = await prepararNorte()
    for (const t of ['12345678909', '898 0012 3456 7890', 'paciente ficticio'])
      expect((await scalar<{ id: string }[]>('select farmacia_balcao_paciente_buscar($1,$2) v', [norte, t]))!.map(p => p.id)).toEqual([pid])
    await fails('select farmacia_balcao_paciente_criar($1,$2)', [norte, JSON.stringify({ nome: 'Outro Nome', cpf: '12345678909', nascimento: '1990-01-01' })], /CPF já cadastrado/)
    await fails('select farmacia_balcao_paciente_criar($1,$2)', [norte, JSON.stringify({ nome: 'Outro Nome', cns: '898001234567890', nascimento: '1990-01-01' })], /Cartão SUS já cadastrado/)
  })

  it('não padronizado só avisa por padrão e bloqueia quando configurado', async () => {
    const pid = await prepararNorte()
    await root(); await db.exec(`update farmacia_medicamentos set padronizado=false where id='${med}'`); await as(uNorte)
    await scalar('select farmacia_balcao_registrar($1,$2) v', [norte, receita(pid, {}, { dispensada: 1 })])
    await db.query('select farmacia_balcao_config_salvar($1)', [JSON.stringify({ documentos_obrigatorios: ['receita_legivel'], validade_dias: 30, validade_continuo_dias: 180, nao_padronizado: 'bloquear', janela_repeticao_dias: 30 })])
    await fails('select farmacia_balcao_registrar($1,$2)', [norte, receita(pid, {}, { dispensada: 1 })], /não é padronizado \(REMUME\)/)
  })

  it('retirada é imutável', async () => {
    const pid = await prepararNorte()
    const rid = await scalar<string>('select farmacia_balcao_registrar($1,$2) v', [norte, receita(pid)])
    await root()
    await fails('update farmacia_balcao_retiradas set prescritor_nome=$2 where id=$1', [rid, 'x'], /imutável/)
    await fails('delete from farmacia_balcao_itens where retirada_id=$1', [rid], /imutável/)
  })
})
