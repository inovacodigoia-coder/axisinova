ALTER TABLE public.companies ADD COLUMN partner_sandbox_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE public.companies ADD COLUMN partner_sandbox_base_url text;
ALTER TABLE public.integration_oauth_clients ADD COLUMN is_sandbox boolean NOT NULL DEFAULT false;
ALTER TABLE public.api_partners ADD COLUMN sandbox_credentials jsonb NOT NULL DEFAULT '[]'::jsonb;
UPDATE public.companies SET partner_sandbox_enabled=true WHERE is_sandbox;
UPDATE public.integration_oauth_clients SET is_sandbox=true WHERE uso='parceiro' AND client_id LIKE 'axis_cid_test_%' AND company_id IN (SELECT id FROM public.companies WHERE is_sandbox);

CREATE TABLE public.partner_sandbox_catalogo (
 company_id uuid NOT NULL REFERENCES public.companies(id), codigo text NOT NULL, nome text NOT NULL,
 PRIMARY KEY(company_id,codigo)
);
GRANT SELECT ON public.partner_sandbox_catalogo TO authenticated;
GRANT ALL ON public.partner_sandbox_catalogo TO service_role;
ALTER TABLE public.partner_sandbox_catalogo ENABLE ROW LEVEL SECURITY;
CREATE POLICY hml_catalogo_ler ON public.partner_sandbox_catalogo FOR SELECT TO authenticated USING ((select private.is_super_admin()) OR company_id=(select public.get_user_company_id((select auth.uid()))));
INSERT INTO public.partner_sandbox_catalogo(company_id,codigo,nome)
 SELECT DISTINCT ON(e.company_id,upper(trim(e.internal_code))) e.company_id,upper(trim(e.internal_code)),e.name FROM public.exams e JOIN public.companies c ON c.id=e.company_id WHERE c.is_sandbox AND e.is_active AND e.type<>'clinical' AND nullif(trim(e.internal_code),'') IS NOT NULL ORDER BY e.company_id,upper(trim(e.internal_code)),e.id;

CREATE TABLE public.partner_sandbox_orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES public.companies(id), partner_id uuid NOT NULL REFERENCES public.api_partners(id),
 client_id text NOT NULL, protocolo_parceiro text NOT NULL, status text NOT NULL DEFAULT 'received', payload jsonb NOT NULL DEFAULT '{}'::jsonb,
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(company_id,partner_id,protocolo_parceiro)
);
GRANT SELECT ON public.partner_sandbox_orders TO authenticated;
GRANT ALL ON public.partner_sandbox_orders TO service_role;
ALTER TABLE public.partner_sandbox_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY hml_orders_ler ON public.partner_sandbox_orders FOR SELECT TO authenticated USING ((select private.is_super_admin()) OR company_id=(select public.get_user_company_id((select auth.uid()))));
CREATE INDEX hml_orders_empresa_data ON public.partner_sandbox_orders(company_id,created_at DESC,id);
CREATE INDEX hml_orders_parceiro ON public.partner_sandbox_orders(partner_id,created_at DESC);

CREATE TABLE public.partner_sandbox_runs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES public.companies(id), partner_id uuid NOT NULL REFERENCES public.api_partners(id),
 usuario_id uuid, protocolo_parceiro text NOT NULL, checks jsonb NOT NULL, aprovado boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.partner_sandbox_runs TO authenticated;
GRANT ALL ON public.partner_sandbox_runs TO service_role;
ALTER TABLE public.partner_sandbox_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY hml_runs_ler ON public.partner_sandbox_runs FOR SELECT TO authenticated USING ((select private.is_super_admin()) OR company_id=(select public.get_user_company_id((select auth.uid()))));
CREATE INDEX hml_runs_empresa_data ON public.partner_sandbox_runs(company_id,created_at DESC,id);
CREATE INDEX hml_runs_parceiro ON public.partner_sandbox_runs(partner_id,created_at DESC);
CREATE INDEX hml_runs_usuario ON public.partner_sandbox_runs(usuario_id);

