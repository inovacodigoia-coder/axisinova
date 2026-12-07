ALTER TABLE public.company_sectors ADD COLUMN farmacia_atende_id text REFERENCES public.company_sectors(id);
CREATE INDEX company_sectors_farmacia_atende ON public.company_sectors(farmacia_atende_id);
CREATE FUNCTION public.setor_farmacia_atende_guarda() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.farmacia_atende_id IS NOT NULL AND (NEW.tipo='farmacia' OR NOT EXISTS(SELECT 1 FROM company_sectors WHERE id=NEW.farmacia_atende_id AND company_id=NEW.company_id AND tipo='farmacia')) THEN RAISE EXCEPTION 'Farmácia que atende inválida'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.setor_farmacia_atende_guarda() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER setor_farmacia_atende_guarda BEFORE INSERT OR UPDATE OF farmacia_atende_id,tipo ON public.company_sectors FOR EACH ROW EXECUTE FUNCTION public.setor_farmacia_atende_guarda();
CREATE FUNCTION public.prescription_create_atendimento(_appointment_ref text,_patient_name text,_doctor_name text,_notes text,_items jsonb,_setor text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.get_user_company_id(auth.uid()); pid uuid; destino text; novo boolean;
BEGIN
 IF cid IS NULL THEN RAISE EXCEPTION 'Sem login'; END IF;
 novo:=NOT EXISTS(SELECT 1 FROM prescriptions WHERE company_id=cid AND origem='atendimento' AND appointment_ref=_appointment_ref);
 pid:=public.prescription_create_atendimento(_appointment_ref,_patient_name,_doctor_name,_notes,_items);
 IF novo AND _setor IS NOT NULL THEN
  SELECT f.id INTO destino FROM company_sectors s JOIN company_sectors f ON f.id=s.farmacia_atende_id AND f.company_id=cid AND f.tipo='farmacia' AND f.farmacia_subtipo='unidade' AND f.is_active
   WHERE s.id=_setor AND s.company_id=cid AND EXISTS(SELECT 1 FROM sector_users u WHERE u.sector_id=s.id AND u.user_id=auth.uid());
  IF destino IS NOT NULL THEN UPDATE pharmacy_dispensations SET farmacia_id=destino WHERE prescription_id=pid AND status='pending'; END IF;
 END IF;
 RETURN pid;
END $$;
REVOKE ALL ON FUNCTION public.prescription_create_atendimento(text,text,text,text,jsonb,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.prescription_create_atendimento(text,text,text,text,jsonb,text) TO authenticated,service_role;