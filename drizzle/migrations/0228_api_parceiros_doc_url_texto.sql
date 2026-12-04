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

  SELECT coalesce(value #>> '{}', 'https://taicjeqqizmsnlibwbbn.supabase.co') INTO v_base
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