CREATE FUNCTION public.partner_homologacao_gestor(_company_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT auth.uid() IS NOT NULL AND (private.is_super_admin() OR (_company_id=get_user_company_id(auth.uid()) AND (
 is_company_manager(auth.uid()) OR EXISTS(SELECT 1 FROM sector_users su JOIN company_sectors s ON s.id=su.sector_id AND s.company_id=su.company_id JOIN access_profiles ap ON ap.company_id=su.company_id AND ap.id=ANY(s.allowed_profile_ids) WHERE su.user_id=auth.uid() AND su.company_id=_company_id AND ap.is_active AND ((ap.permissions->'settings') ?| array['edit','approve'] OR (ap.permissions->'users') ? 'create')))));
$$;
REVOKE EXECUTE ON FUNCTION public.partner_homologacao_gestor(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.partner_homologacao_gestor(uuid) TO authenticated,service_role;

CREATE FUNCTION public.partner_homologacao_contexto(_company_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR (NOT private.is_super_admin() AND _company_id IS DISTINCT FROM get_user_company_id(auth.uid())) THEN RAISE EXCEPTION 'Acesso negado' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM companies WHERE id=_company_id) THEN RAISE EXCEPTION 'Empresa não encontrada'; END IF;
 RETURN jsonb_build_object('is_sandbox',(SELECT partner_sandbox_enabled FROM companies WHERE id=_company_id),'legacy_sandbox',(SELECT is_sandbox FROM companies WHERE id=_company_id),'can_manage',partner_homologacao_gestor(_company_id),'cpfs',coalesce((SELECT jsonb_agg(jsonb_build_object('cpf',cpf,'rotulo',rotulo,'ativo',ativo) ORDER BY cpf) FROM partner_sandbox_cpfs WHERE company_id=_company_id),'[]'::jsonb),'catalog',coalesce((SELECT jsonb_agg(jsonb_build_object('code',codigo,'name',nome,'workbench','Homologação') ORDER BY nome,codigo) FROM partner_sandbox_catalogo WHERE company_id=_company_id),'[]'::jsonb),'base_url',coalesce((SELECT partner_sandbox_base_url FROM companies WHERE id=_company_id),(SELECT value#>>'{}' FROM system_settings WHERE key='partner_api_sandbox_base_url'),(SELECT value#>>'{}' FROM system_settings WHERE key='partner_api_public_base_url')));
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_homologacao_contexto(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.partner_homologacao_contexto(uuid) TO authenticated;

CREATE FUNCTION public.partner_homologacao_configurar(_company_id uuid,_ativo boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE antes boolean;
BEGIN
 IF auth.uid() IS NULL OR NOT private.is_super_admin() THEN RAISE EXCEPTION 'Somente Super Admin' USING ERRCODE='42501'; END IF;
 IF _ativo IS NULL THEN RAISE EXCEPTION 'Estado obrigatório'; END IF;
 SELECT partner_sandbox_enabled INTO antes FROM companies WHERE id=_company_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Empresa não encontrada'; END IF;
 PERFORM set_config('partner.hml_editar','on',true);
 UPDATE companies SET partner_sandbox_enabled=_ativo WHERE id=_company_id;
 PERFORM set_config('partner.hml_editar','off',true);
 INSERT INTO partner_sandbox_auditoria(company_id,usuario_id,acao,antes,depois) VALUES(_company_id,auth.uid(),'homologacao_independente',jsonb_build_object('ativo',antes),jsonb_build_object('ativo',_ativo));
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_homologacao_configurar(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.partner_homologacao_configurar(uuid,boolean) TO authenticated;

CREATE FUNCTION public.partner_homologacao_empresa_guarda() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF (TG_OP='INSERT' AND (NEW.partner_sandbox_enabled OR NEW.partner_sandbox_base_url IS NOT NULL)) OR (TG_OP='UPDATE' AND (NEW.partner_sandbox_enabled IS DISTINCT FROM OLD.partner_sandbox_enabled OR NEW.partner_sandbox_base_url IS DISTINCT FROM OLD.partner_sandbox_base_url)) THEN
  IF NOT private.is_super_admin() OR coalesce(current_setting('partner.hml_editar',true),'')<>'on' THEN RAISE EXCEPTION 'Use a configuração de homologação do Super Admin' USING ERRCODE='42501'; END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_homologacao_empresa_guarda() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER partner_homologacao_empresa_guarda BEFORE INSERT OR UPDATE ON public.companies FOR EACH ROW EXECUTE FUNCTION public.partner_homologacao_empresa_guarda();

CREATE FUNCTION public.partner_homologacao_cpf_salvar(_company_id uuid,_cpf text,_rotulo text,_ativo boolean DEFAULT true) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v text:=regexp_replace(coalesce(_cpf,''),'[^0-9]','','g');
BEGIN
 IF NOT partner_homologacao_gestor(_company_id) THEN RAISE EXCEPTION 'Acesso negado' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM companies WHERE id=_company_id AND partner_sandbox_enabled FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Homologação não ativada'; END IF;
 IF NOT partner_sandbox_cpf_valido(v) OR length(trim(coalesce(_rotulo,''))) NOT BETWEEN 1 AND 120 OR _ativo IS NULL THEN RAISE EXCEPTION 'CPF, identificação ou estado inválido'; END IF;
 INSERT INTO partner_sandbox_cpfs(company_id,cpf,rotulo,ativo) VALUES(_company_id,v,trim(_rotulo),_ativo) ON CONFLICT(company_id,cpf) DO UPDATE SET rotulo=excluded.rotulo,ativo=excluded.ativo;
 INSERT INTO partner_sandbox_auditoria(company_id,usuario_id,acao,depois) VALUES(_company_id,auth.uid(),'cpf_homologacao',jsonb_build_object('cpf',v,'ativo',_ativo));
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_homologacao_cpf_salvar(uuid,text,text,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.partner_homologacao_cpf_salvar(uuid,text,text,boolean) TO authenticated;

CREATE FUNCTION public.partner_homologacao_catalogo_sincronizar(_company_id uuid) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n integer;
BEGIN
 IF NOT partner_homologacao_gestor(_company_id) THEN RAISE EXCEPTION 'Acesso negado' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM companies WHERE id=_company_id AND partner_sandbox_enabled FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Homologação não ativada'; END IF;
 INSERT INTO partner_sandbox_catalogo(company_id,codigo,nome) SELECT DISTINCT ON(upper(trim(internal_code))) _company_id,upper(trim(internal_code)),name FROM exams WHERE company_id=_company_id AND is_active AND type<>'clinical' AND nullif(trim(internal_code),'') IS NOT NULL ORDER BY upper(trim(internal_code)),id ON CONFLICT(company_id,codigo) DO UPDATE SET nome=excluded.nome;
 GET DIAGNOSTICS n=ROW_COUNT;
 INSERT INTO partner_sandbox_auditoria(company_id,usuario_id,acao,depois) VALUES(_company_id,auth.uid(),'catalogo_homologacao',jsonb_build_object('sincronizados',n));
 RETURN n;
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_homologacao_catalogo_sincronizar(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.partner_homologacao_catalogo_sincronizar(uuid) TO authenticated;

CREATE FUNCTION public.partner_homologacao_url_salvar(_company_id uuid,_base_url text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE u text:=regexp_replace(trim(coalesce(_base_url,'')),'/+$','');
BEGIN
 IF auth.uid() IS NULL OR NOT private.is_super_admin() THEN RAISE EXCEPTION 'Somente Super Admin' USING ERRCODE='42501'; END IF;
 IF u<>'' AND (length(u)>500 OR u !~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?(/[A-Za-z0-9._~/-]*)?$') THEN RAISE EXCEPTION 'Informe URL HTTPS sem credenciais, query ou fragmento'; END IF;
 PERFORM set_config('partner.hml_editar','on',true);
 UPDATE companies SET partner_sandbox_base_url=nullif(u,'') WHERE id=_company_id;
 PERFORM set_config('partner.hml_editar','off',true);
 INSERT INTO partner_sandbox_auditoria(company_id,usuario_id,acao,depois) VALUES(_company_id,auth.uid(),'url_homologacao',jsonb_build_object('url',nullif(u,'')));
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_homologacao_url_salvar(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.partner_homologacao_url_salvar(uuid,text) TO authenticated;

CREATE FUNCTION public.partner_homologacao_credencial(_partner_id uuid,_company_id uuid,_client_id text,_secret_hash text,_created_by uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_id uuid; lista jsonb; v_now timestamptz:=now();
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Somente serviço' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM companies WHERE id=_company_id AND partner_sandbox_enabled FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Homologação não ativada'; END IF;
 SELECT sandbox_credentials INTO lista FROM api_partners WHERE id=_partner_id AND company_id=_company_id AND archived_at IS NULL FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Parceiro não encontrado'; END IF;
 IF _client_id NOT LIKE 'axis_cid_test_%' OR _secret_hash !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'Credencial inválida'; END IF;
 UPDATE integration_oauth_clients SET is_active=false,revoked_at=coalesce(revoked_at,v_now) WHERE company_id=_company_id AND partner_id=_partner_id AND is_sandbox AND (is_active OR revoked_at IS NULL);
 INSERT INTO integration_oauth_clients(company_id,name,client_id,secret_hash,scopes,created_by,is_active,partner_id,uso,is_sandbox) VALUES(_company_id,'Homologação de parceiros',_client_id,_secret_hash,ARRAY['exams:read','orders:read','orders:write'],_created_by,true,_partner_id,'parceiro',true) RETURNING id INTO v_id;
 UPDATE api_partners SET sandbox_credentials=jsonb_build_array(jsonb_build_object('method','oauth2','clientId',_client_id,'masked',left(_client_id,14)||'••••'||right(_client_id,4),'createdAt',v_now,'revokedAt',NULL))||coalesce((SELECT jsonb_agg(c||jsonb_build_object('revokedAt',coalesce(c->>'revokedAt',v_now::text))) FROM jsonb_array_elements(lista) c),'[]'::jsonb) WHERE id=_partner_id AND company_id=_company_id;
 INSERT INTO partner_sandbox_auditoria(company_id,usuario_id,acao,depois) VALUES(_company_id,_created_by,'credencial_homologacao',jsonb_build_object('parceiro_id',_partner_id));
 RETURN v_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_homologacao_credencial(uuid,uuid,text,text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.partner_homologacao_credencial(uuid,uuid,text,text,uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.parceiro_credencial_regenerar(_partner_id uuid,_company_id uuid,_client_id text,_secret_hash text,_name text,_scopes text[],_created_by uuid,_method text DEFAULT 'oauth2') RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_partner record;v_id uuid;v_now timestamptz:=now();v_creds jsonb;v_lista jsonb;
BEGIN
 SELECT id,company_id,credentials,archived_at INTO v_partner FROM api_partners WHERE id=_partner_id AND company_id=_company_id FOR UPDATE;
 IF v_partner.id IS NULL THEN RAISE EXCEPTION 'Parceiro não encontrado' USING ERRCODE='P0002';END IF;
 IF v_partner.archived_at IS NOT NULL THEN RAISE EXCEPTION 'Parceiro arquivado' USING ERRCODE='P0003';END IF;
 v_lista:=CASE WHEN jsonb_typeof(v_partner.credentials)='array' THEN v_partner.credentials ELSE '[]'::jsonb END;
 UPDATE integration_oauth_clients o SET is_active=false,revoked_at=coalesce(o.revoked_at,v_now) WHERE o.company_id=_company_id AND NOT o.is_sandbox AND (o.partner_id=_partner_id OR o.client_id IN(SELECT cr->>'clientId' FROM jsonb_array_elements(v_lista) cr)) AND (o.is_active OR o.revoked_at IS NULL);
 INSERT INTO integration_oauth_clients(company_id,name,client_id,secret_hash,scopes,created_by,is_active,partner_id,uso) VALUES(_company_id,_name,_client_id,_secret_hash,_scopes,_created_by,true,_partner_id,'parceiro') RETURNING id INTO v_id;
 SELECT coalesce(jsonb_agg(CASE WHEN nullif(x.cr->>'revokedAt','') IS NULL THEN x.cr||jsonb_build_object('revokedAt',v_now) ELSE x.cr END ORDER BY x.ord),'[]'::jsonb) INTO v_creds FROM jsonb_array_elements(v_lista) WITH ORDINALITY AS x(cr,ord);
 UPDATE api_partners SET auth_method=coalesce(nullif(_method,''),'oauth2'),credentials=jsonb_build_array(jsonb_build_object('method',coalesce(nullif(_method,''),'oauth2'),'masked',left(_client_id,8)||'••••••'||right(_client_id,4),'clientId',_client_id,'createdAt',v_now,'revokedAt',NULL))||v_creds WHERE id=_partner_id AND company_id=_company_id;
 RETURN v_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.parceiro_credencial_regenerar(uuid,uuid,text,text,text,text[],uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.parceiro_credencial_regenerar(uuid,uuid,text,text,text,text[],uuid,text) TO service_role;

CREATE FUNCTION public.partner_homologacao_fila_guarda() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM companies c JOIN api_partners p ON p.company_id=c.id JOIN integration_oauth_clients o ON o.company_id=c.id AND o.partner_id=p.id WHERE c.id=NEW.company_id AND c.partner_sandbox_enabled AND p.id=NEW.partner_id AND p.status='active' AND p.archived_at IS NULL AND p.api_authorized AND c.partner_api_enabled AND o.client_id=NEW.client_id AND o.is_sandbox AND o.is_active AND o.revoked_at IS NULL) THEN RAISE EXCEPTION 'Homologação ou credencial não autorizada' USING ERRCODE='42501'; END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_homologacao_fila_guarda() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER partner_homologacao_fila_guarda BEFORE INSERT ON public.partner_sandbox_orders FOR EACH ROW EXECUTE FUNCTION public.partner_homologacao_fila_guarda();

CREATE FUNCTION public.partner_homologacao_producao_guarda() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF EXISTS(SELECT 1 FROM integration_oauth_clients WHERE client_id=NEW.client_id AND company_id=NEW.company_id AND is_sandbox) THEN RAISE EXCEPTION 'Credencial de homologação não grava na fila de produção' USING ERRCODE='42501'; END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_homologacao_producao_guarda() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER partner_homologacao_producao_guarda BEFORE INSERT OR UPDATE ON public.partner_orders FOR EACH ROW EXECUTE FUNCTION public.partner_homologacao_producao_guarda();