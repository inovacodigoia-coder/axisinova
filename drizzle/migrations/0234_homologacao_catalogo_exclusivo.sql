CREATE OR REPLACE FUNCTION public.partner_sandbox_catalogo_copiar(_origem_id uuid, _sandbox_id uuid) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n integer;
BEGIN
 IF auth.uid() IS NULL OR NOT private.is_super_admin() THEN RAISE EXCEPTION 'Somente Super Admin' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM public.companies WHERE id=_sandbox_id AND is_sandbox AND partner_sandbox_enabled FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Destino deve ser sandbox com homologação ativa'; END IF;
 IF _origem_id=_sandbox_id OR NOT EXISTS(SELECT 1 FROM public.companies WHERE id=_origem_id AND NOT is_sandbox) THEN RAISE EXCEPTION 'Origem deve ser produção'; END IF;
 INSERT INTO public.partner_sandbox_catalogo(company_id,codigo,nome)
 SELECT _sandbox_id, e.codigo, e.name FROM (
  SELECT DISTINCT ON (upper(trim(internal_code))) upper(trim(internal_code)) AS codigo,name
  FROM public.exams WHERE company_id=_origem_id AND is_active AND type<>'clinical' AND nullif(trim(internal_code),'') IS NOT NULL
  ORDER BY upper(trim(internal_code)),id
 ) e ON CONFLICT(company_id,codigo) DO NOTHING;
 GET DIAGNOSTICS n=ROW_COUNT;
 INSERT INTO public.partner_sandbox_auditoria(company_id,usuario_id,acao,depois) VALUES(_sandbox_id,auth.uid(),'catalogo',jsonb_build_object('origem_id',_origem_id,'copiados',n));
 RETURN n;
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_sandbox_catalogo_copiar(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.partner_sandbox_catalogo_copiar(uuid,uuid) TO authenticated;