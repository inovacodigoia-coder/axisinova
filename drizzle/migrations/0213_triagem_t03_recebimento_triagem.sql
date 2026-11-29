
ALTER TABLE public.triagem_malote
  ADD COLUMN IF NOT EXISTS lacre_chegada text CHECK (lacre_chegada IS NULL OR lacre_chegada IN ('integro','violado','sem_lacre')),
  ADD COLUMN IF NOT EXISTS transito_min integer,
  ADD COLUMN IF NOT EXISTS nao_conformidades text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS conferencia_fechada_em timestamptz;

ALTER TABLE public.triagem_malote_tubo
  ADD COLUMN IF NOT EXISTS recebido_por uuid,
  ADD COLUMN IF NOT EXISTS recebido_por_nome text,
  ADD COLUMN IF NOT EXISTS recebido_em timestamptz,
  ADD COLUMN IF NOT EXISTS fora_do_malote boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS divergencia_baixada_em timestamptz,
  ADD COLUMN IF NOT EXISTS divergencia_baixada_obs text;

-- leitura também para quem tria
DROP POLICY IF EXISTS triagem_malote_select ON public.triagem_malote;
CREATE POLICY triagem_malote_select ON public.triagem_malote FOR SELECT TO authenticated
  USING (company_id = (select public.get_user_company_id((select auth.uid())))
    AND (select public.triagem_modulo_ativo())
    AND ((select public.triagem_tem_permissao('triagem.malote.despachar')) OR (select public.triagem_tem_permissao('triagem.malote.receber'))
      OR (select public.triagem_tem_permissao('triagem.triar'))));
DROP POLICY IF EXISTS triagem_malote_tubo_select ON public.triagem_malote_tubo;
CREATE POLICY triagem_malote_tubo_select ON public.triagem_malote_tubo FOR SELECT TO authenticated
  USING (company_id = (select public.get_user_company_id((select auth.uid())))
    AND (select public.triagem_modulo_ativo())
    AND ((select public.triagem_tem_permissao('triagem.malote.despachar')) OR (select public.triagem_tem_permissao('triagem.malote.receber'))
      OR (select public.triagem_tem_permissao('triagem.triar'))));

CREATE TABLE public.triagem_tubo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.attendance_orders(id) ON DELETE RESTRICT,
  tubo_indice integer NOT NULL,
  codigo_amostra text NOT NULL,
  codigo_alfanumerico text NOT NULL,
  malote_tubo_id uuid REFERENCES public.triagem_malote_tubo(id) ON DELETE RESTRICT,
  sem_transporte boolean NOT NULL DEFAULT false,
  resultado text NOT NULL CHECK (resultado IN ('aceito','aceito_ressalva','rejeitado')),
  motivo_id uuid REFERENCES public.lab_motivo_coleta(id) ON DELETE RESTRICT,
  motivo_texto text,
  justificativa text,
  destinos jsonb NOT NULL DEFAULT '[]'::jsonb,
  exame_ids text[] NOT NULL DEFAULT '{}',
  estabilidade text CHECK (estabilidade IS NULL OR estabilidade IN ('ok','amarelo','vermelho')),
  triado_por uuid, triado_por_nome text,
  triado_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, codigo_alfanumerico)
);
CREATE INDEX triagem_tubo_order_idx ON public.triagem_tubo (order_id);
CREATE INDEX triagem_tubo_malote_tubo_idx ON public.triagem_tubo (malote_tubo_id);
CREATE INDEX triagem_tubo_motivo_idx ON public.triagem_tubo (motivo_id);
CREATE INDEX triagem_tubo_company_em_idx ON public.triagem_tubo (company_id, triado_em DESC);
GRANT SELECT ON public.triagem_tubo TO authenticated;
GRANT ALL ON public.triagem_tubo TO service_role;
ALTER TABLE public.triagem_tubo ENABLE ROW LEVEL SECURITY;
CREATE POLICY triagem_tubo_select ON public.triagem_tubo FOR SELECT TO authenticated
  USING (company_id = (select public.get_user_company_id((select auth.uid())))
    AND (select public.triagem_modulo_ativo())
    AND ((select public.triagem_tem_permissao('triagem.triar')) OR (select public.triagem_tem_permissao('triagem.malote.receber'))));
CREATE TRIGGER trg_triagem_tubo_auditoria AFTER INSERT OR UPDATE OR DELETE ON public.triagem_tubo FOR EACH ROW EXECUTE FUNCTION public.apoio_auditar();

