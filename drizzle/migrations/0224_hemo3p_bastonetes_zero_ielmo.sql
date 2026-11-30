ALTER TABLE public.lab_settings ADD COLUMN IF NOT EXISTS hemo3p_bastonetes_zero boolean NOT NULL DEFAULT false;
UPDATE public.lab_settings SET hemo3p_bastonetes_zero = true
 WHERE company_id = '72a06bac-d540-4280-943c-e9e9006a1b0b';

CREATE OR REPLACE FUNCTION public.hemo3p_estimar(p_result_id uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r record; cfg record; params jsonb;
  leuco numeric; linf numeric; mid numeric; gran numeric;
  k_linf text; k_seg text; k_mono text; k_eos text; k_baso text; k_bast text;
  a_linf text; a_seg text; a_mono text; a_eos text; a_baso text; a_bast text;
  res int[]; l int; s int; m int; i int;
  vals jsonb; key text; absk text; alvo text; txt text; pct int; nome text; pk record;
BEGIN
  SELECT * INTO r FROM lab_exam_results WHERE id = p_result_id;
  IF NOT FOUND THEN RETURN 'sem_resultado'; END IF;
  IF r.status = 'released' THEN RETURN 'liberado'; END IF;
  SELECT hemo3p_estimativa_ativa ativa, hemo3p_limite_leucocitos lim_l, hemo3p_limite_mid lim_m,
         hemo3p_sem_limites sem_lim, hemo3p_bastonetes_zero bast_zero
    INTO cfg FROM lab_settings WHERE company_id = r.company_id;
  IF NOT coalesce(cfg.ativa, false) THEN RETURN 'desligado'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM lab_result_values v JOIN lab_equipments e
      ON e.company_id = r.company_id AND e.serial_number = v.instrument_code AND e.is_active AND e.differential_type LIKE '3%'
     WHERE v.result_id = r.id AND v.source = 'instrument') THEN RETURN 'nao_3_partes'; END IF;

  SELECT CASE WHEN jsonb_array_length(coalesce(el.parameters::jsonb,'[]')) > 0 THEN el.parameters::jsonb END INTO params
    FROM exam_laudos el WHERE el.id = r.laudo_id;
  IF params IS NULL THEN
    SELECT ex.parameters::jsonb INTO params FROM exams ex
     WHERE ex.company_id = r.company_id AND ex.id::text = coalesce(r.exam_catalog_id::text, split_part(r.exam_ref, ':', 2));
  END IF;
  IF params IS NULL THEN RETURN 'sem_parametros'; END IF;

  FOR pk IN SELECT p->>'id' id, lower(translate(p->>'name','áàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ','aaaaeeiooouc')) n FROM jsonb_array_elements(params) p LOOP
    IF pk.n ~ 'absolut' THEN
      IF pk.n ~ 'baston|bastao' THEN a_bast := pk.id;
      ELSIF pk.n ~ 'linfo' THEN a_linf := pk.id; ELSIF pk.n ~ 'segment' THEN a_seg := pk.id;
      ELSIF pk.n ~ 'monoc' THEN a_mono := pk.id; ELSIF pk.n ~ 'eosino' THEN a_eos := pk.id; ELSIF pk.n ~ 'basof' THEN a_baso := pk.id; END IF;
    ELSIF pk.n ~ 'baston|bastao' THEN k_bast := pk.id;
    ELSIF pk.n ~ 'linfo' THEN k_linf := pk.id; ELSIF pk.n ~ 'segment' THEN k_seg := pk.id;
    ELSIF pk.n ~ 'monoc' THEN k_mono := pk.id; ELSIF pk.n ~ 'eosino' THEN k_eos := pk.id; ELSIF pk.n ~ 'basof' THEN k_baso := pk.id; END IF;
  END LOOP;
  IF k_linf IS NULL OR k_seg IS NULL OR k_mono IS NULL OR k_eos IS NULL THEN RETURN 'sem_parametros'; END IF;

  IF EXISTS (SELECT 1 FROM lab_result_values v JOIN jsonb_array_elements(params) p ON p->>'id' = v.parameter_key
     WHERE v.result_id = r.id AND v.source = 'manual' AND coalesce(btrim(v.value),'') <> ''
       AND lower(translate(p->>'name','áàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ','aaaaeeiooouc')) ~ 'baston|bastao|segment|neutro|linfo|monoc|eosino|basof'
       AND lower(p->>'name') !~ 'absolut'
       AND (lower(translate(p->>'name','áàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ','aaaaeeiooouc')) !~ 'baston|bastao'
            OR NOT coalesce(cfg.bast_zero, false)
            OR coalesce(hemo3p__num(v.value), 0) <> 0)) THEN RETURN 'lamina'; END IF;

  SELECT hemo3p__num(coalesce(v.instrument_value, v.value)) INTO leuco FROM lab_result_values v
   WHERE v.result_id = r.id AND v.source = 'instrument' AND v.parameter_name ~* 'leuc[oó]cit' LIMIT 1;
  SELECT hemo3p__num(v.instrument_value) INTO linf FROM lab_result_values v
   WHERE v.result_id = r.id AND v.parameter_key = k_linf AND v.source IN ('instrument','estimado_3_partes');
  SELECT hemo3p__num(coalesce(v.instrument_value, v.value)) INTO mid FROM lab_result_values v
   WHERE v.result_id = r.id AND v.source = 'instrument' AND v.parameter_name ~* '\mMID\M' AND v.parameter_name !~* 'absolut' LIMIT 1;
  SELECT hemo3p__num(coalesce(v.instrument_value, v.value)) INTO gran FROM lab_result_values v
   WHERE v.result_id = r.id AND v.source = 'instrument' AND v.parameter_name ~* 'granul' AND v.parameter_name !~* 'absolut' LIMIT 1;
  IF leuco IS NULL OR linf IS NULL OR mid IS NULL OR gran IS NULL THEN RETURN 'faltam_valores'; END IF;
  IF leuco < 1000 THEN leuco := leuco * 1000; END IF;
  IF NOT cfg.sem_lim AND leuco >= cfg.lim_l THEN RETURN 'leucocitos_acima'; END IF;
  IF NOT cfg.sem_lim AND mid >= cfg.lim_m THEN RETURN 'mid_alto'; END IF;

  IF round(mid) <= 1 THEN
    res := hemo3p__maior_resto(ARRAY[linf, gran], 100); l := res[1]; s := res[2];
    IF l >= s THEN l := l - 1; ELSE s := s - 1; END IF; m := 0;
  ELSE
    res := hemo3p__maior_resto(ARRAY[linf, gran, mid - 1], 99); l := res[1]; s := res[2]; m := res[3];
  END IF;

  vals := jsonb_build_object(k_linf, l, k_seg, s, k_mono, m, k_eos, 1);
  IF k_baso IS NOT NULL THEN vals := vals || jsonb_build_object(k_baso, 0); END IF;
  IF coalesce(cfg.bast_zero, false) AND k_bast IS NOT NULL THEN vals := vals || jsonb_build_object(k_bast, 0); END IF;
  FOR key, pct IN SELECT j.key, j.value::int FROM jsonb_each(vals) j LOOP
    absk := CASE key WHEN k_linf THEN a_linf WHEN k_seg THEN a_seg WHEN k_mono THEN a_mono WHEN k_eos THEN a_eos WHEN k_baso THEN a_baso WHEN k_bast THEN a_bast END;
    FOR i IN 0..1 LOOP
      CONTINUE WHEN i = 1 AND absk IS NULL;
      alvo := CASE i WHEN 0 THEN key ELSE absk END;
      txt := CASE i WHEN 0 THEN pct::text ELSE round(pct * leuco / 100)::text END;
      SELECT p->>'name' INTO nome FROM jsonb_array_elements(params) p WHERE p->>'id' = alvo;
      UPDATE lab_result_values SET value = txt, source = 'estimado_3_partes', updated_at = now()
       WHERE result_id = r.id AND parameter_key = alvo;
      IF NOT FOUND THEN
        INSERT INTO lab_result_values (company_id, result_id, parameter_key, parameter_name, value, source)
        VALUES (r.company_id, r.id, alvo, nome, txt, 'estimado_3_partes');
      END IF;
    END LOOP;
  END LOOP;
  RETURN 'aplicado';
