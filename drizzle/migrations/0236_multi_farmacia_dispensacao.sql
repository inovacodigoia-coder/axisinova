CREATE FUNCTION public.farmacia_dispensar_local(_dispensation_id uuid,_itens jsonb,_solicitante text,_retirado_por text,_setor text,_farmacia text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE d pharmacy_dispensations; p prescriptions; it record; q numeric; m farmacia_medicamentos; ep uuid; pat uuid; b record; restante numeric; baixar numeric; f company_sectors; loc text;
BEGIN
 IF NOT public.farmacia_acesso(_farmacia) OR NOT (public.perm_modulo('pharmacy','edit') OR public.perm_modulo('pharmacy','approve')) THEN RAISE EXCEPTION 'Sem acesso para dispensar nesta farmácia' USING ERRCODE='42501'; END IF;
 SELECT * INTO f FROM company_sectors WHERE id=_farmacia AND is_active FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Farmácia inativa'; END IF;
 loc:=CASE WHEN f.farmacia_subtipo='central' THEN 'farmacia' ELSE 'farmacia:'||f.id END;
 IF coalesce(trim(_solicitante),'')='' OR coalesce(trim(_retirado_por),'')='' THEN RAISE EXCEPTION 'Informe quem solicitou e quem retirou'; END IF;
 SELECT * INTO d FROM pharmacy_dispensations WHERE id=_dispensation_id AND company_id=public.get_user_company_id(auth.uid()) FOR UPDATE;
 IF NOT FOUND OR d.status<>'pending' THEN RAISE EXCEPTION 'Solicitação não pendente'; END IF;
 IF d.farmacia_id IS DISTINCT FROM _farmacia THEN RAISE EXCEPTION 'A prescrição pertence a outra farmácia'; END IF;
 SELECT * INTO p FROM prescriptions WHERE id=d.prescription_id;
 SELECT o.hospital_episode_id,o.patient_id INTO ep,pat FROM bed_occupancies o WHERE o.id=p.occupancy_id;
 IF NOT EXISTS(SELECT 1 FROM prescription_items WHERE prescription_id=d.prescription_id) THEN RAISE EXCEPTION 'Prescrição sem itens'; END IF;
 FOR it IN SELECT * FROM prescription_items WHERE prescription_id=d.prescription_id ORDER BY medicamento_id,id LOOP
 q:=nullif((SELECT e->>'quantidade' FROM jsonb_array_elements(coalesce(_itens,'[]')) e WHERE e->>'item_id'=it.id::text LIMIT 1),'')::numeric;
 IF q IS NULL OR q<=0 OR q::text IN ('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'Informe a quantidade entregue de %',it.medication; END IF;
 SELECT * INTO m FROM farmacia_medicamentos WHERE id=it.medicamento_id AND company_id=d.company_id;
 IF NOT FOUND OR NOT m.ativo THEN RAISE EXCEPTION 'Medicamento indisponível'; END IF;
 restante:=q;
 FOR b IN SELECT s.id,s.quantidade,s.item_id FROM almox_saldos s JOIN almox_itens a ON a.id=s.item_id AND a.company_id=s.company_id WHERE s.company_id=d.company_id AND s.farmacia_id=_farmacia AND s.local=loc AND a.medicamento_id=m.id AND a.unidade=m.unidade AND a.ativo ORDER BY s.item_id FOR UPDATE OF s LOOP
 baixar:=least(restante,b.quantidade);
 IF baixar>0 THEN UPDATE almox_saldos SET quantidade=quantidade-baixar WHERE id=b.id;
 INSERT INTO almox_movimentos(company_id,item_id,origem,destino,setor_id,quantidade,ator,farmacia_id,dispensacao_id) VALUES(d.company_id,b.item_id,loc,'dispensacao',f.id,baixar,auth.uid(),f.id,d.id);
 restante:=restante-baixar; END IF;
 EXIT WHEN restante=0;
 END LOOP;
 IF restante>0 THEN RAISE EXCEPTION 'Saldo insuficiente de % na farmácia selecionada',it.medication; END IF;
 UPDATE prescription_items SET quantidade_dispensada=q WHERE id=it.id;
 INSERT INTO bi_consumo_itens(company_id,hospital_episode_id,patient_id,tipo,item_codigo,item_nome,quantidade,dose,administrado_em,valor_unitario,sem_valor_cadastrado,origem_tabela,origem_id,detalhes) VALUES(d.company_id,ep,pat,'medicacao',m.codigo::text,it.medication,q,it.dose,now(),m.custo,m.custo IS NULL,'prescription_items',it.id,jsonb_build_object('valor_total',m.custo*q,'solicitante',trim(_solicitante),'retirado_por',trim(_retirado_por),'setor',coalesce(_setor,d.setor_solicitante),'dispensacao_id',d.id,'farmacia_id',f.id));
 END LOOP;
 UPDATE pharmacy_dispensations SET status='dispensed',dispensed_by=auth.uid(),dispensed_at=now(),solicitante=trim(_solicitante),retirado_por=trim(_retirado_por),setor_solicitante=coalesce(_setor,setor_solicitante) WHERE id=d.id;
END $$;
REVOKE ALL ON FUNCTION public.farmacia_dispensar_local(uuid,jsonb,text,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_dispensar_local(uuid,jsonb,text,text,text,text) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.farmacia_dispensar(_dispensation_id uuid,_itens jsonb,_solicitante text,_retirado_por text,_setor text DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE f text; BEGIN SELECT farmacia_id INTO f FROM pharmacy_dispensations WHERE id=_dispensation_id AND company_id=public.get_user_company_id(auth.uid()); PERFORM public.farmacia_dispensar_local(_dispensation_id,_itens,_solicitante,_retirado_por,_setor,f); END $$;
REVOKE ALL ON FUNCTION public.farmacia_dispensar(uuid,jsonb,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_dispensar(uuid,jsonb,text,text,text) TO authenticated,service_role;
CREATE FUNCTION public.farmacia_status_clinico(_ocupacao uuid) RETURNS TABLE(prescription_id uuid,status text,dispensed_at timestamptz) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT d.prescription_id,d.status,d.dispensed_at FROM pharmacy_dispensations d JOIN prescriptions p ON p.id=d.prescription_id JOIN bed_occupancies o ON o.id=p.occupancy_id AND o.company_id=p.company_id WHERE o.id=_ocupacao AND o.company_id=public.get_user_company_id(auth.uid()) AND auth.uid() IS NOT NULL AND (public.is_company_manager(auth.uid()) OR public.perm_modulo('medical_record','view') OR public.perm_modulo('reception','view') OR public.perm_modulo('inpatient','view'));
$$;
REVOKE ALL ON FUNCTION public.farmacia_status_clinico(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_status_clinico(uuid) TO authenticated,service_role;