CREATE OR REPLACE FUNCTION public.triagem__guarda(p_perm text, p_rotulo text)
RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v uuid := public.get_user_company_id(auth.uid());
BEGIN
  IF auth.uid() IS NULL OR v IS NULL THEN RAISE EXCEPTION 'Faça login novamente' USING ERRCODE = '42501'; END IF;
  IF NOT public.triagem_modulo_ativo() THEN RAISE EXCEPTION 'A Triagem Lab não está ativa nesta empresa' USING ERRCODE = '42501'; END IF;
  IF NOT public.triagem_tem_permissao(p_perm) THEN RAISE EXCEPTION 'Você não tem a permissão "%"', p_rotulo USING ERRCODE = '42501'; END IF;
  RETURN v;
END $$;
REVOKE EXECUTE ON FUNCTION public.triagem__guarda(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.triagem__guarda(text, text) TO authenticated;

-- faltante achado depois: baixa a divergência com registro
CREATE OR REPLACE FUNCTION public.triagem__baixar_faltante(p_company uuid, p_hash text, p_obs text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int;
BEGIN
  UPDATE public.triagem_malote_tubo SET divergencia_baixada_em = now(),
    divergencia_baixada_obs = p_obs || ' por ' || public.soroteca__usuario_nome()
  WHERE company_id = p_company AND codigo_alfanumerico = p_hash AND status = 'faltante' AND divergencia_baixada_em IS NULL;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;
REVOKE EXECUTE ON FUNCTION public.triagem__baixar_faltante(uuid, text, text) FROM PUBLIC, anon, authenticated;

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
  IF p_lacre = 'violado' THEN v_nc := v_nc || 'Lacre violado'; END IF;
  IF (c.temp_min IS NOT NULL AND p_temp < c.temp_min) OR (c.temp_max IS NOT NULL AND p_temp > c.temp_max) THEN
    v_nc := v_nc || 'Temperatura de transporte fora da faixa'; END IF;
  v_min := floor(extract(epoch FROM (now() - m.despachado_em)) / 60);
  IF m.rota_id IS NOT NULL THEN
    SELECT transito_max_min INTO r FROM public.triagem_rota WHERE id = m.rota_id;
    IF r.transito_max_min IS NOT NULL AND v_min > r.transito_max_min THEN v_nc := v_nc || 'Tempo de transporte excedido'; END IF;
  END IF;
  UPDATE public.triagem_malote SET status = 'recebido', lacre_chegada = p_lacre, temp_chegada = p_temp, transito_min = v_min,
    nao_conformidades = v_nc, recebido_por = auth.uid(), recebido_por_nome = public.soroteca__usuario_nome(), recebido_em = now(), updated_at = now()
  WHERE id = m.id;
  RETURN jsonb_build_object('nao_conformidades', to_jsonb(v_nc), 'transito_min', v_min);
END $$;

-- bipe na conferência: esperado, sobrando ou de outro malote em trânsito
CREATE OR REPLACE FUNCTION public.triagem_conferir_tubo(p_malote uuid, p_order uuid, p_tubo int)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_c uuid := public.triagem__guarda('triagem.malote.receber', 'Receber malote'); m record; o record; v_seq int; v_hash text; v_cod text;
  t record; v_outro record; v_baixa int;
BEGIN
  SELECT * INTO m FROM public.triagem_malote WHERE id = p_malote AND company_id = v_c FOR UPDATE;
  IF m.id IS NULL THEN RAISE EXCEPTION 'Malote não encontrado'; END IF;
  IF m.status <> 'recebido' OR m.conferencia_fechada_em IS NOT NULL THEN RAISE EXCEPTION 'A conferência do malote Nº % não está aberta', m.numero; END IF;
  SELECT * INTO o FROM public.attendance_orders WHERE id = p_order AND company_id = v_c;
  IF o.id IS NULL THEN RAISE EXCEPTION 'Código não encontrado'; END IF;
  SELECT sequence_id INTO v_seq FROM public.companies WHERE id = v_c;
  v_cod := public.soroteca_codigo_tubo(coalesce(o.order_number, o.protocol), p_tubo, coalesce(o.empresa_seq, v_seq));
  v_hash := public.soroteca_hash_amostra(v_cod);
  SELECT * INTO t FROM public.triagem_malote_tubo WHERE malote_id = m.id AND codigo_alfanumerico = v_hash AND ativo;
  IF t.id IS NOT NULL THEN
    IF t.status = 'recebido' THEN RETURN jsonb_build_object('situacao', 'ja_recebido', 'hash', v_hash); END IF;
    UPDATE public.triagem_malote_tubo SET status = 'recebido', recebido_por = auth.uid(), recebido_por_nome = public.soroteca__usuario_nome(), recebido_em = now()
    WHERE id = t.id;
    RETURN jsonb_build_object('situacao', 'recebido', 'hash', v_hash);
  END IF;
  SELECT mm.numero, mm.status INTO v_outro FROM public.triagem_malote_tubo x JOIN public.triagem_malote mm ON mm.id = x.malote_id
   WHERE x.company_id = v_c AND x.ativo AND x.codigo_alfanumerico = v_hash AND mm.id <> m.id LIMIT 1;
  IF v_outro.numero IS NOT NULL THEN
    RETURN jsonb_build_object('situacao', 'outro_malote', 'hash', v_hash, 'numero', v_outro.numero, 'status', v_outro.status);
  END IF;
  RETURN jsonb_build_object('situacao', 'sobrando', 'hash', v_hash, 'codigo', v_cod);
END $$;

CREATE OR REPLACE FUNCTION public.triagem_conferir_incluir_sobra(p_malote uuid, p_order uuid, p_tubo int, p_dados jsonb, p_coletado_em timestamptz)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_c uuid := public.triagem__guarda('triagem.malote.receber', 'Receber malote'); m record; o record; v_seq int; v_cod text; v_hash text; v_id uuid;
BEGIN
  SELECT * INTO m FROM public.triagem_malote WHERE id = p_malote AND company_id = v_c FOR UPDATE;
  IF m.id IS NULL OR m.status <> 'recebido' OR m.conferencia_fechada_em IS NOT NULL THEN RAISE EXCEPTION 'A conferência deste malote não está aberta'; END IF;
  SELECT * INTO o FROM public.attendance_orders WHERE id = p_order AND company_id = v_c;
  IF o.id IS NULL THEN RAISE EXCEPTION 'Código não encontrado'; END IF;
  SELECT sequence_id INTO v_seq FROM public.companies WHERE id = v_c;
  v_cod := public.soroteca_codigo_tubo(coalesce(o.order_number, o.protocol), p_tubo, coalesce(o.empresa_seq, v_seq));
  v_hash := public.soroteca_hash_amostra(v_cod);
  IF EXISTS (SELECT 1 FROM public.triagem_malote_tubo WHERE company_id = v_c AND ativo AND codigo_alfanumerico = v_hash) THEN
    RAISE EXCEPTION 'Tubo ainda está em outro malote'; END IF;
  IF EXISTS (SELECT 1 FROM public.triagem_malote_tubo WHERE malote_id = m.id AND codigo_alfanumerico = v_hash AND status = 'recebido') THEN
    RAISE EXCEPTION 'Tubo já recebido neste malote'; END IF;
  INSERT INTO public.triagem_malote_tubo (company_id, malote_id, order_id, tubo_indice, codigo_amostra, codigo_alfanumerico, status, ativo, fora_do_malote,
    dados, coletado_em, aviso, incluido_por, incluido_por_nome, recebido_por, recebido_por_nome, recebido_em)
  VALUES (v_c, m.id, o.id, p_tubo, v_cod, v_hash, 'recebido', false, true, coalesce(p_dados,'{}'::jsonb), p_coletado_em, 'Recebido fora do malote',
    auth.uid(), public.soroteca__usuario_nome(), auth.uid(), public.soroteca__usuario_nome(), now())
  RETURNING id INTO v_id;
  PERFORM public.triagem__baixar_faltante(v_c, v_hash, 'Chegou no malote Nº ' || m.numero);
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.triagem_conferencia_fechar(p_malote uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_c uuid := public.triagem__guarda('triagem.malote.receber', 'Receber malote'); m record; f record; v_falt int := 0; v_sobra int;
BEGIN
  SELECT * INTO m FROM public.triagem_malote WHERE id = p_malote AND company_id = v_c FOR UPDATE;
  IF m.id IS NULL OR m.status <> 'recebido' OR m.conferencia_fechada_em IS NOT NULL THEN RAISE EXCEPTION 'A conferência deste malote não está aberta'; END IF;
  FOR f IN SELECT id, codigo_alfanumerico FROM public.triagem_malote_tubo WHERE malote_id = m.id AND ativo AND status = 'no_malote' LOOP
    UPDATE public.triagem_malote_tubo SET status = 'faltante', ativo = false WHERE id = f.id;
    v_falt := v_falt + 1;
    INSERT INTO public.user_notifications (user_id, company_id, title, message, category, priority, action_route)
    SELECT DISTINCT p.user_id, v_c, 'Tubo não chegou ao laboratório',
      'Tubo ' || f.codigo_alfanumerico || ' não chegou no malote Nº ' || m.numero, 'lab', 'high', '/app/lab/triagem'
    FROM public.user_origin_preferences p WHERE p.company_id = v_c AND p.origin_id = m.origem_id;
  END LOOP;
  SELECT count(*) INTO v_sobra FROM public.triagem_malote_tubo WHERE malote_id = m.id AND fora_do_malote;
  UPDATE public.triagem_malote SET conferencia_fechada_em = now(),
    status = CASE WHEN v_falt > 0 OR v_sobra > 0 THEN 'recebido_divergencia' ELSE 'recebido' END, updated_at = now()
  WHERE id = m.id;
  RETURN jsonb_build_object('faltantes', v_falt, 'sobras', v_sobra);
END $$;

-- triagem de um tubo (um registro por tubo)
CREATE OR REPLACE FUNCTION public.triagem_triar(p_order uuid, p_tubo int, p_resultado text, p_motivo uuid, p_justificativa text,
  p_destinos jsonb, p_exame_ids text[], p_estabilidade text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_c uuid := public.triagem__guarda('triagem.triar', 'Triar amostras'); o record; og record; v_seq int; v_cod text; v_hash text;
  v_mt uuid; v_sem boolean := false; mo record; v_id uuid; ja record;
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
  END IF;
  PERFORM public.triagem__baixar_faltante(v_c, v_hash, 'Achado na triagem');
  INSERT INTO public.triagem_tubo (company_id, order_id, tubo_indice, codigo_amostra, codigo_alfanumerico, malote_tubo_id, sem_transporte, resultado,
    motivo_id, motivo_texto, justificativa, destinos, exame_ids, estabilidade, triado_por, triado_por_nome)
  VALUES (v_c, o.id, p_tubo, v_cod, v_hash, v_mt, v_sem, p_resultado, mo.id, mo.descricao, nullif(trim(coalesce(p_justificativa,'')),''),
    coalesce(p_destinos,'[]'::jsonb), coalesce(p_exame_ids,'{}'), p_estabilidade, auth.uid(), public.soroteca__usuario_nome())
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;

-- selo "Triado" para a Terceirização (somente leitura)
CREATE OR REPLACE FUNCTION public.triagem_selos_pedido(p_pedido uuid)
RETURNS TABLE (exame_id text, resultado text, triado_em timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT e, t.resultado, t.triado_em FROM public.triagem_tubo t, unnest(t.exame_ids) e
  WHERE t.order_id = p_pedido AND t.company_id = public.get_user_company_id(auth.uid()) AND auth.uid() IS NOT NULL;
$$;

REVOKE EXECUTE ON FUNCTION public.triagem_malote_receber(uuid, text, numeric) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.triagem_conferir_tubo(uuid, uuid, int) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.triagem_conferir_incluir_sobra(uuid, uuid, int, jsonb, timestamptz) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.triagem_conferencia_fechar(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.triagem_triar(uuid, int, text, uuid, text, jsonb, text[], text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.triagem_selos_pedido(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.triagem_malote_receber(uuid, text, numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.triagem_conferir_tubo(uuid, uuid, int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.triagem_conferir_incluir_sobra(uuid, uuid, int, jsonb, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.triagem_conferencia_fechar(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.triagem_triar(uuid, int, text, uuid, text, jsonb, text[], text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.triagem_selos_pedido(uuid) TO authenticated;

-- localizar também para quem recebe ou tria (mesma busca do T02)
CREATE OR REPLACE FUNCTION public.triagem__malote_guarda()
RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v uuid := public.get_user_company_id(auth.uid());
BEGIN
  IF auth.uid() IS NULL OR v IS NULL THEN RAISE EXCEPTION 'Faça login novamente' USING ERRCODE = '42501'; END IF;
  IF NOT public.triagem_modulo_ativo() THEN RAISE EXCEPTION 'A Triagem Lab não está ativa nesta empresa' USING ERRCODE = '42501'; END IF;
  IF NOT public.triagem_tem_permissao('triagem.malote.despachar') THEN
    RAISE EXCEPTION 'Você não tem a permissão "Montar e despachar malote"' USING ERRCODE = '42501'; END IF;
  RETURN v;
END $$;
