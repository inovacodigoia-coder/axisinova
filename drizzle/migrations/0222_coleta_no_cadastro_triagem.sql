CREATE OR REPLACE FUNCTION public.attendance_orders_coleta_cadastro()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_agora text := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
BEGIN
  IF NEW.lab_guides IS NULL OR jsonb_typeof(NEW.lab_guides) <> 'array' THEN RETURN NEW; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.triagem_modulo m WHERE m.company_id = NEW.company_id AND m.ativo) THEN
    RETURN NEW;
  END IF;
  NEW.lab_guides := (
    SELECT coalesce(jsonb_agg(
      CASE WHEN jsonb_typeof(g->'exams') = 'array' THEN
        jsonb_set(g, '{exams}', (
          SELECT coalesce(jsonb_agg(
            CASE WHEN jsonb_typeof(e) = 'object'
                   AND (e->>'collected') = 'true'
                   AND nullif(e->>'collectedAt', '') IS NULL
                 THEN e || jsonb_build_object('collectedAt', v_agora)
                 ELSE e END ORDER BY ei), '[]'::jsonb)
          FROM jsonb_array_elements(g->'exams') WITH ORDINALITY AS x(e, ei)))
      ELSE g END ORDER BY gi), '[]'::jsonb)
    FROM jsonb_array_elements(NEW.lab_guides) WITH ORDINALITY AS y(g, gi));
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.attendance_orders_coleta_cadastro() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS attendance_orders_coleta_cadastro ON public.attendance_orders;
CREATE TRIGGER attendance_orders_coleta_cadastro
  BEFORE INSERT ON public.attendance_orders
  FOR EACH ROW EXECUTE FUNCTION public.attendance_orders_coleta_cadastro();