ALTER TABLE public.api_partners ADD COLUMN sandbox_authorized boolean NOT NULL DEFAULT false;
CREATE FUNCTION public.partner_homologacao_parceiro_autorizar(_company_id uuid,_partner_id uuid,_ativo boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT partner_homologacao_gestor(_company_id) THEN RAISE EXCEPTION 'Acesso negado' USING ERRCODE='42501'; END IF;
 IF _ativo IS NULL OR NOT EXISTS(SELECT 1 FROM companies WHERE id=_company_id AND partner_sandbox_enabled) THEN RAISE EXCEPTION 'Homologação não ativada'; END IF;
 PERFORM set_config('partner.hml_parceiro','on',true);
 UPDATE api_partners SET sandbox_authorized=_ativo WHERE id=_partner_id AND company_id=_company_id AND archived_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'Parceiro não encontrado'; END IF;
 PERFORM set_config('partner.hml_parceiro','off',true);
 INSERT INTO partner_sandbox_auditoria(company_id,usuario_id,acao,depois) VALUES(_company_id,auth.uid(),'parceiro_homologacao',jsonb_build_object('parceiro_id',_partner_id,'ativo',_ativo));
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_homologacao_parceiro_autorizar(uuid,uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.partner_homologacao_parceiro_autorizar(uuid,uuid,boolean) TO authenticated;
CREATE FUNCTION public.partner_homologacao_parceiro_guarda() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_OP='INSERT' THEN NEW.sandbox_authorized:=false; RETURN NEW; END IF;
 IF NEW.sandbox_authorized IS DISTINCT FROM OLD.sandbox_authorized AND coalesce(current_setting('partner.hml_parceiro',true),'')<>'on' THEN RAISE EXCEPTION 'Use a autorização de homologação' USING ERRCODE='42501'; END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_homologacao_parceiro_guarda() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER partner_homologacao_parceiro_guarda BEFORE INSERT OR UPDATE ON public.api_partners FOR EACH ROW EXECUTE FUNCTION public.partner_homologacao_parceiro_guarda();
CREATE OR REPLACE FUNCTION public.partner_homologacao_fila_guarda() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM companies c JOIN api_partners p ON p.company_id=c.id JOIN integration_oauth_clients o ON o.company_id=c.id AND o.partner_id=p.id WHERE c.id=NEW.company_id AND c.partner_sandbox_enabled AND p.id=NEW.partner_id AND p.status='active' AND p.archived_at IS NULL AND p.sandbox_authorized AND c.partner_api_enabled AND o.client_id=NEW.client_id AND o.is_sandbox AND o.is_active AND o.revoked_at IS NULL) THEN RAISE EXCEPTION 'Homologação ou credencial não autorizada' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM companies WHERE id=NEW.company_id FOR UPDATE;
 IF (SELECT count(*) FROM partner_sandbox_orders WHERE company_id=NEW.company_id)>=2000 THEN RAISE EXCEPTION 'Fila de homologação cheia'; END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_homologacao_fila_guarda() FROM PUBLIC,anon,authenticated;