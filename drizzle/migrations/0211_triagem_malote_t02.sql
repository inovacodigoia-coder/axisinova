
CREATE TABLE public.triagem_modulo (
  company_id uuid PRIMARY KEY REFERENCES public.companies(id) ON DELETE CASCADE,
  ativo boolean NOT NULL DEFAULT false,
  alterado_por uuid,
  alterado_em timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.triagem_modulo TO service_role;
ALTER TABLE public.triagem_modulo ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.triagem_modulo_ativo()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND coalesce((SELECT ativo FROM public.triagem_modulo
    WHERE company_id = public.get_user_company_id(auth.uid())), false);
$$;
REVOKE EXECUTE ON FUNCTION public.triagem_modulo_ativo() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.triagem_modulo_ativo() TO authenticated, service_role;

INSERT INTO public.triagem_modulo (company_id, ativo)
SELECT id, true FROM public.companies WHERE id = '7858af33-878e-40c4-9305-e912cc6655c3'
ON CONFLICT (company_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.lab_modulos_situacao(p_company uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_super_admin() THEN
    RAISE EXCEPTION 'Só o Super Admin pode ver a liberação dos módulos' USING ERRCODE = '42501';
  END IF;
  RETURN jsonb_build_object(
    'soroteca', coalesce((SELECT ativo FROM public.soroteca_modulo WHERE company_id = p_company), false),
    'painel', coalesce((SELECT ativo FROM public.lab_painel_modulo WHERE company_id = p_company), false),
    'relatorios', coalesce((SELECT ativo FROM public.lab_relatorios_modulo WHERE company_id = p_company), false),
    'triagem', coalesce((SELECT ativo FROM public.triagem_modulo WHERE company_id = p_company), false));
END $$;

CREATE OR REPLACE FUNCTION public.lab_modulo_definir(p_company uuid, p_modulo text, p_ativo boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_super_admin() THEN
    RAISE EXCEPTION 'Só o Super Admin pode ativar ou desativar este módulo' USING ERRCODE = '42501';
  END IF;
  IF p_ativo IS NULL OR NOT EXISTS (SELECT 1 FROM public.companies WHERE id = p_company) THEN
    RAISE EXCEPTION 'Empresa não encontrada';
  END IF;
  IF p_modulo = 'soroteca' THEN
    INSERT INTO public.soroteca_modulo (company_id, ativo, alterado_por, alterado_por_nome, alterado_em)
    VALUES (p_company, p_ativo, auth.uid(), public.soroteca__usuario_nome(), now())
    ON CONFLICT (company_id) DO UPDATE SET ativo = EXCLUDED.ativo, alterado_por = EXCLUDED.alterado_por,
      alterado_por_nome = EXCLUDED.alterado_por_nome, alterado_em = now();
  ELSIF p_modulo = 'painel' THEN
    INSERT INTO public.lab_painel_modulo (company_id, ativo, alterado_por, alterado_em)
    VALUES (p_company, p_ativo, auth.uid(), now())
    ON CONFLICT (company_id) DO UPDATE SET ativo = EXCLUDED.ativo, alterado_por = EXCLUDED.alterado_por, alterado_em = now();
  ELSIF p_modulo = 'relatorios' THEN
    INSERT INTO public.lab_relatorios_modulo (company_id, ativo, alterado_por, alterado_em)
    VALUES (p_company, p_ativo, auth.uid(), now())
    ON CONFLICT (company_id) DO UPDATE SET ativo = EXCLUDED.ativo, alterado_por = EXCLUDED.alterado_por, alterado_em = now();
  ELSIF p_modulo = 'triagem' THEN
    INSERT INTO public.triagem_modulo (company_id, ativo, alterado_por, alterado_em)
    VALUES (p_company, p_ativo, auth.uid(), now())
    ON CONFLICT (company_id) DO UPDATE SET ativo = EXCLUDED.ativo, alterado_por = EXCLUDED.alterado_por, alterado_em = now();
  ELSE
    RAISE EXCEPTION 'Módulo desconhecido';
  END IF;
  RETURN p_ativo;
END $$;

CREATE TABLE public.triagem_malote_contador (
  company_id uuid PRIMARY KEY REFERENCES public.companies(id) ON DELETE CASCADE,
  ultimo integer NOT NULL DEFAULT 0
);
GRANT ALL ON public.triagem_malote_contador TO service_role;
ALTER TABLE public.triagem_malote_contador ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.triagem_malote (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  numero integer NOT NULL,
  origem_id uuid NOT NULL REFERENCES public.origins(id) ON DELETE RESTRICT,
  destino_id uuid NOT NULL REFERENCES public.origins(id) ON DELETE RESTRICT,
  rota_id uuid REFERENCES public.triagem_rota(id) ON DELETE RESTRICT,
  saida_prevista timestamptz,
  condicao_id uuid NOT NULL REFERENCES public.triagem_condicao_transporte(id) ON DELETE RESTRICT,
  lacre text,
  status text NOT NULL DEFAULT 'aberto' CHECK (status IN ('aberto','fechado','em_transito','recebido','recebido_divergencia','cancelado')),
  transportador text,
  temp_saida numeric,
  temp_saida_fora_faixa boolean NOT NULL DEFAULT false,
  temp_saida_justificativa text,
  fechado_por uuid, fechado_por_nome text, fechado_em timestamptz,
  despachado_por uuid, despachado_por_nome text, despachado_em timestamptz,
  recebido_por uuid, recebido_por_nome text, recebido_em timestamptz,
  temp_chegada numeric,
  cancelado_motivo text,
  observacao text,
  criado_por uuid, criado_por_nome text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, numero)
);
CREATE INDEX triagem_malote_company_created_idx ON public.triagem_malote (company_id, created_at DESC);
CREATE INDEX triagem_malote_origem_idx ON public.triagem_malote (origem_id);
CREATE INDEX triagem_malote_destino_idx ON public.triagem_malote (destino_id);
CREATE INDEX triagem_malote_rota_idx ON public.triagem_malote (rota_id);
CREATE INDEX triagem_malote_condicao_idx ON public.triagem_malote (condicao_id);
GRANT SELECT ON public.triagem_malote TO authenticated;
GRANT ALL ON public.triagem_malote TO service_role;
ALTER TABLE public.triagem_malote ENABLE ROW LEVEL SECURITY;
CREATE POLICY triagem_malote_select ON public.triagem_malote FOR SELECT TO authenticated
  USING (company_id = (select public.get_user_company_id((select auth.uid())))
    AND (select public.triagem_modulo_ativo())
    AND ((select public.triagem_tem_permissao('triagem.malote.despachar')) OR (select public.triagem_tem_permissao('triagem.malote.receber'))));

CREATE TABLE public.triagem_malote_tubo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  malote_id uuid NOT NULL REFERENCES public.triagem_malote(id) ON DELETE RESTRICT,
  order_id uuid NOT NULL REFERENCES public.attendance_orders(id) ON DELETE RESTRICT,
  tubo_indice integer NOT NULL CHECK (tubo_indice > 0),
  codigo_amostra text NOT NULL,
  codigo_alfanumerico text NOT NULL,
  status text NOT NULL DEFAULT 'no_malote' CHECK (status IN ('no_malote','recebido','faltante','removido')),
  ativo boolean NOT NULL DEFAULT true,
  dados jsonb NOT NULL DEFAULT '{}'::jsonb,
  coletado_em timestamptz,
  aviso text,
  incluido_por uuid, incluido_por_nome text, incluido_em timestamptz NOT NULL DEFAULT now(),
  removido_por uuid, removido_por_nome text, removido_em timestamptz
);
CREATE UNIQUE INDEX triagem_malote_tubo_ativo_uk ON public.triagem_malote_tubo (company_id, codigo_alfanumerico) WHERE ativo;
CREATE INDEX triagem_malote_tubo_malote_idx ON public.triagem_malote_tubo (malote_id);
CREATE INDEX triagem_malote_tubo_order_idx ON public.triagem_malote_tubo (order_id);
GRANT SELECT ON public.triagem_malote_tubo TO authenticated;
GRANT ALL ON public.triagem_malote_tubo TO service_role;
ALTER TABLE public.triagem_malote_tubo ENABLE ROW LEVEL SECURITY;
CREATE POLICY triagem_malote_tubo_select ON public.triagem_malote_tubo FOR SELECT TO authenticated
  USING (company_id = (select public.get_user_company_id((select auth.uid())))
    AND (select public.triagem_modulo_ativo())
    AND ((select public.triagem_tem_permissao('triagem.malote.despachar')) OR (select public.triagem_tem_permissao('triagem.malote.receber'))));

CREATE TRIGGER trg_triagem_malote_auditoria AFTER INSERT OR UPDATE OR DELETE ON public.triagem_malote FOR EACH ROW EXECUTE FUNCTION public.apoio_auditar();
CREATE TRIGGER trg_triagem_malote_tubo_auditoria AFTER INSERT OR UPDATE OR DELETE ON public.triagem_malote_tubo FOR EACH ROW EXECUTE FUNCTION public.apoio_auditar();

-- guarda comum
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
REVOKE EXECUTE ON FUNCTION public.triagem__malote_guarda() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.triagem__malote_guarda() TO authenticated;

CREATE OR REPLACE FUNCTION public.triagem_malote_criar(p_origem uuid, p_destino uuid, p_rota uuid, p_saida_prevista timestamptz, p_condicao uuid, p_observacao text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_c uuid := public.triagem__malote_guarda(); v_n int; v_id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.origins WHERE id = p_origem AND company_id = v_c) THEN RAISE EXCEPTION 'Unidade de origem inválida'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.origins WHERE id = p_destino AND company_id = v_c AND papel_laboratorio) THEN
    RAISE EXCEPTION 'O destino precisa ser uma unidade com o papel "Laboratório que analisa"'; END IF;
  IF p_destino = p_origem THEN RAISE EXCEPTION 'O destino não pode ser a própria unidade'; END IF;
  IF p_condicao IS NULL OR NOT EXISTS (SELECT 1 FROM public.triagem_condicao_transporte WHERE id = p_condicao AND company_id = v_c AND ativo) THEN
    RAISE EXCEPTION 'Escolha a condição de transporte'; END IF;
  IF p_rota IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.triagem_rota WHERE id = p_rota AND company_id = v_c AND ativo AND p_origem = ANY(origem_ids)) THEN
    RAISE EXCEPTION 'Rota inválida para esta unidade'; END IF;
  INSERT INTO public.triagem_malote_contador (company_id, ultimo) VALUES (v_c, 1)
    ON CONFLICT (company_id) DO UPDATE SET ultimo = triagem_malote_contador.ultimo + 1
    RETURNING ultimo INTO v_n;
  INSERT INTO public.triagem_malote (company_id, numero, origem_id, destino_id, rota_id, saida_prevista, condicao_id, observacao, criado_por, criado_por_nome)
  VALUES (v_c, v_n, p_origem, p_destino, p_rota, p_saida_prevista, p_condicao, nullif(trim(coalesce(p_observacao,'')),''), auth.uid(), public.soroteca__usuario_nome())
  RETURNING id INTO v_id;
  RETURN jsonb_build_object('id', v_id, 'numero', v_n);
