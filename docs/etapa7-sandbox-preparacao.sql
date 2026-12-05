-- PREPARAÇÃO: não aplicado. Enviar o conteúdo integral ao serviço de migrations
-- somente no horário autorizado. Não marca empresas nem copia catálogo sozinho.
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS is_sandbox boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.companies.is_sandbox IS 'Homologação sem criação de pacientes/atendimentos; alteração exclusiva Super Admin auditada.';

CREATE TABLE public.partner_sandbox_cpfs (
  company_id uuid NOT NULL REFERENCES public.companies(id),
  cpf text NOT NULL,
  rotulo text NOT NULL,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (company_id, cpf)
);
GRANT SELECT ON public.partner_sandbox_cpfs TO authenticated;
GRANT ALL ON public.partner_sandbox_cpfs TO service_role;
ALTER TABLE public.partner_sandbox_cpfs ENABLE ROW LEVEL SECURITY;
CREATE POLICY sandbox_cpfs_ler ON public.partner_sandbox_cpfs FOR SELECT TO authenticated
USING ((select private.is_super_admin()) OR company_id = (select public.get_user_company_id((select auth.uid()))));

CREATE TABLE public.partner_sandbox_auditoria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  usuario_id uuid,
  acao text NOT NULL,
  antes jsonb,
  depois jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.partner_sandbox_auditoria TO authenticated;
GRANT ALL ON public.partner_sandbox_auditoria TO service_role;
ALTER TABLE public.partner_sandbox_auditoria ENABLE ROW LEVEL SECURITY;
CREATE POLICY sandbox_auditoria_ler ON public.partner_sandbox_auditoria FOR SELECT TO authenticated
USING ((select private.is_super_admin()));
CREATE INDEX sandbox_auditoria_empresa_data ON public.partner_sandbox_auditoria(company_id, created_at DESC);
CREATE INDEX sandbox_auditoria_usuario ON public.partner_sandbox_auditoria(usuario_id);

