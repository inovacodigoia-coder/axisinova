DO $patch$
DECLARE f text;
BEGIN
 SELECT pg_get_functiondef('public.triagem_t04_aliquotar(uuid,text[],integer,text)'::regprocedure) INTO f;
 f:=replace(f,$old$'mae',t.codigo_alfanumerico)$old$,$new$'mae',t.codigo_alfanumerico,'paciente',o.patient_name,'pedido',coalesce(o.order_number,o.protocol))$new$);
 EXECUTE f;
 SELECT pg_get_functiondef('public.triagem_t04_coleta_concluir()'::regprocedure) INTO f;
 f:=replace(f,$old$UPDATE public.triagem_tubo SET recoleta_estado='realizada' WHERE id=t.id;$old$,$new$
 IF auth.uid() IS NOT NULL AND NOT public.triagem_t04_coletor(auth.uid(),NEW.company_id,t.origem_id) THEN
 RAISE EXCEPTION 'Sem permissão de coleta nesta unidade' USING ERRCODE='42501'; END IF;
 UPDATE public.triagem_tubo SET recoleta_estado='realizada',dados_tubo=dados_tubo||jsonb_build_object('coletadoEm',
 (SELECT min((e->>'collectedAt')::timestamptz) FROM jsonb_array_elements(NEW.lab_guides) g,jsonb_array_elements(g->'exams') e
 WHERE coalesce(e->>'examId',e->>'id')=ANY(t.exame_ids))) WHERE id=t.id;
 $new$);
 EXECUTE f;
 SELECT pg_get_functiondef('public.triagem_t04_decidir(uuid,text,uuid,text)'::regprocedure) INTO f;
 f:=replace(f,$old$IF p_resultado NOT IN ('rejeitado','aceito_ressalva')$old$,$new$IF p_resultado IS NULL OR p_resultado NOT IN ('aceito','rejeitado','aceito_ressalva')$new$);
 f:=replace(f,$old$IF t.resultado<>'aceito' THEN$old$,$new$IF t.resultado<>'aceito' AND t.recoleta_estado IS DISTINCT FROM 'realizada' THEN$new$);
 f:=replace(f,$old$SELECT * INTO m FROM public.lab_motivo_coleta$old$,$new$
 IF p_resultado='aceito' THEN
 IF t.recoleta_estado IS DISTINCT FROM 'realizada' THEN RAISE EXCEPTION 'Recoleta ainda não realizada'; END IF;
 UPDATE public.triagem_tubo SET resultado='aceito' WHERE id=t.id;
 RETURN;
 END IF;
 SELECT * INTO m FROM public.lab_motivo_coleta$new$);
 f:=replace(f,$old$desfeito_justificativa=NULL WHERE id=t.id;$old$,$new$desfeito_justificativa=NULL,paciente_avisado_em=NULL,paciente_avisado_por=NULL,paciente_avisado_nome=NULL WHERE id=t.id;$new$);
 EXECUTE f;
 SELECT pg_get_functiondef('public.triagem_t04_aplicar()'::regprocedure) INTO f;
 f:=replace(f,$old$IF TG_OP='UPDATE' AND OLD.resultado=NEW.resultado THEN$old$,$new$IF TG_OP='UPDATE' AND OLD.resultado=NEW.resultado AND OLD.triado_em=NEW.triado_em THEN$new$);
 EXECUTE f;
END $patch$;