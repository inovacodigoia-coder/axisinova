CREATE OR REPLACE FUNCTION public.farmacia_setor_guarda() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_OP='DELETE' THEN IF OLD.tipo='farmacia' THEN RAISE EXCEPTION 'Farmácia mantém histórico: use inativar. A Central não pode ser excluída'; END IF; RETURN OLD; END IF;
 IF TG_OP='UPDATE' AND OLD.tipo='farmacia' THEN
 IF NEW.company_id IS DISTINCT FROM OLD.company_id OR NEW.id IS DISTINCT FROM OLD.id OR NEW.tipo IS DISTINCT FROM OLD.tipo OR NEW.farmacia_subtipo IS DISTINCT FROM OLD.farmacia_subtipo THEN RAISE EXCEPTION 'Não é possível alterar o tipo ou a empresa da farmácia'; END IF;
 IF NEW.is_active IS DISTINCT FROM true AND EXISTS(SELECT 1 FROM almox_saldos WHERE farmacia_id=OLD.id AND quantidade<>0) THEN RAISE EXCEPTION 'Farmácia com saldo diferente de zero: zere o estoque antes de inativar'; END IF;
 END IF;
 IF NEW.tipo='farmacia' THEN
 IF NEW.farmacia_subtipo IS NULL OR NEW.farmacia_subtipo NOT IN ('central','unidade') OR coalesce(trim(NEW.name),'')='' THEN RAISE EXCEPTION 'Informe nome e subtipo da farmácia'; END IF;
 IF NEW.farmacia_subtipo='central' AND NEW.is_active IS DISTINCT FROM true THEN RAISE EXCEPTION 'A Farmácia Central deve permanecer ativa'; END IF;
 IF NEW.is_active IS NULL THEN RAISE EXCEPTION 'Informe ativo ou inativo'; END IF;
 IF auth.uid() IS NOT NULL AND NOT (TG_OP='INSERT' AND NEW.farmacia_subtipo='central' AND pg_trigger_depth()>1) AND NOT public.perm_modulo('settings',CASE WHEN TG_OP='INSERT' THEN 'create' ELSE 'edit' END) THEN RAISE EXCEPTION 'Sem permissão para administrar Setores' USING ERRCODE='42501'; END IF;
 ELSE IF NEW.tipo<>'geral' OR NEW.farmacia_subtipo IS NOT NULL THEN RAISE EXCEPTION 'Tipo de setor inválido'; END IF; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.farmacia_setor_guarda() FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.farmacia_solicitacao_destino_trg() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF EXISTS(SELECT 1 FROM company_sectors s WHERE s.id=NEW.setor_id AND s.company_id=NEW.company_id AND s.tipo='farmacia') THEN NEW.destino:='farmacia'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.farmacia_solicitacao_destino_trg() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER farmacia_solicitacao_destino BEFORE INSERT ON public.almox_solicitacoes FOR EACH ROW EXECUTE FUNCTION public.farmacia_solicitacao_destino_trg();