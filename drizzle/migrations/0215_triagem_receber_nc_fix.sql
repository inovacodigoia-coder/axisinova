CREATE OR REPLACE FUNCTION public.triagem_malote_receber(p_malote uuid, p_lacre text, p_temp numeric)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_c uuid := public.triagem__guarda('triagem.malote.receber', 'Receber malote'); m record; c record; r record;
  v_nc text[] := '{}'; v_min int;
BEGIN
  SELECT * INTO m FROM public.triagem_malote WHERE id = p_malote AND company_id = v_c FOR UPDATE;
  IF m.id IS NULL THEN RAISE EXCEPTION 'Malote não encontrado'; END IF;
  IF m.status <> 'em_transito' THEN RAISE EXCEPTION 'O malote Nº % não está em trânsito', m.numero; END IF;
  IF p_lacre IS NULL OR p_lacre NOT IN ('integro','violado','sem_lacre') THEN RAISE EXCEPTION 'Informe a situação do lacre'; END IF;
  IF p_temp IS NULL THEN RAISE EXCEPTION 'Informe a temperatura na chegada (°C)'; END IF;
  IF p_temp < -100 OR p_temp > 100 THEN RAISE EXCEPTION 'Temperatura inválida'; END IF;
  SELECT * INTO c FROM public.triagem_condicao_transporte WHERE id = m.condicao_id;
  IF p_lacre = 'violado' THEN v_nc := array_append(v_nc, 'Lacre violado'::text); END IF;
  IF (c.temp_min IS NOT NULL AND p_temp < c.temp_min) OR (c.temp_max IS NOT NULL AND p_temp > c.temp_max) THEN
    v_nc := array_append(v_nc, 'Temperatura de transporte fora da faixa'::text); END IF;
  v_min := floor(extract(epoch FROM (now() - m.despachado_em)) / 60);
  IF m.rota_id IS NOT NULL THEN
    SELECT transito_max_min INTO r FROM public.triagem_rota WHERE id = m.rota_id;
    IF r.transito_max_min IS NOT NULL AND v_min > r.transito_max_min THEN v_nc := array_append(v_nc, 'Tempo de transporte excedido'::text); END IF;
  END IF;
  UPDATE public.triagem_malote SET status = 'recebido', lacre_chegada = p_lacre, temp_chegada = p_temp, transito_min = v_min,
    nao_conformidades = v_nc, recebido_por = auth.uid(), recebido_por_nome = public.soroteca__usuario_nome(), recebido_em = now(), updated_at = now()
  WHERE id = m.id;
  RETURN jsonb_build_object('nao_conformidades', to_jsonb(v_nc), 'transito_min', v_min);
END $$;