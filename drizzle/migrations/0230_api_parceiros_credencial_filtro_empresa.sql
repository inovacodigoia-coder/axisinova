CREATE OR REPLACE FUNCTION public.parceiro_credencial_regenerar(_partner_id uuid,_company_id uuid,_client_id text,_secret_hash text,_name text,_scopes text[],_created_by uuid,_method text DEFAULT 'oauth2')
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_partner record;v_id uuid;v_now timestamptz:=now();v_creds jsonb;v_lista jsonb;
BEGIN
 SELECT id,company_id,credentials,archived_at INTO v_partner FROM public.api_partners WHERE id=_partner_id AND company_id=_company_id FOR UPDATE;
 IF v_partner.id IS NULL THEN RAISE EXCEPTION 'Parceiro não encontrado' USING ERRCODE='P0002';END IF;
 IF v_partner.archived_at IS NOT NULL THEN RAISE EXCEPTION 'Parceiro arquivado' USING ERRCODE='P0003';END IF;
 v_lista:=CASE WHEN jsonb_typeof(v_partner.credentials)='array' THEN v_partner.credentials ELSE '[]'::jsonb END;
 UPDATE public.integration_oauth_clients o SET is_active=false,revoked_at=coalesce(o.revoked_at,v_now)
 WHERE o.company_id=_company_id AND (o.partner_id=_partner_id OR o.client_id IN(SELECT cr->>'clientId' FROM jsonb_array_elements(v_lista) cr)) AND (o.is_active OR o.revoked_at IS NULL);
 INSERT INTO public.integration_oauth_clients(company_id,name,client_id,secret_hash,scopes,created_by,is_active,partner_id,uso)
 VALUES(_company_id,_name,_client_id,_secret_hash,_scopes,_created_by,true,_partner_id,'parceiro') RETURNING id INTO v_id;
 SELECT coalesce(jsonb_agg(CASE WHEN nullif(x.cr->>'revokedAt','') IS NULL THEN x.cr||jsonb_build_object('revokedAt',v_now) ELSE x.cr END ORDER BY x.ord),'[]'::jsonb)
 INTO v_creds FROM jsonb_array_elements(v_lista) WITH ORDINALITY AS x(cr,ord);
 UPDATE public.api_partners SET auth_method=coalesce(nullif(_method,''),'oauth2'),credentials=jsonb_build_array(jsonb_build_object('method',coalesce(nullif(_method,''),'oauth2'),'masked',left(_client_id,8)||'••••••'||right(_client_id,4),'clientId',_client_id,'createdAt',v_now,'revokedAt',NULL))||v_creds WHERE id=_partner_id AND company_id=_company_id;
 RETURN v_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.parceiro_credencial_regenerar(uuid,uuid,text,text,text,text[],uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.parceiro_credencial_regenerar(uuid,uuid,text,text,text,text[],uuid,text) TO service_role;