CREATE OR REPLACE FUNCTION public.triagem__localizar_guarda()
RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v uuid := public.get_user_company_id(auth.uid());
BEGIN
  IF auth.uid() IS NULL OR v IS NULL THEN RAISE EXCEPTION 'Faça login novamente' USING ERRCODE = '42501'; END IF;
  IF NOT public.triagem_modulo_ativo() THEN RAISE EXCEPTION 'A Triagem Lab não está ativa nesta empresa' USING ERRCODE = '42501'; END IF;
  IF NOT (public.triagem_tem_permissao('triagem.malote.despachar') OR public.triagem_tem_permissao('triagem.malote.receber')
          OR public.triagem_tem_permissao('triagem.triar')) THEN
    RAISE EXCEPTION 'Você não tem permissão da Triagem Lab' USING ERRCODE = '42501'; END IF;
  RETURN v;
END $$;
REVOKE EXECUTE ON FUNCTION public.triagem__localizar_guarda() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.triagem__localizar_guarda() TO authenticated;

CREATE OR REPLACE FUNCTION public.triagem_malote_localizar(p_codigo text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_c uuid := public.triagem__localizar_guarda(); v_t text := upper(trim(coalesce(p_codigo,''))); v_seq int;
  v_o record; v_i int; r jsonb; v_achou boolean := false;
BEGIN
  IF length(v_t) < 3 THEN RETURN NULL; END IF;
  SELECT sequence_id INTO v_seq FROM public.companies WHERE id = v_c;
  SELECT o.*, i AS idx INTO v_o FROM public.attendance_orders o
    CROSS JOIN LATERAL generate_series(1, 40) i
   WHERE o.company_id = v_c AND o.status::text NOT IN ('deleted','cancelled')
     AND upper(coalesce(o.order_number, o.protocol, '')) IN (regexp_replace(v_t, '-[^-]*$', ''), regexp_replace(v_t, '-[^-]*-[^-]*$', ''))
     AND upper(public.soroteca_codigo_tubo(coalesce(o.order_number, o.protocol), i, coalesce(o.empresa_seq, v_seq))) = v_t
   ORDER BY o.created_at DESC LIMIT 1;
  v_achou := FOUND;
  IF NOT v_achou AND v_t ~ '^[A-Z][A-Z0-9]{7}[0-9]$' THEN
    SELECT o.*, i AS idx INTO v_o FROM public.attendance_orders o
      CROSS JOIN LATERAL generate_series(1, least(40, 2 + 2 * (
        SELECT count(*) FROM jsonb_array_elements(coalesce(o.lab_guides,'[]'::jsonb)) g, jsonb_array_elements(coalesce(g->'exams','[]'::jsonb)) e)::int)) i
     WHERE o.company_id = v_c AND o.status::text NOT IN ('deleted','cancelled')
       AND o.created_at >= now() - interval '120 days'
       AND public.soroteca_hash_amostra(public.soroteca_codigo_tubo(coalesce(o.order_number, o.protocol), i, coalesce(o.empresa_seq, v_seq))) = v_t
     ORDER BY o.created_at DESC LIMIT 1;
    v_achou := FOUND;
  END IF;
  IF NOT v_achou THEN RETURN NULL; END IF;
  v_i := v_o.idx;
  SELECT jsonb_build_object(
    'order_id', v_o.id, 'tubo_indice', v_i,
    'protocolo', coalesce(v_o.order_number, v_o.protocol), 'empresa_seq', coalesce(v_o.empresa_seq, v_seq),
    'origin_id', v_o.origin_id, 'origin_name', coalesce(og.name, v_o.origin_name),
    'laboratorio_destino_id', og.laboratorio_destino_id,
    'paciente', coalesce(pt.name, v_o.patient_name), 'nascimento', pt.birth_date, 'urgente', coalesce(v_o.is_urgent, false), 'papel_laboratorio', coalesce(og.papel_laboratorio, false),
    'lab_guides', coalesce(v_o.lab_guides, '[]'::jsonb),
    'malote_atual', (SELECT jsonb_build_object('id', m.id, 'numero', m.numero, 'status', m.status)
        FROM public.triagem_malote_tubo t JOIN public.triagem_malote m ON m.id = t.malote_id
        WHERE t.company_id = v_c AND t.ativo AND t.codigo_alfanumerico = public.soroteca_hash_amostra(public.soroteca_codigo_tubo(coalesce(v_o.order_number, v_o.protocol), v_i, coalesce(v_o.empresa_seq, v_seq)))
        LIMIT 1))
  INTO r
  FROM (SELECT 1) x
  LEFT JOIN public.origins og ON og.id = v_o.origin_id
  LEFT JOIN public.patients pt ON pt.id = v_o.patient_id;
  RETURN r;
END $$;