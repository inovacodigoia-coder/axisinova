CREATE OR REPLACE FUNCTION public.farmacia_local_guarda()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE f company_sectors; loc text; esperado text;
BEGIN
 IF TG_TABLE_NAME='pharmacy_dispensations' THEN
 IF NEW.farmacia_id IS NULL THEN SELECT id INTO NEW.farmacia_id FROM company_sectors WHERE company_id=NEW.company_id AND farmacia_subtipo='central'; END IF;
 ELSIF TG_TABLE_NAME='almox_movimentos' AND (to_jsonb(NEW)->>'farmacia_tipo') IN ('transferencia_enviada','transferencia_recebida') AND NEW.farmacia_id IS NOT NULL THEN
 NULL; -- transfer rows name their own side explicitly; validated below against origem/destino
 ELSE
 IF TG_TABLE_NAME='almox_saldos' THEN loc:=NEW.local; ELSE loc:=CASE WHEN NEW.destino='farmacia' OR NEW.destino LIKE 'farmacia:%' THEN NEW.destino ELSE NEW.origem END; END IF;
 IF loc='farmacia' THEN SELECT id INTO NEW.farmacia_id FROM company_sectors WHERE company_id=NEW.company_id AND farmacia_subtipo='central'; ELSIF loc LIKE 'farmacia:%' THEN NEW.farmacia_id:=substr(loc,10); END IF;
 END IF;
 IF NEW.farmacia_id IS NOT NULL THEN
 SELECT * INTO f FROM company_sectors WHERE id=NEW.farmacia_id AND company_id=NEW.company_id AND tipo='farmacia' FOR UPDATE;
 IF NOT FOUND OR NOT f.is_active THEN RAISE EXCEPTION 'Farmácia inválida ou inativa'; END IF;
 esperado:=CASE WHEN f.farmacia_subtipo='central' THEN 'farmacia' ELSE 'farmacia:'||f.id END;
 IF TG_TABLE_NAME='almox_saldos' THEN IF NEW.local IS DISTINCT FROM esperado THEN RAISE EXCEPTION 'Local incompatível com a farmácia'; END IF;
 ELSIF (to_jsonb(NEW)->>'farmacia_tipo')='transferencia_enviada' AND (to_jsonb(NEW)->>'origem') IS DISTINCT FROM esperado THEN RAISE EXCEPTION 'Local incompatível com a farmácia';
 ELSIF (to_jsonb(NEW)->>'farmacia_tipo')='transferencia_recebida' AND (to_jsonb(NEW)->>'destino') IS DISTINCT FROM esperado THEN RAISE EXCEPTION 'Local incompatível com a farmácia'; END IF;
 END IF;
 RETURN NEW;
END $function$;