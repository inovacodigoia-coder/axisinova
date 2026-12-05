CREATE TABLE public.partner_api_ip_config (
 company_id uuid PRIMARY KEY REFERENCES public.companies(id),
 modo text NOT NULL DEFAULT 'desligado' CHECK(modo IN ('desligado','monitorar','bloquear')),
 updated_by uuid, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.partner_api_ip_config TO authenticated;
GRANT ALL ON public.partner_api_ip_config TO service_role;
ALTER TABLE public.partner_api_ip_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY partner_ip_config_super ON public.partner_api_ip_config FOR SELECT TO authenticated USING(private.is_super_admin());
CREATE TABLE public.partner_api_ips (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES public.companies(id),
 rede cidr NOT NULL, rotulo text NOT NULL CHECK(char_length(rotulo) BETWEEN 1 AND 120),
 ativo boolean NOT NULL DEFAULT true, justificativa text, created_by uuid, created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(company_id,rede));
GRANT SELECT ON public.partner_api_ips TO authenticated;
GRANT ALL ON public.partner_api_ips TO service_role;
ALTER TABLE public.partner_api_ips ENABLE ROW LEVEL SECURITY;
CREATE POLICY partner_ips_super ON public.partner_api_ips FOR SELECT TO authenticated USING(private.is_super_admin());
CREATE INDEX partner_api_ips_company_active_idx ON public.partner_api_ips(company_id) WHERE ativo;
CREATE TABLE public.partner_api_ip_auditoria (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid, created_by uuid, created_at timestamptz NOT NULL DEFAULT now(),
 objeto text NOT NULL, acao text NOT NULL, antes jsonb, depois jsonb);
GRANT SELECT ON public.partner_api_ip_auditoria TO authenticated;
GRANT SELECT,INSERT ON public.partner_api_ip_auditoria TO service_role;
ALTER TABLE public.partner_api_ip_auditoria ENABLE ROW LEVEL SECURITY;
CREATE POLICY partner_ip_audit_super ON public.partner_api_ip_auditoria FOR SELECT TO authenticated USING(private.is_super_admin());
CREATE INDEX partner_api_ip_auditoria_company_idx ON public.partner_api_ip_auditoria(company_id,created_at);
INSERT INTO public.system_settings(key,value) VALUES('partner_api_token_legacy_until','null'::jsonb) ON CONFLICT(key) DO NOTHING;
CREATE FUNCTION public.partner_api_ip_validar(_rede text,_confirmar boolean,_justificativa text)
RETURNS cidr LANGUAGE plpgsql IMMUTABLE SET search_path=public AS $$
DECLARE n cidr; r cidr;
BEGIN
 BEGIN n:=network(trim(_rede)::inet); EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION 'IP ou faixa CIDR inválida'; END;
 IF n IS NULL OR masklen(n)=0 THEN RAISE EXCEPTION 'Faixa universal não permitida'; END IF;
 IF family(n)=4 THEN
  FOREACH r IN ARRAY ARRAY['0.0.0.0/8'::cidr,'10.0.0.0/8','100.64.0.0/10','127.0.0.0/8','169.254.0.0/16','172.16.0.0/12','192.168.0.0/16','224.0.0.0/4','240.0.0.0/4'] LOOP
   IF n <<= r OR n >>= r THEN RAISE EXCEPTION 'Faixas privadas, locais ou reservadas não permitidas'; END IF;
  END LOOP;
  IF masklen(n)<24 AND (NOT coalesce(_confirmar,false) OR char_length(trim(coalesce(_justificativa,'')))<10) THEN RAISE EXCEPTION 'Faixa maior que /24 exige confirmação e justificativa de pelo menos 10 caracteres'; END IF;
 ELSE
  IF NOT n <<= '2000::/3'::cidr THEN RAISE EXCEPTION 'IPv6 deve ser público; faixas privadas e locais não permitidas'; END IF;
 END IF;
 RETURN n;
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_api_ip_validar(text,boolean,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.partner_api_ip_validar(text,boolean,text) TO service_role;
CREATE FUNCTION public.partner_api_ip_auditar() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 INSERT INTO partner_api_ip_auditoria(company_id,created_by,objeto,acao,antes,depois)
 VALUES(coalesce(NEW.company_id,OLD.company_id),auth.uid(),TG_TABLE_NAME,TG_OP,
 CASE WHEN TG_OP<>'INSERT' THEN to_jsonb(OLD) END,CASE WHEN TG_OP<>'DELETE' THEN to_jsonb(NEW) END);
 RETURN coalesce(NEW,OLD);
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_api_ip_auditar() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER partner_ip_config_audit AFTER INSERT OR UPDATE OR DELETE ON public.partner_api_ip_config FOR EACH ROW EXECUTE FUNCTION public.partner_api_ip_auditar();
CREATE TRIGGER partner_ips_audit AFTER INSERT OR UPDATE OR DELETE ON public.partner_api_ips FOR EACH ROW EXECUTE FUNCTION public.partner_api_ip_auditar();
CREATE FUNCTION public.partner_api_ip_salvar(_company_id uuid,_rede text,_rotulo text,_confirmar boolean DEFAULT false,_justificativa text DEFAULT NULL,_id uuid DEFAULT NULL,_ativo boolean DEFAULT true)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n cidr; v_id uuid;
BEGIN
 IF NOT private.is_super_admin() OR auth.uid() IS NULL THEN RAISE EXCEPTION 'Somente Super Admin' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM companies WHERE id=_company_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Empresa não encontrada'; END IF;
 n:=partner_api_ip_validar(_rede,_confirmar,_justificativa);
 IF char_length(trim(coalesce(_rotulo,''))) NOT BETWEEN 1 AND 120 THEN RAISE EXCEPTION 'Informe rótulo de até 120 caracteres'; END IF;
 IF _id IS NULL THEN
  IF (SELECT count(*) FROM partner_api_ips WHERE company_id=_company_id)>=50 THEN RAISE EXCEPTION 'Máximo de 50 entradas por empresa'; END IF;
  INSERT INTO partner_api_ips(company_id,rede,rotulo,justificativa,created_by,ativo) VALUES(_company_id,n,trim(_rotulo),nullif(trim(_justificativa),''),auth.uid(),coalesce(_ativo,true)) RETURNING id INTO v_id;
 ELSE
  UPDATE partner_api_ips SET rede=n,rotulo=trim(_rotulo),justificativa=nullif(trim(_justificativa),''),ativo=coalesce(_ativo,true) WHERE company_id=_company_id AND id=_id RETURNING id INTO v_id;
  IF v_id IS NULL THEN RAISE EXCEPTION 'Entrada não encontrada'; END IF;
 END IF;
 IF NOT EXISTS(SELECT 1 FROM partner_api_ips WHERE company_id=_company_id AND ativo) THEN
  UPDATE partner_api_ip_config SET modo='desligado',updated_by=auth.uid(),updated_at=now() WHERE company_id=_company_id AND modo='bloquear';
 END IF;
 RETURN v_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_api_ip_salvar(uuid,text,text,boolean,text,uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.partner_api_ip_salvar(uuid,text,text,boolean,text,uuid,boolean) TO authenticated;
CREATE FUNCTION public.partner_api_ip_remover(_company_id uuid,_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT private.is_super_admin() OR auth.uid() IS NULL THEN RAISE EXCEPTION 'Somente Super Admin' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM companies WHERE id=_company_id FOR UPDATE;
 DELETE FROM partner_api_ips WHERE company_id=_company_id AND id=_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Entrada não encontrada'; END IF;
 IF NOT EXISTS(SELECT 1 FROM partner_api_ips WHERE company_id=_company_id AND ativo) THEN
  UPDATE partner_api_ip_config SET modo='desligado',updated_by=auth.uid(),updated_at=now() WHERE company_id=_company_id AND modo='bloquear';
 END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_api_ip_remover(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.partner_api_ip_remover(uuid,uuid) TO authenticated;
CREATE FUNCTION public.partner_api_ip_modo(_company_id uuid,_modo text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT private.is_super_admin() OR auth.uid() IS NULL THEN RAISE EXCEPTION 'Somente Super Admin' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM companies WHERE id=_company_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Empresa não encontrada'; END IF;
 IF _modo IS NULL OR _modo NOT IN ('desligado','monitorar','bloquear') THEN RAISE EXCEPTION 'Modo inválido'; END IF;
 IF _modo='bloquear' AND NOT EXISTS(SELECT 1 FROM partner_api_ips WHERE company_id=_company_id AND ativo) THEN RAISE EXCEPTION 'Cadastre ao menos um IP ativo antes de bloquear'; END IF;
 INSERT INTO partner_api_ip_config(company_id,modo,updated_by) VALUES(_company_id,_modo,auth.uid()) ON CONFLICT(company_id) DO UPDATE SET modo=excluded.modo,updated_by=auth.uid(),updated_at=now();
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_api_ip_modo(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.partner_api_ip_modo(uuid,text) TO authenticated;
CREATE FUNCTION public.partner_api_seguranca_contexto(_company_id uuid,_ip text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v_modo text; v_total integer; v_permitido boolean; v_ip inet; v_until jsonb;
BEGIN
 IF coalesce(auth.jwt()->>'role','')<>'service_role' AND auth.jwt() IS NOT NULL THEN RAISE EXCEPTION 'Somente servidor' USING ERRCODE='42501'; END IF;
 SELECT modo INTO v_modo FROM partner_api_ip_config WHERE company_id=_company_id;
 BEGIN v_ip:=nullif(trim(_ip),'')::inet; EXCEPTION WHEN OTHERS THEN v_ip:=NULL; END;
 SELECT count(*),coalesce(bool_or(v_ip <<= rede),false) INTO v_total,v_permitido FROM partner_api_ips WHERE company_id=_company_id AND ativo;
 SELECT value INTO v_until FROM system_settings WHERE key='partner_api_token_legacy_until';
 RETURN jsonb_build_object('modo',coalesce(v_modo,'desligado'),'permitido',v_total=0 OR coalesce(v_modo,'desligado')='desligado' OR v_permitido,'legacy_until',v_until);
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_api_seguranca_contexto(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.partner_api_seguranca_contexto(uuid,text) TO service_role;
CREATE FUNCTION public.partner_api_ip_painel(_company_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v_modo text; v_lista jsonb; v_monitor bigint; v_block bigint; v_until jsonb;
BEGIN
 IF NOT private.is_super_admin() OR auth.uid() IS NULL THEN RAISE EXCEPTION 'Somente Super Admin' USING ERRCODE='42501'; END IF;
 SELECT modo INTO v_modo FROM partner_api_ip_config WHERE company_id=_company_id;
 SELECT coalesce(jsonb_agg(to_jsonb(i) ORDER BY created_at,id),'[]'::jsonb) INTO v_lista FROM partner_api_ips i WHERE company_id=_company_id;
 SELECT count(*) FILTER(WHERE error_code='IP_MONITOR'),count(*) FILTER(WHERE error_code='IP_BLOCKED') INTO v_monitor,v_block FROM api_request_logs WHERE company_id=_company_id AND created_at>=now()-interval '7 days';
 SELECT value INTO v_until FROM system_settings WHERE key='partner_api_token_legacy_until';
 RETURN jsonb_build_object('modo',coalesce(v_modo,'desligado'),'ips',v_lista,'monitor',v_monitor,'bloqueados',v_block,'legacy_until',v_until);
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_api_ip_painel(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.partner_api_ip_painel(uuid) TO authenticated;
CREATE FUNCTION public.partner_api_token_transicao(_iniciar boolean) RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_until timestamptz; v_antes jsonb;
BEGIN
 IF NOT private.is_super_admin() OR auth.uid() IS NULL THEN RAISE EXCEPTION 'Somente Super Admin' USING ERRCODE='42501'; END IF;
 SELECT value INTO v_antes FROM system_settings WHERE key='partner_api_token_legacy_until' FOR UPDATE;
 v_until:=CASE WHEN _iniciar THEN now()+interval '2 hours' ELSE NULL END;
 UPDATE system_settings SET value=coalesce(to_jsonb(v_until),'null'::jsonb) WHERE key='partner_api_token_legacy_until';
 INSERT INTO partner_api_ip_auditoria(created_by,objeto,acao,antes,depois) VALUES(auth.uid(),'partner_api_token_legacy_until','UPDATE',v_antes,coalesce(to_jsonb(v_until),'null'::jsonb));
 RETURN v_until;
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_api_token_transicao(boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.partner_api_token_transicao(boolean) TO authenticated;