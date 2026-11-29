import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const SQL = readFileSync('drizzle/migrations/0210_motivos_coleta_aparece_em.sql', 'utf8')
const EMPRESA = '00000000-0000-4000-8000-000000000001'
const NOVA_EMPRESA = '00000000-0000-4000-8000-000000000002'
let db: PGlite

beforeEach(async () => {
  db = new PGlite()
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE TABLE public.companies (id uuid PRIMARY KEY);
    INSERT INTO public.companies VALUES ('${EMPRESA}'), ('${NOVA_EMPRESA}');
    CREATE TABLE public.triagem_condicao_transporte (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL, nome text NOT NULL,
      temp_min numeric, temp_max numeric, cor text, icone text, ordem integer,
      UNIQUE (company_id, nome)
    );
    CREATE TABLE public.lab_motivo_coleta (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES public.companies(id),
      tipo text NOT NULL CHECK (tipo IN ('cancelar','adiar','rejeitar','ressalva')),
      descricao text NOT NULL, categoria text, gera_recoleta boolean NOT NULL DEFAULT false,
      texto_ressalva text, exige_justificativa boolean NOT NULL DEFAULT false,
      ativo boolean NOT NULL DEFAULT true, ordem integer NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (company_id, tipo, descricao)
    );
    CREATE TABLE public.apoio_auditoria (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid,
      tabela text, antes jsonb, depois jsonb
    );
    CREATE FUNCTION public.apoio_auditar() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      INSERT INTO public.apoio_auditoria (company_id, tabela, antes, depois)
      VALUES (NEW.company_id, TG_TABLE_NAME, to_jsonb(OLD), to_jsonb(NEW));
      RETURN NEW;
    END $$;
    CREATE TRIGGER trg_lmc_aud AFTER UPDATE ON public.lab_motivo_coleta
      FOR EACH ROW EXECUTE FUNCTION public.apoio_auditar();
    CREATE FUNCTION public.lab_motivo_coleta_valida() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN NEW.updated_at := now(); RETURN NEW; END $$;
    CREATE TRIGGER trg_lmc_valida BEFORE INSERT OR UPDATE ON public.lab_motivo_coleta
      FOR EACH ROW EXECUTE FUNCTION public.lab_motivo_coleta_valida();
    INSERT INTO public.lab_motivo_coleta
      (company_id, tipo, descricao, categoria, gera_recoleta, texto_ressalva, exige_justificativa, ordem)
    VALUES
      ('${EMPRESA}','cancelar','Jejum inadequado',NULL,false,NULL,false,1),
      ('${EMPRESA}','adiar','Insumo indisponível',NULL,false,NULL,false,2),
      ('${EMPRESA}','rejeitar','Amostra hemolisada','hemolise',true,NULL,false,10),
      ('${EMPRESA}','rejeitar','Amostra coagulada','coagulo',true,NULL,false,11),
      ('${EMPRESA}','rejeitar','Volume insuficiente','volume',true,NULL,false,12),
      ('${EMPRESA}','rejeitar','Sem identificação / identificação ilegível','identificacao',true,NULL,false,13),
      ('${EMPRESA}','rejeitar','Identificação divergente do pedido','identificacao',true,NULL,false,14),
      ('${EMPRESA}','rejeitar','Tubo ou material inadequado','tubo_errado',true,NULL,false,15),
      ('${EMPRESA}','rejeitar','Vazamento / tubo quebrado','vazamento',true,NULL,false,16),
      ('${EMPRESA}','rejeitar','Temperatura de transporte fora da faixa','temperatura',true,NULL,false,17),
      ('${EMPRESA}','rejeitar','Estabilidade vencida','estabilidade',true,NULL,false,18),
      ('${EMPRESA}','ressalva','Hemólise leve','hemolise',false,'Ressalva.',true,20),
      ('${EMPRESA}','ressalva','Lipemia','lipemia',false,'Ressalva.',true,21),
      ('${EMPRESA}','ressalva','Icterícia','ictericia',false,'Ressalva.',true,22),
      ('${EMPRESA}','ressalva','Temperatura fora da faixa em amostra insubstituível','temperatura',false,'Ressalva.',true,23),
      ('${EMPRESA}','ressalva','Estabilidade vencida em amostra insubstituível','estabilidade',false,'Ressalva.',true,24);
  `)
  await db.exec(SQL)
})

afterEach(async () => { await db.close() })

describe('Motivos de Coleta — regras no banco', () => {
  it('os 16 motivos iniciais deixam somente Insumo indisponível e Jejum inadequado na Coleta', async () => {
    const r = await db.query<{ descricao: string }>(`SELECT descricao FROM lab_motivo_coleta WHERE company_id='${EMPRESA}' AND ativo AND aparece_coleta ORDER BY descricao`)
    expect(r.rows.map(x => x.descricao)).toEqual(['Insumo indisponível', 'Jejum inadequado'])
    expect((await db.query(`SELECT count(*)::int AS total FROM lab_motivo_coleta WHERE company_id='${EMPRESA}'`)).rows[0]).toEqual({ total: 16 })
  })

  it('Volume insuficiente pode aparecer nas duas telas e a mudança fica na auditoria', async () => {
    await db.exec(`UPDATE lab_motivo_coleta SET aparece_coleta=true WHERE company_id='${EMPRESA}' AND descricao='Volume insuficiente'`)
    const r = await db.query<{ aparece_coleta: boolean; aparece_triagem: boolean }>(`SELECT aparece_coleta, aparece_triagem FROM lab_motivo_coleta WHERE company_id='${EMPRESA}' AND descricao='Volume insuficiente'`)
    expect(r.rows[0]).toEqual({ aparece_coleta: true, aparece_triagem: true })
    const a = await db.query<{ depois: { aparece_coleta: boolean; aparece_triagem: boolean } }>(`SELECT depois FROM apoio_auditoria WHERE depois->>'descricao'='Volume insuficiente' AND (depois->>'aparece_coleta')::boolean=true`)
    expect(a.rows).toHaveLength(1)
    expect(a.rows[0].depois.aparece_coleta).toBe(true)
    expect(a.rows[0].depois.aparece_triagem).toBe(true)
  })

  it('recusa Coleta em Lipemia com a mensagem da regra de Ressalva', async () => {
    await expect(db.exec(`UPDATE lab_motivo_coleta SET aparece_coleta=true WHERE company_id='${EMPRESA}' AND descricao='Lipemia'`))
      .rejects.toThrow('Ressalva só pode ser usada na Triagem Lab')
  })

  it('exige ao menos uma tela e semeia os mesmos 16 motivos nas empresas novas', async () => {
    await expect(db.exec(`UPDATE lab_motivo_coleta SET aparece_coleta=false, aparece_triagem=false WHERE company_id='${EMPRESA}' AND descricao='Jejum inadequado'`))
      .rejects.toThrow('Escolha ao menos uma tela')
    await db.exec(`SELECT public.triagem__semear('${NOVA_EMPRESA}')`)
    const r = await db.query<{ total: number; coleta: number; triagem: number }>(`SELECT count(*)::int total, count(*) FILTER (WHERE aparece_coleta)::int coleta, count(*) FILTER (WHERE aparece_triagem)::int triagem FROM lab_motivo_coleta WHERE company_id='${NOVA_EMPRESA}'`)
    expect(r.rows[0]).toEqual({ total: 16, coleta: 2, triagem: 14 })
  })
})
