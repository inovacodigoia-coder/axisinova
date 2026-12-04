INSERT INTO public.system_settings (key, value)
VALUES
  ('partner_api_public_base_url', to_jsonb('https://taicjeqqizmsnlibwbbn.supabase.co'::text)),
  ('partner_api_post_rules', '{"protocolo_parceiro":true,"data_nascimento":true}'::jsonb)
ON CONFLICT (key) DO NOTHING;

COMMENT ON COLUMN public.partner_orders.protocolo_parceiro IS
  'Identificador único do pedido no sistema do parceiro; obrigatório em novos envios conforme system_settings.partner_api_post_rules.';

CREATE OR REPLACE FUNCTION public.api_partner_post_pre(_partner_id uuid, _company_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_lim jsonb;
  v_parc integer;
  v_emp integer;
  v_qtd_parc integer;
  v_qtd_emp integer;
  v_rules jsonb;
BEGIN
  IF _partner_id IS NULL OR _company_id IS NULL THEN
    RETURN jsonb_build_object('permitido', true, 'retry_after', 0);
  END IF;
  v_lim := public.api_limite_consumir(jsonb_build_array(
    jsonb_build_object('regra', 'partner_post_parceiro', 'chave', _partner_id::text),
    jsonb_build_object('regra', 'partner_post_empresa', 'chave', _company_id::text)));
  IF coalesce((v_lim->>'permitido')::boolean, true) IS NOT TRUE THEN
    RETURN v_lim;
  END IF;

  SELECT limite INTO v_parc FROM public.api__limite('fila_pendentes_parceiro');
  SELECT limite INTO v_emp FROM public.api__limite('fila_pendentes_empresa');

  SELECT count(*) FILTER (WHERE f.partner_id = _partner_id), count(*)
    INTO v_qtd_parc, v_qtd_emp
    FROM (
      SELECT po.partner_id FROM public.partner_orders po
       WHERE po.company_id = _company_id AND po.status IN ('received', 'error')
       LIMIT v_emp
    ) f;

  IF v_qtd_parc >= v_parc THEN
    RETURN jsonb_build_object('permitido', false, 'retry_after', 0, 'error_code', 'QUEUE_FULL',
                              'escopo', 'parceiro', 'limite', v_parc);
  END IF;
  IF v_qtd_emp >= v_emp THEN
    RETURN jsonb_build_object('permitido', false, 'retry_after', 0, 'error_code', 'QUEUE_FULL',
                              'escopo', 'empresa', 'limite', v_emp);
  END IF;

  SELECT coalesce(value, '{}'::jsonb) INTO v_rules
    FROM public.system_settings WHERE key = 'partner_api_post_rules';
  RETURN v_lim || jsonb_build_object('configuracao', jsonb_build_object(
    'exigir_protocolo', coalesce((v_rules->>'protocolo_parceiro')::boolean, true),
    'exigir_nascimento', coalesce((v_rules->>'data_nascimento')::boolean, true)
  ));
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.api_partner_post_pre(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.api_partner_post_pre(uuid, uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.partner_api_documentacao_config()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_base text;
  v_rules jsonb;
  v_limites jsonb;
BEGIN
  IF auth.uid() IS NULL AND coalesce(auth.jwt()->>'role', '') <> 'service_role' THEN
    RAISE EXCEPTION 'Login obrigatório';
  END IF;

  SELECT coalesce(value >> '', 'https://taicjeqqizmsnlibwbbn.supabase.co') INTO v_base
    FROM public.system_settings WHERE key = 'partner_api_public_base_url';
  SELECT coalesce(value, '{"protocolo_parceiro":true,"data_nascimento":true}'::jsonb) INTO v_rules
    FROM public.system_settings WHERE key = 'partner_api_post_rules';
  SELECT coalesce(jsonb_object_agg(regra, jsonb_build_object(
    'limite', limite, 'janela_segundos', janela_segundos, 'bloqueio_segundos', bloqueio_segundos
  )), '{}'::jsonb) INTO v_limites FROM public.api_limites_config;

  RETURN jsonb_build_object(
    'base_url', coalesce(v_base, 'https://taicjeqqizmsnlibwbbn.supabase.co'),
    'exigir_protocolo', coalesce((v_rules->>'protocolo_parceiro')::boolean, true),
    'exigir_nascimento', coalesce((v_rules->>'data_nascimento')::boolean, true),
    'limites', v_limites
  );
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.partner_api_documentacao_config() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.partner_api_documentacao_config() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.partner_api_configuracao_salvar(
  _base_url text,
  _exigir_protocolo boolean,
  _exigir_nascimento boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_url text := rtrim(btrim(_base_url), '/');
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_super_admin() THEN
    RAISE EXCEPTION 'Apenas o Super Admin pode alterar a configuração da API de parceiros';
  END IF;
  IF v_url IS NULL OR v_url !~ '^https://[^[:space:]]+$' OR length(v_url) > 500 THEN
    RAISE EXCEPTION 'Informe uma URL pública HTTPS válida';
  END IF;

  INSERT INTO public.system_settings(key, value) VALUES ('partner_api_public_base_url', to_jsonb(v_url))
    ON CONFLICT (key) DO UPDATE SET value = excluded.value;
  INSERT INTO public.system_settings(key, value) VALUES (
    'partner_api_post_rules', jsonb_build_object(
      'protocolo_parceiro', coalesce(_exigir_protocolo, true),
      'data_nascimento', coalesce(_exigir_nascimento, true)
    )
  ) ON CONFLICT (key) DO UPDATE SET value = excluded.value;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.partner_api_configuracao_salvar(text, boolean, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.partner_api_configuracao_salvar(text, boolean, boolean) TO authenticated, service_role;