END $$;

-- Preenche somente os hemogramas ainda não liberados das empresas com a regra ligada.
-- Um bastonete manual diferente de zero continua representando lâmina e é preservado.
DO $$
DECLARE
  r record; pk record; params jsonb; k_bast text; nome_bast text;
BEGIN
  FOR r IN
    SELECT ler.id, ler.company_id, ler.laudo_id, ler.exam_catalog_id, ler.exam_ref
      FROM lab_exam_results ler
      JOIN lab_settings s ON s.company_id = ler.company_id AND s.hemo3p_bastonetes_zero
     WHERE ler.status IS DISTINCT FROM 'released'
  LOOP
    params := NULL; k_bast := NULL; nome_bast := NULL;
    SELECT CASE WHEN jsonb_array_length(coalesce(el.parameters::jsonb,'[]')) > 0 THEN el.parameters::jsonb END INTO params
      FROM exam_laudos el WHERE el.id = r.laudo_id;
    IF params IS NULL THEN
      SELECT ex.parameters::jsonb INTO params FROM exams ex
       WHERE ex.company_id = r.company_id AND ex.id::text = coalesce(r.exam_catalog_id::text, split_part(r.exam_ref, ':', 2));
    END IF;
    IF params IS NULL THEN CONTINUE; END IF;

    FOR pk IN SELECT p->>'id' id, p->>'name' nome,
        lower(translate(p->>'name','áàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ','aaaaeeiooouc')) n
        FROM jsonb_array_elements(params) p LOOP
      IF pk.n ~ 'baston|bastao' AND pk.n !~ 'absolut' THEN k_bast := pk.id; nome_bast := pk.nome; END IF;
    END LOOP;
    IF k_bast IS NULL THEN CONTINUE; END IF;

    IF EXISTS (SELECT 1 FROM lab_result_values v
                WHERE v.result_id = r.id AND v.parameter_key = k_bast AND v.source = 'manual'
                  AND coalesce(hemo3p__num(v.value), 0) <> 0) THEN CONTINUE; END IF;

    UPDATE lab_result_values SET value = '0', source = 'estimado_3_partes', updated_at = now()
     WHERE result_id = r.id AND parameter_key = k_bast;
    IF NOT FOUND THEN
      INSERT INTO lab_result_values (company_id, result_id, parameter_key, parameter_name, value, source)
      VALUES (r.company_id, r.id, k_bast, nome_bast, '0', 'estimado_3_partes');
    END IF;
    PERFORM hemo3p_estimar(r.id);
  END LOOP;
END $$;

REVOKE EXECUTE ON FUNCTION public.hemo3p_estimar(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.hemo3p_estimar(uuid) TO service_role;