END $$;

-- localizar o tubo bipado (código da amostra ou alfanumérico)
CREATE OR REPLACE FUNCTION public.triagem_malote_localizar(p_codigo text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_c uuid := public.triagem__malote_guarda(); v_t text := upper(trim(coalesce(p_codigo,''))); v_seq int;
  v_o record; v_i int; r jsonb;
BEGIN
  IF length(v_t) < 3 THEN RETURN NULL; END IF;
  SELECT sequence_id INTO v_seq FROM public.companies WHERE id = v_c;
  -- código da amostra: <pedido>-<tubo>[-<empresa>]
  SELECT o.*, i AS idx INTO v_o FROM public.attendance_orders o
    CROSS JOIN LATERAL generate_series(1, 40) i
   WHERE o.company_id = v_c AND o.status::text NOT IN ('deleted','cancelled')
     AND upper(coalesce(o.order_number, o.protocol, '')) IN (regexp_replace(v_t, '-[^-]*$', ''), regexp_replace(v_t, '-[^-]*-[^-]*$', ''))
     AND upper(public.soroteca_codigo_tubo(coalesce(o.order_number, o.protocol), i, coalesce(o.empresa_seq, v_seq))) = v_t
   ORDER BY o.created_at DESC LIMIT 1;
  IF v_o.id IS NULL AND v_t ~ '^[A-Z][A-Z0-9]{7}[0-9]$' THEN
    SELECT o.*, i AS idx INTO v_o FROM public.attendance_orders o
      CROSS JOIN LATERAL generate_series(1, least(40, 2 + 2 * (
        SELECT count(*) FROM jsonb_array_elements(coalesce(o.lab_guides,'[]'::jsonb)) g, jsonb_array_elements(coalesce(g->'exams','[]'::jsonb)) e)::int)) i
     WHERE o.company_id = v_c AND o.status::text NOT IN ('deleted','cancelled')
       AND o.created_at >= now() - interval '120 days'
       AND public.soroteca_hash_amostra(public.soroteca_codigo_tubo(coalesce(o.order_number, o.protocol), i, coalesce(o.empresa_seq, v_seq))) = v_t
     ORDER BY o.created_at DESC LIMIT 1;
  END IF;
  IF v_o.id IS NULL THEN RETURN NULL; END IF;
  v_i := v_o.idx;
  SELECT jsonb_build_object(
    'order_id', v_o.id, 'tubo_indice', v_i,
    'protocolo', coalesce(v_o.order_number, v_o.protocol), 'empresa_seq', coalesce(v_o.empresa_seq, v_seq),
    'origin_id', v_o.origin_id, 'origin_name', coalesce(og.name, v_o.origin_name),
    'laboratorio_destino_id', og.laboratorio_destino_id,
    'paciente', coalesce(pt.name, v_o.patient_name),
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

CREATE OR REPLACE FUNCTION public.triagem_malote_incluir_tubo(p_malote uuid, p_order uuid, p_tubo int, p_dados jsonb, p_coletado_em timestamptz, p_aviso text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_c uuid := public.triagem__malote_guarda(); m record; o record; v_seq int; v_cod text; v_hash text; v_dest uuid; v_outro int; v_id uuid;
BEGIN
  SELECT * INTO m FROM public.triagem_malote WHERE id = p_malote AND company_id = v_c FOR UPDATE;
  IF m.id IS NULL THEN RAISE EXCEPTION 'Malote não encontrado'; END IF;
  IF m.status <> 'aberto' THEN RAISE EXCEPTION 'O malote Nº % não está aberto', m.numero; END IF;
  SELECT * INTO o FROM public.attendance_orders WHERE id = p_order AND company_id = v_c AND status::text NOT IN ('deleted','cancelled');
  IF o.id IS NULL THEN RAISE EXCEPTION 'Código não encontrado'; END IF;
  SELECT sequence_id INTO v_seq FROM public.companies WHERE id = v_c;
  v_cod := public.soroteca_codigo_tubo(coalesce(o.order_number, o.protocol), p_tubo, coalesce(o.empresa_seq, v_seq));
  v_hash := public.soroteca_hash_amostra(v_cod);
  IF o.origin_id IS DISTINCT FROM m.origem_id THEN RAISE EXCEPTION 'Tubo de outra unidade'; END IF;
  SELECT laboratorio_destino_id INTO v_dest FROM public.origins WHERE id = o.origin_id;
  IF v_dest IS DISTINCT FROM m.destino_id THEN RAISE EXCEPTION 'O destino deste tubo não é esse laboratório'; END IF;
  IF p_coletado_em IS NULL OR NOT EXISTS (
       SELECT 1 FROM jsonb_array_elements(coalesce(o.lab_guides,'[]'::jsonb)) g, jsonb_array_elements(coalesce(g->'exams','[]'::jsonb)) e
       WHERE nullif(e->>'collectedAt','') IS NOT NULL) THEN
    RAISE EXCEPTION 'Tubo sem coleta registrada'; END IF;
  SELECT mm.numero INTO v_outro FROM public.triagem_malote_tubo t JOIN public.triagem_malote mm ON mm.id = t.malote_id
    WHERE t.company_id = v_c AND t.ativo AND t.codigo_alfanumerico = v_hash LIMIT 1;
  IF v_outro IS NOT NULL THEN RAISE EXCEPTION 'Tubo já está no malote Nº %', v_outro; END IF;
  INSERT INTO public.triagem_malote_tubo (company_id, malote_id, order_id, tubo_indice, codigo_amostra, codigo_alfanumerico, dados, coletado_em, aviso, incluido_por, incluido_por_nome)
  VALUES (v_c, m.id, o.id, p_tubo, v_cod, v_hash, coalesce(p_dados,'{}'::jsonb), p_coletado_em, nullif(trim(coalesce(p_aviso,'')),''), auth.uid(), public.soroteca__usuario_nome())
  RETURNING id INTO v_id;
  UPDATE public.triagem_malote SET updated_at = now() WHERE id = m.id;
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.triagem_malote_remover_tubo(p_tubo uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_c uuid := public.triagem__malote_guarda(); v_st text;
BEGIN
  SELECT m.status INTO v_st FROM public.triagem_malote_tubo t JOIN public.triagem_malote m ON m.id = t.malote_id
   WHERE t.id = p_tubo AND t.company_id = v_c AND t.ativo FOR UPDATE OF t;
  IF v_st IS NULL THEN RAISE EXCEPTION 'Tubo não encontrado no malote'; END IF;
  IF v_st <> 'aberto' THEN RAISE EXCEPTION 'Só é possível remover tubos de malote aberto'; END IF;
  UPDATE public.triagem_malote_tubo SET status = 'removido', ativo = false, removido_por = auth.uid(),
    removido_por_nome = public.soroteca__usuario_nome(), removido_em = now()
  WHERE id = p_tubo AND company_id = v_c;
END $$;

CREATE OR REPLACE FUNCTION public.triagem_malote_fechar(p_malote uuid, p_lacre text, p_temp numeric, p_justificativa text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_c uuid := public.triagem__malote_guarda(); m record; c record; v_fora boolean;
BEGIN
  SELECT * INTO m FROM public.triagem_malote WHERE id = p_malote AND company_id = v_c FOR UPDATE;
  IF m.id IS NULL THEN RAISE EXCEPTION 'Malote não encontrado'; END IF;
  IF m.status <> 'aberto' THEN RAISE EXCEPTION 'Só é possível fechar malote aberto'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.triagem_malote_tubo WHERE malote_id = m.id AND ativo) THEN
    RAISE EXCEPTION 'Inclua ao menos 1 tubo antes de fechar'; END IF;
  IF p_temp IS NULL THEN RAISE EXCEPTION 'Informe a temperatura na saída (°C)'; END IF;
  IF p_temp < -100 OR p_temp > 100 THEN RAISE EXCEPTION 'Temperatura inválida'; END IF;
  SELECT * INTO c FROM public.triagem_condicao_transporte WHERE id = m.condicao_id;
  v_fora := (c.temp_min IS NOT NULL AND p_temp < c.temp_min) OR (c.temp_max IS NOT NULL AND p_temp > c.temp_max);
  IF v_fora AND length(trim(coalesce(p_justificativa,''))) < 10 THEN
    RAISE EXCEPTION 'Temperatura de transporte fora da faixa: escreva uma justificativa (mínimo 10 caracteres)'; END IF;
  UPDATE public.triagem_malote SET status = 'fechado', lacre = nullif(trim(coalesce(p_lacre,'')),''), temp_saida = p_temp,
    temp_saida_fora_faixa = v_fora, temp_saida_justificativa = CASE WHEN v_fora THEN trim(p_justificativa) END,
    fechado_por = auth.uid(), fechado_por_nome = public.soroteca__usuario_nome(), fechado_em = now(), updated_at = now()
  WHERE id = m.id;
  RETURN jsonb_build_object('fora_faixa', v_fora);
END $$;

CREATE OR REPLACE FUNCTION public.triagem_malote_reabrir(p_malote uuid, p_motivo text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_c uuid := public.triagem__malote_guarda(); v_st text;
BEGIN
  SELECT status INTO v_st FROM public.triagem_malote WHERE id = p_malote AND company_id = v_c FOR UPDATE;
  IF v_st IS NULL THEN RAISE EXCEPTION 'Malote não encontrado'; END IF;
  IF v_st <> 'fechado' THEN RAISE EXCEPTION 'Só é possível reabrir malote fechado e ainda não despachado'; END IF;
  IF length(trim(coalesce(p_motivo,''))) < 5 THEN RAISE EXCEPTION 'Informe o motivo da reabertura'; END IF;
  UPDATE public.triagem_malote SET status = 'aberto', fechado_por = NULL, fechado_por_nome = NULL, fechado_em = NULL,
    observacao = concat_ws(E'\n', observacao, 'Reaberto: ' || trim(p_motivo)), updated_at = now()
  WHERE id = p_malote;
END $$;

CREATE OR REPLACE FUNCTION public.triagem_malote_despachar(p_malote uuid, p_transportador text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_c uuid := public.triagem__malote_guarda(); v_st text;
BEGIN
  SELECT status INTO v_st FROM public.triagem_malote WHERE id = p_malote AND company_id = v_c FOR UPDATE;
  IF v_st IS NULL THEN RAISE EXCEPTION 'Malote não encontrado'; END IF;
  IF v_st <> 'fechado' THEN RAISE EXCEPTION 'Feche o malote antes de despachar'; END IF;
  IF length(trim(coalesce(p_transportador,''))) < 2 THEN RAISE EXCEPTION 'Informe o transportador'; END IF;
  UPDATE public.triagem_malote SET status = 'em_transito', transportador = trim(p_transportador),
    despachado_por = auth.uid(), despachado_por_nome = public.soroteca__usuario_nome(), despachado_em = now(), updated_at = now()
  WHERE id = p_malote;
END $$;

CREATE OR REPLACE FUNCTION public.triagem_malote_cancelar(p_malote uuid, p_motivo text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_c uuid := public.triagem__malote_guarda(); v_st text;
BEGIN
  SELECT status INTO v_st FROM public.triagem_malote WHERE id = p_malote AND company_id = v_c FOR UPDATE;
  IF v_st IS NULL THEN RAISE EXCEPTION 'Malote não encontrado'; END IF;
  IF v_st NOT IN ('aberto','fechado') THEN RAISE EXCEPTION 'Só é possível cancelar malote aberto ou fechado'; END IF;
  IF length(trim(coalesce(p_motivo,''))) < 5 THEN RAISE EXCEPTION 'Informe o motivo do cancelamento'; END IF;
  UPDATE public.triagem_malote_tubo SET status = 'removido', ativo = false, removido_por = auth.uid(),
    removido_por_nome = public.soroteca__usuario_nome(), removido_em = now()
  WHERE malote_id = p_malote AND company_id = v_c AND ativo;
  UPDATE public.triagem_malote SET status = 'cancelado', cancelado_motivo = trim(p_motivo), updated_at = now() WHERE id = p_malote;
END $$;

REVOKE EXECUTE ON FUNCTION public.triagem_malote_criar(uuid, uuid, uuid, timestamptz, uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.triagem_malote_localizar(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.triagem_malote_incluir_tubo(uuid, uuid, int, jsonb, timestamptz, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.triagem_malote_remover_tubo(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.triagem_malote_fechar(uuid, text, numeric, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.triagem_malote_reabrir(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.triagem_malote_despachar(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.triagem_malote_cancelar(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.triagem_malote_criar(uuid, uuid, uuid, timestamptz, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.triagem_malote_localizar(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.triagem_malote_incluir_tubo(uuid, uuid, int, jsonb, timestamptz, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.triagem_malote_remover_tubo(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.triagem_malote_fechar(uuid, text, numeric, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.triagem_malote_reabrir(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.triagem_malote_despachar(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.triagem_malote_cancelar(uuid, text) TO authenticated;
