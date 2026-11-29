CREATE OR REPLACE FUNCTION public.triagem_triar(p_order uuid, p_tubo int, p_resultado text, p_motivo uuid, p_justificativa text,
  p_destinos jsonb, p_exame_ids text[], p_estabilidade text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_c uuid := public.triagem__guarda('triagem.triar', 'Triar amostras'); o record; og record; v_seq int; v_cod text; v_hash text;
  v_mt uuid; v_sem boolean := false; mo record; v_id uuid; ja record; v_mid uuid; v_mtxt text;
BEGIN
  IF p_resultado NOT IN ('aceito','aceito_ressalva','rejeitado') THEN RAISE EXCEPTION 'Resultado inválido'; END IF;
  IF p_resultado = 'rejeitado' AND NOT public.triagem_tem_permissao('triagem.rejeitar') THEN
    RAISE EXCEPTION 'Você não tem a permissão "Rejeitar amostra"' USING ERRCODE = '42501'; END IF;
  IF p_resultado = 'aceito_ressalva' AND NOT public.triagem_tem_permissao('triagem.ressalva') THEN
    RAISE EXCEPTION 'Você não tem a permissão "Aceitar com ressalva"' USING ERRCODE = '42501'; END IF;
  IF p_resultado = 'aceito' AND p_estabilidade = 'vermelho' THEN
    RAISE EXCEPTION 'Estabilidade vencida. Rejeitar ou aceitar com ressalva?'; END IF;
  SELECT * INTO o FROM public.attendance_orders WHERE id = p_order AND company_id = v_c AND status::text NOT IN ('deleted','cancelled');
  IF o.id IS NULL THEN RAISE EXCEPTION 'Código não encontrado'; END IF;
  SELECT sequence_id INTO v_seq FROM public.companies WHERE id = v_c;
  v_cod := public.soroteca_codigo_tubo(coalesce(o.order_number, o.protocol), p_tubo, coalesce(o.empresa_seq, v_seq));
  v_hash := public.soroteca_hash_amostra(v_cod);
  SELECT triado_por_nome, triado_em INTO ja FROM public.triagem_tubo WHERE company_id = v_c AND codigo_alfanumerico = v_hash;
  IF ja.triado_em IS NOT NULL THEN RAISE EXCEPTION 'Tubo já triado em % por %', to_char(ja.triado_em AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI'), ja.triado_por_nome; END IF;
  SELECT id INTO v_mt FROM public.triagem_malote_tubo WHERE company_id = v_c AND codigo_alfanumerico = v_hash AND status = 'recebido'
    ORDER BY recebido_em DESC LIMIT 1;
  IF v_mt IS NULL THEN
    SELECT * INTO og FROM public.origins WHERE id = o.origin_id;
    v_sem := og.id IS NULL OR og.papel_laboratorio OR og.laboratorio_destino_id IS NULL;
    IF NOT v_sem THEN RAISE EXCEPTION 'Tubo ainda não foi recebido no laboratório (receba o malote primeiro)'; END IF;
  END IF;
  IF p_resultado IN ('rejeitado','aceito_ressalva') THEN
    SELECT * INTO mo FROM public.lab_motivo_coleta WHERE id = p_motivo AND company_id = v_c AND ativo AND aparece_triagem
      AND tipo = CASE WHEN p_resultado = 'rejeitado' THEN 'rejeitar' ELSE 'ressalva' END;
    IF mo.id IS NULL THEN RAISE EXCEPTION 'Escolha um motivo da Triagem Lab'; END IF;
    IF p_resultado = 'aceito_ressalva' AND length(trim(coalesce(p_justificativa,''))) < 5 THEN
      RAISE EXCEPTION 'Escreva a justificativa da ressalva'; END IF;
    IF coalesce(mo.exige_justificativa, false) AND length(trim(coalesce(p_justificativa,''))) < 5 THEN
      RAISE EXCEPTION 'Este motivo exige justificativa'; END IF;
    v_mid := mo.id; v_mtxt := mo.descricao;
  END IF;
  PERFORM public.triagem__baixar_faltante(v_c, v_hash, 'Achado na triagem');
  INSERT INTO public.triagem_tubo (company_id, order_id, tubo_indice, codigo_amostra, codigo_alfanumerico, malote_tubo_id, sem_transporte, resultado,
    motivo_id, motivo_texto, justificativa, destinos, exame_ids, estabilidade, triado_por, triado_por_nome)
  VALUES (v_c, o.id, p_tubo, v_cod, v_hash, v_mt, v_sem, p_resultado, v_mid, v_mtxt, nullif(trim(coalesce(p_justificativa,'')),''),
    coalesce(p_destinos,'[]'::jsonb), coalesce(p_exame_ids,'{}'), p_estabilidade, auth.uid(), public.soroteca__usuario_nome())
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;