ALTER TABLE public.company_sectors ADD COLUMN tipo text NOT NULL DEFAULT 'geral', ADD COLUMN farmacia_subtipo text, ADD COLUMN endereco text;
CREATE UNIQUE INDEX farmacia_central_unica ON public.company_sectors(company_id) WHERE tipo='farmacia' AND farmacia_subtipo='central';
CREATE UNIQUE INDEX farmacia_nome_unico ON public.company_sectors(company_id,lower(trim(name))) WHERE tipo='farmacia';
CREATE TABLE public.farmacia_usuarios(company_id uuid NOT NULL,farmacia_id text NOT NULL REFERENCES public.company_sectors(id),user_id uuid NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(user_id,farmacia_id));
GRANT SELECT ON public.farmacia_usuarios TO authenticated;
GRANT ALL ON public.farmacia_usuarios TO service_role;
ALTER TABLE public.farmacia_usuarios ENABLE ROW LEVEL SECURITY;
CREATE INDEX farmacia_usuarios_empresa ON public.farmacia_usuarios(company_id,farmacia_id);
CREATE INDEX farmacia_usuarios_farmacia ON public.farmacia_usuarios(farmacia_id);
CREATE FUNCTION public.farmacia_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT auth.uid() IS NOT NULL AND (public.is_company_manager(auth.uid()) OR EXISTS(SELECT 1 FROM sector_users u JOIN company_sectors s ON s.id=u.sector_id AND s.company_id=u.company_id AND s.is_active JOIN access_profiles a ON a.id=ANY(s.allowed_profile_ids) AND a.company_id=s.company_id AND a.is_active WHERE u.user_id=auth.uid() AND u.company_id=public.get_user_company_id(auth.uid()) AND coalesce(a.permissions->'settings','[]') @> '["view","create","edit","delete"]'::jsonb AND coalesce(a.permissions->'pharmacy','[]') @> '["view","create","edit","approve"]'::jsonb));
$$;
REVOKE ALL ON FUNCTION public.farmacia_admin() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_admin() TO authenticated,service_role;
CREATE FUNCTION public.farmacia_acesso(_farmacia text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT auth.uid() IS NOT NULL AND EXISTS(SELECT 1 FROM company_sectors s WHERE s.id=_farmacia AND s.tipo='farmacia' AND s.company_id=public.get_user_company_id(auth.uid()) AND EXISTS(SELECT 1 FROM profiles p WHERE p.id=auth.uid() AND coalesce(p.is_active,true)) AND (public.farmacia_admin() OR EXISTS(SELECT 1 FROM farmacia_usuarios u JOIN company_sectors f ON f.id=u.farmacia_id WHERE u.user_id=auth.uid() AND u.company_id=s.company_id AND f.company_id=s.company_id AND f.is_active AND (u.farmacia_id=s.id OR f.farmacia_subtipo='central'))));
$$;
REVOKE ALL ON FUNCTION public.farmacia_acesso(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_acesso(text) TO authenticated,service_role;
CREATE POLICY farmacia_usuarios_ler ON public.farmacia_usuarios FOR SELECT TO authenticated USING(company_id=(select public.get_user_company_id((select auth.uid()))) AND (user_id=(select auth.uid()) OR (select public.perm_modulo('users','edit'))));
INSERT INTO public.company_sectors(id,company_id,name,tipo,farmacia_subtipo,is_active) SELECT 'farmacia_central_'||replace(c.id::text,'-',''),c.id,CASE WHEN EXISTS(SELECT 1 FROM company_sectors s WHERE s.company_id=c.id AND lower(trim(s.name))='farmácia central') THEN 'Farmácia Central (principal)' ELSE 'Farmácia Central' END,'farmacia','central',true FROM companies c;
ALTER TABLE public.almox_saldos ADD COLUMN farmacia_id text REFERENCES public.company_sectors(id);
ALTER TABLE public.almox_movimentos ADD COLUMN farmacia_id text REFERENCES public.company_sectors(id),ADD COLUMN dispensacao_id uuid REFERENCES public.pharmacy_dispensations(id);
ALTER TABLE public.pharmacy_dispensations ADD COLUMN farmacia_id text REFERENCES public.company_sectors(id);
UPDATE public.almox_saldos b SET farmacia_id=s.id FROM public.company_sectors s WHERE s.company_id=b.company_id AND s.farmacia_subtipo='central' AND b.local='farmacia';
-- Only the new provenance column changes; original immutable fields are preserved.
DROP TRIGGER almox_movimento_imutavel ON public.almox_movimentos;
UPDATE public.almox_movimentos b SET farmacia_id=s.id FROM public.company_sectors s WHERE s.company_id=b.company_id AND s.farmacia_subtipo='central' AND (b.origem='farmacia' OR b.destino='farmacia');
CREATE TRIGGER almox_movimento_imutavel BEFORE DELETE OR UPDATE ON public.almox_movimentos FOR EACH ROW EXECUTE FUNCTION public.almox_movimento_imutavel();
UPDATE public.pharmacy_dispensations b SET farmacia_id=s.id FROM public.company_sectors s WHERE s.company_id=b.company_id AND s.farmacia_subtipo='central';
CREATE INDEX farmacia_saldos_local ON public.almox_saldos(farmacia_id,item_id);
CREATE INDEX farmacia_movimentos_local ON public.almox_movimentos(farmacia_id,created_at DESC);
CREATE INDEX farmacia_movimentos_dispensacao ON public.almox_movimentos(dispensacao_id);
CREATE INDEX farmacia_disp_local ON public.pharmacy_dispensations(farmacia_id,created_at DESC);
CREATE FUNCTION public.farmacia_central_criar_trg() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN INSERT INTO company_sectors(id,company_id,name,tipo,farmacia_subtipo,is_active) VALUES('farmacia_central_'||replace(NEW.id::text,'-',''),NEW.id,'Farmácia Central','farmacia','central',true); RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.farmacia_central_criar_trg() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER farmacia_central_criar AFTER INSERT ON public.companies FOR EACH ROW EXECUTE FUNCTION public.farmacia_central_criar_trg();
CREATE FUNCTION public.farmacia_setor_guarda() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_OP='DELETE' THEN IF OLD.tipo='farmacia' THEN RAISE EXCEPTION 'Farmácia mantém histórico: use inativar. A Central não pode ser excluída'; END IF; RETURN OLD; END IF;
 IF TG_OP='UPDATE' AND OLD.tipo='farmacia' THEN
 IF NEW.company_id IS DISTINCT FROM OLD.company_id OR NEW.id IS DISTINCT FROM OLD.id OR NEW.tipo IS DISTINCT FROM OLD.tipo OR NEW.farmacia_subtipo IS DISTINCT FROM OLD.farmacia_subtipo THEN RAISE EXCEPTION 'Não é possível alterar o tipo ou a empresa da farmácia'; END IF;
 IF OLD.farmacia_subtipo='central' AND NOT NEW.is_active THEN RAISE EXCEPTION 'A Farmácia Central deve permanecer ativa'; END IF;
 IF NOT NEW.is_active AND EXISTS(SELECT 1 FROM almox_saldos WHERE farmacia_id=OLD.id AND quantidade<>0) THEN RAISE EXCEPTION 'Farmácia com saldo diferente de zero: zere o estoque antes de inativar'; END IF;
 END IF;
 IF NEW.tipo='farmacia' THEN
 IF NEW.farmacia_subtipo IS NULL OR NEW.farmacia_subtipo NOT IN ('central','unidade') OR coalesce(trim(NEW.name),'')='' THEN RAISE EXCEPTION 'Informe nome e subtipo da farmácia'; END IF;
 IF NEW.farmacia_subtipo='central' AND NOT NEW.is_active THEN RAISE EXCEPTION 'A Farmácia Central deve permanecer ativa'; END IF;
 IF auth.uid() IS NOT NULL AND NOT (TG_OP='INSERT' AND NEW.farmacia_subtipo='central' AND pg_trigger_depth()>1) AND NOT public.perm_modulo('settings',CASE WHEN TG_OP='INSERT' THEN 'create' ELSE 'edit' END) THEN RAISE EXCEPTION 'Sem permissão para administrar Setores' USING ERRCODE='42501'; END IF;
 ELSE IF NEW.tipo<>'geral' OR NEW.farmacia_subtipo IS NOT NULL THEN RAISE EXCEPTION 'Tipo de setor inválido'; END IF; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.farmacia_setor_guarda() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER farmacia_setor_guarda BEFORE INSERT OR UPDATE OR DELETE ON public.company_sectors FOR EACH ROW EXECUTE FUNCTION public.farmacia_setor_guarda();
CREATE FUNCTION public.farmacia_setor_salvar(_id text,_dados jsonb) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.get_user_company_id(auth.uid()); s company_sectors; rid text;
BEGIN
 IF cid IS NULL THEN RAISE EXCEPTION 'Sem login' USING ERRCODE='42501'; END IF;
 SELECT * INTO s FROM company_sectors WHERE id=_id FOR UPDATE;
 IF FOUND AND (s.company_id<>cid OR s.tipo<>'farmacia') THEN RAISE EXCEPTION 'Farmácia não encontrada' USING ERRCODE='42501'; END IF;
 IF NOT public.perm_modulo('settings',CASE WHEN s.id IS NULL THEN 'create' ELSE 'edit' END) THEN RAISE EXCEPTION 'Sem permissão para administrar Setores' USING ERRCODE='42501'; END IF;
 IF s.id IS NULL THEN
 IF _dados->>'farmacia_subtipo' IS DISTINCT FROM 'unidade' THEN RAISE EXCEPTION 'A Central já existe; crie uma farmácia de Unidade'; END IF;
 rid:=coalesce(_id,'farmacia_'||gen_random_uuid()::text);
 INSERT INTO company_sectors(id,company_id,name,description,tipo,farmacia_subtipo,endereco,is_active,allowed_profile_ids,allowed_queue_types,allowed_deadline_profile_ids,module_overrides) VALUES(rid,cid,trim(_dados->>'name'),_dados->>'description','farmacia','unidade',_dados->>'endereco',coalesce((_dados->>'is_active')::boolean,true),ARRAY(SELECT jsonb_array_elements_text(coalesce(_dados->'allowed_profile_ids','[]'))),ARRAY(SELECT jsonb_array_elements_text(coalesce(_dados->'allowed_queue_types','["internal","external"]'))),ARRAY(SELECT jsonb_array_elements_text(coalesce(_dados->'allowed_deadline_profile_ids','[]'))),coalesce(_dados->'module_overrides','{}'));
 ELSE rid:=s.id; UPDATE company_sectors SET name=trim(_dados->>'name'),description=_dados->>'description',endereco=_dados->>'endereco',is_active=coalesce((_dados->>'is_active')::boolean,true),allowed_profile_ids=ARRAY(SELECT jsonb_array_elements_text(coalesce(_dados->'allowed_profile_ids','[]'))),allowed_queue_types=ARRAY(SELECT jsonb_array_elements_text(coalesce(_dados->'allowed_queue_types','["internal","external"]'))),allowed_deadline_profile_ids=ARRAY(SELECT jsonb_array_elements_text(coalesce(_dados->'allowed_deadline_profile_ids','[]'))),module_overrides=coalesce(_dados->'module_overrides','{}') WHERE id=rid; END IF;
 RETURN rid;
END $$;
REVOKE ALL ON FUNCTION public.farmacia_setor_salvar(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_setor_salvar(text,jsonb) TO authenticated,service_role;
CREATE FUNCTION public.farmacia_vinculos_salvar(_user uuid,_farmacias text[]) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.get_user_company_id(auth.uid());
BEGIN
 IF cid IS NULL OR NOT public.perm_modulo('users','edit') THEN RAISE EXCEPTION 'Sem permissão para vincular usuários' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM profiles WHERE id=_user AND company_id=cid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Usuário não encontrado' USING ERRCODE='42501'; END IF;
 IF EXISTS(SELECT 1 FROM unnest(coalesce(_farmacias,'{}')) f WHERE NOT EXISTS(SELECT 1 FROM company_sectors s WHERE s.id=f AND s.company_id=cid AND s.tipo='farmacia' AND s.is_active)) THEN RAISE EXCEPTION 'Selecione apenas farmácias ativas da empresa'; END IF;
 DELETE FROM farmacia_usuarios WHERE user_id=_user AND company_id=cid;
 INSERT INTO farmacia_usuarios(company_id,user_id,farmacia_id) SELECT cid,_user,f FROM (SELECT DISTINCT unnest(coalesce(_farmacias,'{}')) f) x;
END $$;
REVOKE ALL ON FUNCTION public.farmacia_vinculos_salvar(uuid,text[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_vinculos_salvar(uuid,text[]) TO authenticated,service_role;
CREATE FUNCTION public.farmacia_contexto() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT jsonb_build_object('administrativo',public.farmacia_admin(),'dispensar',public.perm_modulo('pharmacy','edit') OR public.perm_modulo('pharmacy','approve'),'farmacias',coalesce((SELECT jsonb_agg(jsonb_build_object('id',s.id,'nome',s.name,'subtipo',s.farmacia_subtipo) ORDER BY s.farmacia_subtipo,s.name) FROM company_sectors s WHERE s.is_active AND s.tipo='farmacia' AND public.farmacia_acesso(s.id)),'[]'::jsonb)); $$;
REVOKE ALL ON FUNCTION public.farmacia_contexto() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_contexto() TO authenticated,service_role;
CREATE FUNCTION public.farmacia_local_guarda() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE f company_sectors; loc text; esperado text;
BEGIN
 IF TG_TABLE_NAME='pharmacy_dispensations' THEN
 IF NEW.farmacia_id IS NULL THEN SELECT id INTO NEW.farmacia_id FROM company_sectors WHERE company_id=NEW.company_id AND farmacia_subtipo='central'; END IF;
 ELSE
 IF TG_TABLE_NAME='almox_saldos' THEN loc:=NEW.local; ELSE loc:=CASE WHEN NEW.destino='farmacia' OR NEW.destino LIKE 'farmacia:%' THEN NEW.destino ELSE NEW.origem END; END IF;
 IF loc='farmacia' THEN SELECT id INTO NEW.farmacia_id FROM company_sectors WHERE company_id=NEW.company_id AND farmacia_subtipo='central'; ELSIF loc LIKE 'farmacia:%' THEN NEW.farmacia_id:=substr(loc,10); END IF;
 END IF;
 IF NEW.farmacia_id IS NOT NULL THEN
 SELECT * INTO f FROM company_sectors WHERE id=NEW.farmacia_id AND company_id=NEW.company_id AND tipo='farmacia' FOR UPDATE;
 IF NOT FOUND OR NOT f.is_active THEN RAISE EXCEPTION 'Farmácia inválida ou inativa'; END IF;
 esperado:=CASE WHEN f.farmacia_subtipo='central' THEN 'farmacia' ELSE 'farmacia:'||f.id END;
 IF TG_TABLE_NAME='almox_saldos' THEN IF NEW.local IS DISTINCT FROM esperado THEN RAISE EXCEPTION 'Local incompatível com a farmácia'; END IF; END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.farmacia_local_guarda() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER farmacia_saldo_local BEFORE INSERT OR UPDATE ON public.almox_saldos FOR EACH ROW EXECUTE FUNCTION public.farmacia_local_guarda();
CREATE TRIGGER farmacia_movimento_local BEFORE INSERT ON public.almox_movimentos FOR EACH ROW EXECUTE FUNCTION public.farmacia_local_guarda();
CREATE TRIGGER farmacia_disp_local BEFORE INSERT OR UPDATE ON public.pharmacy_dispensations FOR EACH ROW EXECUTE FUNCTION public.farmacia_local_guarda();
ALTER POLICY almox_saldos_ler ON public.almox_saldos USING(company_id=(select public.get_user_company_id((select auth.uid()))) AND CASE WHEN farmacia_id IS NOT NULL THEN public.farmacia_acesso(farmacia_id) ELSE (local='almoxarifado' OR public.almox_setor_acesso(setor_id) OR (select public.almox_permissao('view'))) END);
ALTER POLICY almox_movimentos_ler ON public.almox_movimentos USING(company_id=(select public.get_user_company_id((select auth.uid()))) AND CASE WHEN farmacia_id IS NOT NULL THEN public.farmacia_acesso(farmacia_id) ELSE (public.almox_setor_acesso(setor_id) OR (select public.almox_permissao('view'))) END);
ALTER POLICY pharmacy_dispensations_sel ON public.pharmacy_dispensations USING(company_id=(select public.get_user_company_id((select auth.uid()))) AND public.farmacia_acesso(farmacia_id));