CREATE FUNCTION public.partner_sandbox_cpf_valido(_cpf text) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE s integer; r integer; i integer; v text := regexp_replace(coalesce(_cpf,''),'[^0-9]','','g');
BEGIN
 IF length(v)<>11 OR v ~ '^(.)\1{10}$' THEN RETURN false; END IF;
 s:=0; FOR i IN 1..9 LOOP s:=s+substring(v,i,1)::integer*(11-i); END LOOP;
 r:=s%11; IF substring(v,10,1)::integer<>(CASE WHEN r<2 THEN 0 ELSE 11-r END) THEN RETURN false; END IF;
 s:=0; FOR i IN 1..10 LOOP s:=s+substring(v,i,1)::integer*(12-i); END LOOP;
 r:=s%11; RETURN substring(v,11,1)::integer=(CASE WHEN r<2 THEN 0 ELSE 11-r END);
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_sandbox_cpf_valido(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.partner_sandbox_cpf_valido(text) TO service_role;

CREATE FUNCTION public.partner_sandbox_empresa_guarda() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF (TG_OP='INSERT' AND NEW.is_sandbox) OR (TG_OP='UPDATE' AND NEW.is_sandbox IS DISTINCT FROM OLD.is_sandbox) THEN
  IF NOT private.is_super_admin() OR coalesce(current_setting('partner.sandbox_editar',true),'')<>'on' THEN
   RAISE EXCEPTION 'Somente Super Admin via configuração de homologação' USING ERRCODE='42501';
  END IF;
  INSERT INTO partner_sandbox_auditoria(company_id,usuario_id,acao,antes,depois)
  VALUES(NEW.id,auth.uid(),'ambiente',CASE WHEN TG_OP='UPDATE' THEN jsonb_build_object('is_sandbox',OLD.is_sandbox) ELSE NULL END,jsonb_build_object('is_sandbox',NEW.is_sandbox));
 END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_sandbox_empresa_guarda() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER partner_sandbox_empresa_guarda BEFORE INSERT OR UPDATE ON public.companies FOR EACH ROW EXECUTE FUNCTION public.partner_sandbox_empresa_guarda();

CREATE FUNCTION public.partner_sandbox_configurar(_company_id uuid,_ativo boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT private.is_super_admin() THEN RAISE EXCEPTION 'Somente Super Admin' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM companies WHERE id=_company_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Empresa não encontrada'; END IF;
 IF _ativo IS NULL THEN RAISE EXCEPTION 'Estado obrigatório'; END IF;
 IF EXISTS(SELECT 1 FROM api_partners WHERE company_id=_company_id AND archived_at IS NULL AND api_authorized) THEN
  RAISE EXCEPTION 'Desautorize os parceiros antes de alterar o ambiente';
 END IF;
 PERFORM set_config('partner.sandbox_editar','on',true);
 UPDATE companies SET is_sandbox=_ativo WHERE id=_company_id;
 PERFORM set_config('partner.sandbox_editar','off',true);
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_sandbox_configurar(uuid,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.partner_sandbox_configurar(uuid,boolean) TO authenticated;

CREATE FUNCTION public.partner_sandbox_cpf_salvar(_company_id uuid,_cpf text,_rotulo text,_ativo boolean DEFAULT true) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v text:=regexp_replace(coalesce(_cpf,''),'[^0-9]','','g'); oldrow jsonb;
BEGIN
 IF NOT private.is_super_admin() THEN RAISE EXCEPTION 'Somente Super Admin' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM companies WHERE id=_company_id AND is_sandbox FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Empresa não é sandbox'; END IF;
 IF NOT partner_sandbox_cpf_valido(v) OR length(trim(coalesce(_rotulo,''))) NOT BETWEEN 1 AND 120 OR _ativo IS NULL THEN RAISE EXCEPTION 'CPF, rótulo ou estado inválido'; END IF;
 SELECT to_jsonb(c) INTO oldrow FROM partner_sandbox_cpfs c WHERE company_id=_company_id AND cpf=v;
 INSERT INTO partner_sandbox_cpfs(company_id,cpf,rotulo,ativo) VALUES(_company_id,v,trim(_rotulo),_ativo)
 ON CONFLICT(company_id,cpf) DO UPDATE SET rotulo=excluded.rotulo,ativo=excluded.ativo;
 INSERT INTO partner_sandbox_auditoria(company_id,usuario_id,acao,antes,depois)
 VALUES(_company_id,auth.uid(),'cpf',oldrow,jsonb_build_object('cpf',v,'rotulo',trim(_rotulo),'ativo',_ativo));
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_sandbox_cpf_salvar(uuid,text,text,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.partner_sandbox_cpf_salvar(uuid,text,text,boolean) TO authenticated;

CREATE FUNCTION public.partner_sandbox_contexto(_company_id uuid,_cpf text DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE sb boolean;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Somente serviço' USING ERRCODE='42501'; END IF;
 SELECT is_sandbox INTO sb FROM companies WHERE id=_company_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Empresa não encontrada'; END IF;
 RETURN jsonb_build_object('is_sandbox',sb,'cpf_permitido',NOT sb OR EXISTS(SELECT 1 FROM partner_sandbox_cpfs WHERE company_id=_company_id AND ativo AND cpf=regexp_replace(coalesce(_cpf,''),'[^0-9]','','g')));
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_sandbox_contexto(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.partner_sandbox_contexto(uuid,text) TO service_role;

CREATE FUNCTION public.partner_sandbox_clinico_guarda() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF EXISTS(SELECT 1 FROM companies WHERE id=NEW.company_id AND is_sandbox) THEN
  RAISE EXCEPTION 'Homologação não cria pacientes ou atendimentos reais' USING ERRCODE='42501';
 END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_sandbox_clinico_guarda() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER aa_partner_sandbox_paciente BEFORE INSERT ON public.patients FOR EACH ROW EXECUTE FUNCTION public.partner_sandbox_clinico_guarda();
CREATE TRIGGER aa_partner_sandbox_atendimento BEFORE INSERT ON public.attendance_orders FOR EACH ROW EXECUTE FUNCTION public.partner_sandbox_clinico_guarda();

CREATE FUNCTION public.partner_sandbox_catalogo_copiar(_origem_id uuid,_sandbox_id uuid) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n integer;
BEGIN
 IF NOT private.is_super_admin() THEN RAISE EXCEPTION 'Somente Super Admin' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM companies WHERE id=_sandbox_id AND is_sandbox FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Destino deve ser sandbox'; END IF;
 IF _origem_id=_sandbox_id OR NOT EXISTS(SELECT 1 FROM companies WHERE id=_origem_id AND NOT is_sandbox) THEN RAISE EXCEPTION 'Origem deve ser produção'; END IF;
 INSERT INTO exams(company_id,name,internal_code,type,is_active)
 SELECT _sandbox_id,e.name,e.internal_code,'lab',true FROM (
  SELECT DISTINCT ON (upper(trim(internal_code))) name,internal_code FROM exams
  WHERE company_id=_origem_id AND is_active AND type<>'clinical' AND nullif(trim(internal_code),'') IS NOT NULL
  ORDER BY upper(trim(internal_code)),id
 ) e WHERE NOT EXISTS(SELECT 1 FROM exams d WHERE d.company_id=_sandbox_id AND upper(trim(d.internal_code))=upper(trim(e.internal_code)));
 GET DIAGNOSTICS n=ROW_COUNT;
 INSERT INTO partner_sandbox_auditoria(company_id,usuario_id,acao,depois) VALUES(_sandbox_id,auth.uid(),'catalogo',jsonb_build_object('origem_id',_origem_id,'copiados',n));
 RETURN n;
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_sandbox_catalogo_copiar(uuid,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.partner_sandbox_catalogo_copiar(uuid,uuid) TO authenticated;

CREATE FUNCTION public.partner_sandbox_guia(_company_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR (NOT private.is_super_admin() AND _company_id IS DISTINCT FROM get_user_company_id(auth.uid())) THEN
  RAISE EXCEPTION 'Acesso negado' USING ERRCODE='42501';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM companies WHERE id=_company_id) THEN RAISE EXCEPTION 'Empresa não encontrada'; END IF;
 RETURN jsonb_build_object('is_sandbox',(SELECT is_sandbox FROM companies WHERE id=_company_id),
  'cpfs',coalesce((SELECT jsonb_agg(jsonb_build_object('cpf',cpf,'rotulo',rotulo,'ativo',ativo) ORDER BY cpf) FROM partner_sandbox_cpfs WHERE company_id=_company_id),'[]'::jsonb),
  'base_url',coalesce((SELECT value#>>'{}' FROM system_settings WHERE key='partner_api_sandbox_base_url'),(SELECT value#>>'{}' FROM system_settings WHERE key='partner_api_public_base_url')));
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_sandbox_guia(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.partner_sandbox_guia(uuid) TO authenticated;

CREATE FUNCTION public.partner_sandbox_url_salvar(_company_id uuid,_base_url text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE u text:=regexp_replace(trim(coalesce(_base_url,'')),'/+$',''); oldurl jsonb;
BEGIN
 IF NOT private.is_super_admin() THEN RAISE EXCEPTION 'Somente Super Admin' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM companies WHERE id=_company_id AND is_sandbox) THEN RAISE EXCEPTION 'Empresa não é sandbox'; END IF;
 IF length(u)>500 OR u !~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?(/[A-Za-z0-9._~/-]*)?$' THEN RAISE EXCEPTION 'Informe URL HTTPS sem credenciais, query ou fragmento'; END IF;
 SELECT value INTO oldurl FROM system_settings WHERE key='partner_api_sandbox_base_url';
 INSERT INTO system_settings(key,value) VALUES('partner_api_sandbox_base_url',to_jsonb(u)) ON CONFLICT(key) DO UPDATE SET value=excluded.value;
 INSERT INTO partner_sandbox_auditoria(company_id,usuario_id,acao,antes,depois) VALUES(_company_id,auth.uid(),'url',oldurl,to_jsonb(u));
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_sandbox_url_salvar(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.partner_sandbox_url_salvar(uuid,text) TO authenticated;