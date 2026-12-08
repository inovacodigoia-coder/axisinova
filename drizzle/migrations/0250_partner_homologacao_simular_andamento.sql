ALTER TABLE public.partner_sandbox_orders ADD COLUMN updated_at timestamptz;
UPDATE public.partner_sandbox_orders SET updated_at=created_at WHERE updated_at IS NULL;
ALTER TABLE public.partner_sandbox_orders ALTER COLUMN updated_at SET DEFAULT now();
ALTER TABLE public.partner_sandbox_orders ALTER COLUMN updated_at SET NOT NULL;
CREATE FUNCTION public.partner_homologacao_simular_andamento(_company_id uuid, _pedido_id uuid, _status text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v public.partner_sandbox_orders%ROWTYPE; v_exames jsonb; v_publico text; v_agora timestamptz; v_estados text[] := ARRAY['received','collection_done','in_analysis','ready','released','completed'];
BEGIN
 IF auth.uid() IS NULL OR NOT private.is_super_admin() THEN RAISE EXCEPTION 'Somente Super Admin pode simular andamento' USING ERRCODE='42501'; END IF;
 IF _status IS NULL OR _status NOT IN ('collection_done','in_analysis','ready','released','completed','cancelled','error') THEN RAISE EXCEPTION 'Estado de homologação inválido'; END IF;
 PERFORM 1 FROM public.companies WHERE id=_company_id AND partner_sandbox_enabled AND partner_api_enabled FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Homologação não ativada'; END IF;
 SELECT * INTO v FROM public.partner_sandbox_orders WHERE id=_pedido_id AND company_id=_company_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Pedido fictício não encontrado' USING ERRCODE='P0002'; END IF;
 PERFORM 1 FROM public.api_partners WHERE id=v.partner_id AND company_id=_company_id AND status='active' AND archived_at IS NULL AND sandbox_authorized FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Parceiro não autorizado na homologação' USING ERRCODE='42501'; END IF;
 IF v.status=_status THEN RETURN jsonb_build_object('pedido_id',v.id,'status',v.status,'atualizado_em',v.updated_at); END IF;
 IF v.status IN ('completed','cancelled','error') OR (v.status IN ('ready','released') AND _status IN ('cancelled','error')) OR (array_position(v_estados,_status) IS NOT NULL AND array_position(v_estados,_status)<=coalesce(array_position(v_estados,v.status),999)) THEN RAISE EXCEPTION 'Não é permitido regredir ou alterar pedido encerrado'; END IF;
 v_publico:=CASE _status WHEN 'collection_done' THEN 'COLETA_REALIZADA' WHEN 'in_analysis' THEN 'EM_ANALISE' WHEN 'ready' THEN 'PRONTO' WHEN 'released' THEN 'LIBERADO' WHEN 'completed' THEN 'CONCLUIDO' WHEN 'cancelled' THEN 'CANCELADO' ELSE 'ERRO' END;
 SELECT coalesce(jsonb_agg(jsonb_build_object('codigo',e->>'codigo','nome',e->>'nome','status',v_publico)),'[]'::jsonb) INTO v_exames FROM jsonb_array_elements(coalesce(v.payload#>'{_resolved,exams}','[]'::jsonb)) e;
 v_agora:=greatest(clock_timestamp(),v.updated_at+interval '1 microsecond');
 UPDATE public.partner_sandbox_orders SET status=_status,updated_at=v_agora,payload=jsonb_set(payload,'{_resolved}',coalesce(payload->'_resolved','{}'::jsonb)||jsonb_build_object('exams',v_exames)) WHERE id=v.id AND company_id=_company_id;
 INSERT INTO public.partner_sandbox_auditoria(company_id,usuario_id,acao,antes,depois) VALUES(_company_id,auth.uid(),'simular_andamento',jsonb_build_object('pedido_id',v.id,'status',v.status),jsonb_build_object('pedido_id',v.id,'status',_status));
 RETURN jsonb_build_object('pedido_id',v.id,'status',_status,'atualizado_em',v_agora);
END $$;
REVOKE EXECUTE ON FUNCTION public.partner_homologacao_simular_andamento(uuid,uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.partner_homologacao_simular_andamento(uuid,uuid,text) TO authenticated;
COMMENT ON FUNCTION public.partner_homologacao_simular_andamento(uuid,uuid,text) IS 'Super Admin only; isolated synthetic order lifecycle with audit; never updates clinical records.';