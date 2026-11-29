ALTER TABLE public.triagem_modulo ADD COLUMN IF NOT EXISTS t04_ativo boolean NOT NULL DEFAULT false;
UPDATE public.triagem_modulo SET t04_ativo=true WHERE company_id='7858af33-878e-40c4-9305-e912cc6655c3';
ALTER TABLE public.triagem_tubo ADD COLUMN IF NOT EXISTS aliquota_mae_id uuid REFERENCES public.triagem_tubo(id) ON DELETE RESTRICT, ADD COLUMN IF NOT EXISTS dados_tubo jsonb NOT NULL DEFAULT '{}'::jsonb, ADD COLUMN IF NOT EXISTS origem_id uuid, ADD COLUMN IF NOT EXISTS coletor jsonb, ADD COLUMN IF NOT EXISTS categoria_nc text, ADD COLUMN IF NOT EXISTS recoleta_estado text CHECK(recoleta_estado IN ('pendente','realizada','desfeita')), ADD COLUMN IF NOT EXISTS paciente_avisado_em timestamptz, ADD COLUMN IF NOT EXISTS paciente_avisado_por uuid, ADD COLUMN IF NOT EXISTS paciente_avisado_nome text, ADD COLUMN IF NOT EXISTS desfeito_em timestamptz, ADD COLUMN IF NOT EXISTS desfeito_por uuid, ADD COLUMN IF NOT EXISTS desfeito_justificativa text;
CREATE INDEX IF NOT EXISTS triagem_tubo_mae_idx ON public.triagem_tubo(aliquota_mae_id);
ALTER TABLE public.lab_exam_results ADD COLUMN IF NOT EXISTS triagem_ressalva jsonb;
CREATE OR REPLACE FUNCTION public.triagem_t04_ativo() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT auth.uid() IS NOT NULL AND coalesce((SELECT ativo AND t04_ativo FROM public.triagem_modulo WHERE company_id=public.get_user_company_id(auth.uid())),false) $$;
REVOKE EXECUTE ON FUNCTION public.triagem_t04_ativo() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.triagem_t04_ativo() TO authenticated;
CREATE OR REPLACE FUNCTION public.triagem_t04_coletor(p_user uuid,p_company uuid,p_origem uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
SELECT EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=p_user AND p.company_id=p_company AND coalesce(p.is_active,true) AND (public.is_company_manager(p_user) OR (EXISTS(SELECT 1 FROM public.sector_users su JOIN public.company_sectors cs ON cs.id=su.sector_id AND coalesce(cs.is_active,true) JOIN public.access_profiles ap ON ap.id=ANY(cs.allowed_profile_ids::text[]) AND ap.company_id=p_company AND coalesce(ap.is_active,true) WHERE su.user_id=p_user AND coalesce(ap.permissions->'coleta','[]'::jsonb) ? 'coleta.registrar') AND EXISTS(SELECT 1 FROM public.user_origin_preferences u WHERE u.user_id=p_user AND u.company_id=p_company AND u.origin_id=p_origem)))) $$;
REVOKE EXECUTE ON FUNCTION public.triagem_t04_coletor(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated;
-- Preserve ordinary Apoio permission checks; only private transaction-local T04 actions reuse these functions.
DO $patch$ DECLARE f text; BEGIN
SELECT pg_get_functiondef('public.apoio_recoleta(uuid,text,date,boolean)'::regprocedure) INTO f;
f:=replace(f,$old$apoio_tem_permissao('apoio.remessa.operar'))$old$,$new$apoio_tem_permissao('apoio.remessa.operar') OR (coalesce(current_setting('triagem.t04_apoio',true),'')='on' AND public.triagem_t04_ativo() AND public.triagem_tem_permissao('triagem.rejeitar')))$new$);
f:=replace(f,$old$'nova_coleta', 'manual',$old$,$new$'nova_coleta', CASE WHEN coalesce(current_setting('triagem.t04_apoio',true),'')='on' THEN 'sistema' ELSE 'manual' END,$new$); EXECUTE f;
SELECT pg_get_functiondef('public.apoio_mudar_status(uuid,public.apoio_status,text,text,jsonb)'::regprocedure) INTO f;
f:=replace(f,'IF auth.uid() IS NOT NULL THEN',$new$IF auth.uid() IS NOT NULL AND NOT (coalesce(current_setting('triagem.t04_apoio',true),'')='on' AND public.triagem_t04_ativo() AND (public.triagem_tem_permissao('triagem.rejeitar') OR public.coleta_tem_permissao('coleta.registrar'))) THEN$new$); EXECUTE f;
END $patch$;
CREATE OR REPLACE FUNCTION public.triagem_t04_aplicar() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o record; m record; e jsonb; g jsonb; nx jsonb; gs jsonb:='[]'; es jsonb; snap jsonb:='[]'; pe record; novo uuid; gera boolean; texto text; refs text[]; primeiro jsonb; suporte jsonb:='[]';
BEGIN
IF NOT public.triagem_t04_ativo() OR current_setting('triagem.t04_desfazer',true)='on' THEN RETURN NEW; END IF;
IF TG_OP='UPDATE' AND OLD.resultado=NEW.resultado THEN RETURN NEW; END IF;
IF NEW.resultado='aceito' THEN RETURN NEW; END IF;
SELECT * INTO o FROM public.attendance_orders WHERE id=NEW.order_id AND company_id=NEW.company_id FOR UPDATE;
IF o.id IS NULL OR o.status IN ('deleted','cancelled') THEN RAISE EXCEPTION 'Pedido indisponível'; END IF;
SELECT * INTO m FROM public.lab_motivo_coleta WHERE id=NEW.motivo_id AND company_id=NEW.company_id AND ativo AND aparece_triagem;
IF m.id IS NULL THEN RAISE EXCEPTION 'Motivo da triagem inválido'; END IF;
IF coalesce(array_length(NEW.exame_ids,1),0)=0 THEN RAISE EXCEPTION 'Selecione os exames do tubo'; END IF;
IF EXISTS(SELECT 1 FROM unnest(NEW.exame_ids) i WHERE NOT EXISTS(SELECT 1 FROM jsonb_array_elements(o.lab_guides) a,jsonb_array_elements(a->'exams') x WHERE coalesce(x->>'examId',x->>'id')=i)) THEN RAISE EXCEPTION 'Exame não pertence ao pedido'; END IF;
refs:=ARRAY(SELECT o.id::text||':'||i FROM unnest(NEW.exame_ids) i);
PERFORM 1 FROM public.lab_exam_results WHERE company_id=NEW.company_id AND order_id=o.id AND exam_ref=ANY(refs) FOR UPDATE;
IF EXISTS(SELECT 1 FROM public.lab_exam_results WHERE company_id=NEW.company_id AND order_id=o.id AND exam_ref=ANY(refs) AND (status IN ('released','completed','concluded') OR released_at IS NOT NULL)) THEN RAISE EXCEPTION 'Laudo liberado não pode ser alterado'; END IF;
IF NEW.resultado='aceito_ressalva' THEN
IF length(trim(coalesce(NEW.justificativa,'')))<5 THEN RAISE EXCEPTION 'Informe a justificativa da ressalva'; END IF;
texto:=nullif(trim(m.texto_ressalva),''); IF texto IS NULL THEN RAISE EXCEPTION 'Cadastre o texto no laudo deste motivo'; END IF;
END IF;
gera:=NEW.resultado='rejeitado' AND coalesce(m.gera_recoleta,false);
FOR g IN SELECT value FROM jsonb_array_elements(o.lab_guides) LOOP
es:='[]'; FOR e IN SELECT value FROM jsonb_array_elements(coalesce(g->'exams','[]')) LOOP
nx:=e;
IF coalesce(e->>'examId',e->>'id')=ANY(NEW.exame_ids) THEN
IF primeiro IS NULL THEN primeiro:=e; END IF; snap:=snap||jsonb_build_array(e);
IF NEW.resultado='rejeitado' THEN
nx:=e||jsonb_build_object('collected',false,'isColeta',false,'collectedAt',NULL,'status','pending','triagemRejeitada',NEW.id,'recollection',jsonb_build_object('triagemId',NEW.id,'reason',m.descricao,'details',NEW.justificativa,'requestedAt',now(),'requestedBy',NEW.triado_por_nome,'geraRecoleta',gera));
FOR pe IN SELECT id,status FROM public.apoio_pedido_exame WHERE company_id=NEW.company_id AND pedido_id=o.id AND exame_id::text=coalesce(e->>'examId',e->>'id') AND status IN ('aguardando_remessa','em_remessa') FOR UPDATE LOOP
IF pe.status='em_remessa' THEN RAISE EXCEPTION 'Retire o exame da remessa antes de rejeitar'; END IF;
PERFORM set_config('triagem.t04_apoio','on',true); novo:=NULL;
IF gera THEN novo:=public.apoio_recoleta(pe.id,m.descricao,current_date,true); ELSE PERFORM public.apoio_mudar_status(pe.id,'nova_coleta','sistema','Amostra rejeitada: '||m.descricao); END IF;
suporte:=suporte||jsonb_build_array(jsonb_build_object('original',pe.id,'novo',novo));
IF novo IS NOT NULL THEN PERFORM public.apoio_mudar_status(novo,'nova_coleta','sistema','Aguardando nova amostra da triagem'); END IF;
PERFORM set_config('triagem.t04_apoio','off',true);
END LOOP;
ELSE
PERFORM set_config('triagem.t04_ressalva','on',true);
INSERT INTO public.lab_exam_results(company_id,order_id,exam_ref,exam_catalog_id,exam_code,exam_name,patient_id,patient_name,status,notes,triagem_ressalva)
VALUES(NEW.company_id,o.id,o.id::text||':'||coalesce(e->>'examId',e->>'id'),nullif(coalesce(e->>'examId',e->>'id'),'')::uuid,e->>'code',e->>'name',o.patient_id,o.patient_name,'pending',texto,jsonb_build_object('tuboId',NEW.id,'texto',texto,'justificativa',NEW.justificativa,'por',NEW.triado_por,'nome',NEW.triado_por_nome,'em',NEW.triado_em,'adicionado',true))
ON CONFLICT(company_id,exam_ref) DO UPDATE SET triagem_ressalva=EXCLUDED.triagem_ressalva||jsonb_build_object('adicionado',position(texto IN coalesce(lab_exam_results.notes,''))=0),notes=CASE WHEN position(texto IN coalesce(lab_exam_results.notes,''))>0 THEN lab_exam_results.notes ELSE concat_ws(E'\n',nullif(lab_exam_results.notes,''),texto) END;
PERFORM set_config('triagem.t04_ressalva','off',true);
END IF;
END IF;
es:=es||jsonb_build_array(nx);
END LOOP; gs:=gs||jsonb_build_array(g||jsonb_build_object('exams',es));
END LOOP;
UPDATE public.triagem_tubo SET origem_id=o.origin_id,coletor=primeiro->'collectedBy',categoria_nc=m.categoria,dados_tubo=dados_tubo||jsonb_build_object('snapshot',snap,'apoio',suporte,'material',coalesce(primeiro->>'material',primeiro->>'selectedMaterial'),'coletadoEm',primeiro->>'collectedAt','pedidoStatus',o.status,'paciente',o.patient_name,'pedido',coalesce(o.order_number,o.protocol)),recoleta_estado=CASE WHEN gera THEN 'pendente' END WHERE id=NEW.id;
IF NEW.resultado='rejeitado' THEN
UPDATE public.attendance_orders SET lab_guides=gs,status=CASE WHEN gera THEN 'waiting_collection' ELSE status END WHERE id=o.id;
IF gera THEN
INSERT INTO public.user_notifications(user_id,company_id,title,message,category,priority,action_route)
SELECT p.id,NEW.company_id,'Recoleta necessária',o.patient_name||' · '||NEW.codigo_alfanumerico||' · '||m.descricao,'lab','high','/app/lab/coleta' FROM public.profiles p WHERE p.company_id=NEW.company_id AND public.triagem_t04_coletor(p.id,NEW.company_id,o.origin_id);
END IF; END IF; RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.triagem_t04_aplicar() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER triagem_t04_aplicar AFTER INSERT OR UPDATE OF resultado ON public.triagem_tubo FOR EACH ROW EXECUTE FUNCTION public.triagem_t04_aplicar();
CREATE OR REPLACE FUNCTION public.triagem_t04_resultado_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
IF NEW.triagem_ressalva IS NOT NULL AND (TG_OP='INSERT' OR NEW.triagem_ressalva IS DISTINCT FROM OLD.triagem_ressalva) AND current_setting('triagem.t04_ressalva',true) IS DISTINCT FROM 'on' AND current_setting('triagem.t04_desfazer',true) IS DISTINCT FROM 'on' THEN RAISE EXCEPTION 'Ressalva só pode ser registrada pela Triagem'; END IF;
IF TG_OP='UPDATE' AND OLD.triagem_ressalva IS NOT NULL THEN
IF (OLD.status IN ('released','completed','concluded') OR OLD.released_at IS NOT NULL) AND (NEW.triagem_ressalva IS DISTINCT FROM OLD.triagem_ressalva OR NEW.notes IS DISTINCT FROM OLD.notes) THEN RAISE EXCEPTION 'Ressalva de laudo liberado não pode ser alterada'; END IF;
IF current_setting('triagem.t04_desfazer',true) IS DISTINCT FROM 'on' AND current_setting('triagem.t04_ressalva',true) IS DISTINCT FROM 'on' AND NEW.triagem_ressalva IS DISTINCT FROM OLD.triagem_ressalva THEN RAISE EXCEPTION 'Retirar a ressalva exige justificativa na Triagem'; END IF;
END IF;
IF NEW.triagem_ressalva IS NOT NULL AND position(NEW.triagem_ressalva->>'texto' IN coalesce(NEW.notes,''))=0 THEN NEW.notes:=concat_ws(E'\n',nullif(NEW.notes,''),NEW.triagem_ressalva->>'texto'); END IF;
IF NEW.status IN ('released','completed','concluded') AND EXISTS(SELECT 1 FROM public.triagem_modulo WHERE company_id=NEW.company_id AND t04_ativo AND ativo) AND EXISTS(SELECT 1 FROM public.triagem_tubo t WHERE t.company_id=NEW.company_id AND t.order_id=NEW.order_id AND t.resultado='rejeitado' AND t.desfeito_em IS NULL AND NEW.exam_ref=ANY(ARRAY(SELECT t.order_id::text||':'||i FROM unnest(t.exame_ids) i)) AND (t.recoleta_estado IS NULL OR t.recoleta_estado='pendente')) THEN RAISE EXCEPTION 'Exame aguardando recoleta não pode ser liberado'; END IF;
RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.triagem_t04_resultado_guard() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER triagem_t04_resultado_guard BEFORE INSERT OR UPDATE ON public.lab_exam_results FOR EACH ROW EXECUTE FUNCTION public.triagem_t04_resultado_guard();
CREATE OR REPLACE FUNCTION public.triagem_t04_coleta_concluir() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t record; a jsonb;
BEGIN
IF NEW.lab_guides IS NOT DISTINCT FROM OLD.lab_guides THEN RETURN NEW; END IF;
FOR t IN SELECT * FROM public.triagem_tubo WHERE order_id=NEW.id AND company_id=NEW.company_id AND recoleta_estado='pendente' FOR UPDATE LOOP
IF NOT EXISTS(SELECT 1 FROM unnest(t.exame_ids) i WHERE NOT EXISTS(SELECT 1 FROM jsonb_array_elements(NEW.lab_guides) g,jsonb_array_elements(g->'exams') e WHERE coalesce(e->>'examId',e->>'id')=i AND coalesce((e->>'collected')::boolean,false) AND nullif(e->>'collectedAt','')::timestamptz>t.triado_em)) THEN
UPDATE public.triagem_tubo SET recoleta_estado='realizada' WHERE id=t.id;
FOR a IN SELECT value FROM jsonb_array_elements(coalesce(t.dados_tubo->'apoio','[]')) LOOP
PERFORM set_config('triagem.t04_apoio','on',true);
IF a->>'novo' IS NOT NULL THEN PERFORM public.apoio_mudar_status((a->>'novo')::uuid,'aguardando_remessa','sistema','Nova amostra coletada'); END IF;
PERFORM set_config('triagem.t04_apoio','off',true);
END LOOP; END IF; END LOOP; RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.triagem_t04_coleta_concluir() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER triagem_t04_coleta_concluir AFTER UPDATE OF lab_guides ON public.attendance_orders FOR EACH ROW EXECUTE FUNCTION public.triagem_t04_coleta_concluir();
CREATE OR REPLACE FUNCTION public.triagem_t04_desfazer(p_tubo uuid,p_justificativa text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.get_user_company_id(auth.uid()); t record; o record; g jsonb; e jsonb; antigo jsonb; gs jsonb:='[]'; es jsonb; a jsonb;
BEGIN
IF NOT public.triagem_t04_ativo() THEN RAISE EXCEPTION 'T04 não está ativo' USING ERRCODE='42501'; END IF;
IF length(trim(coalesce(p_justificativa,'')))<5 THEN RAISE EXCEPTION 'Informe a justificativa'; END IF;
SELECT * INTO t FROM public.triagem_tubo WHERE id=p_tubo AND company_id=cid;
IF t.id IS NULL OR t.resultado='aceito' OR t.desfeito_em IS NOT NULL THEN RAISE EXCEPTION 'Ação não disponível'; END IF;
IF NOT public.triagem_tem_permissao(CASE WHEN t.resultado='rejeitado' THEN 'triagem.rejeitar' ELSE 'triagem.ressalva' END) THEN RAISE EXCEPTION 'Sem permissão' USING ERRCODE='42501'; END IF;
SELECT * INTO o FROM public.attendance_orders WHERE id=t.order_id AND company_id=cid FOR UPDATE;
SELECT * INTO t FROM public.triagem_tubo WHERE id=p_tubo AND company_id=cid FOR UPDATE;
IF t.recoleta_estado='realizada' THEN RAISE EXCEPTION 'Recoleta já realizada'; END IF;
PERFORM 1 FROM public.lab_exam_results WHERE order_id=o.id AND company_id=cid FOR UPDATE;
IF EXISTS(SELECT 1 FROM public.lab_exam_results WHERE company_id=cid AND order_id=o.id AND exam_ref=ANY(ARRAY(SELECT o.id::text||':'||i FROM unnest(t.exame_ids) i)) AND (status IN ('released','completed','concluded') OR released_at IS NOT NULL)) THEN RAISE EXCEPTION 'Laudo liberado não pode ser alterado'; END IF;
PERFORM set_config('triagem.t04_desfazer','on',true);
IF t.resultado='rejeitado' THEN
FOR g IN SELECT value FROM jsonb_array_elements(o.lab_guides) LOOP
es:='[]'; FOR e IN SELECT value FROM jsonb_array_elements(g->'exams') LOOP
SELECT value INTO antigo FROM jsonb_array_elements(t.dados_tubo->'snapshot') WHERE coalesce(value->>'examId',value->>'id')=coalesce(e->>'examId',e->>'id');
es:=es||jsonb_build_array(CASE WHEN antigo IS NOT NULL THEN e - 'recollection' - 'triagemRejeitada'||jsonb_build_object('collected',antigo->'collected','isColeta',antigo->'isColeta','collectedAt',antigo->'collectedAt','status',antigo->'status') ELSE e END);
END LOOP; gs:=gs||jsonb_build_array(g||jsonb_build_object('exams',es)); END LOOP;
UPDATE public.attendance_orders SET lab_guides=gs,status=CASE WHEN NOT EXISTS(SELECT 1 FROM public.triagem_tubo z WHERE z.order_id=o.id AND z.id<>t.id AND z.recoleta_estado='pendente') THEN coalesce(t.dados_tubo->>'pedidoStatus',status) ELSE status END WHERE id=o.id;
FOR a IN SELECT value FROM jsonb_array_elements(coalesce(t.dados_tubo->'apoio','[]')) LOOP
PERFORM set_config('triagem.t04_apoio','on',true);
IF a->>'novo' IS NOT NULL THEN PERFORM public.apoio_mudar_status((a->>'novo')::uuid,'cancelado','sistema','Rejeição desfeita: '||p_justificativa); END IF;
PERFORM public.apoio_mudar_status((a->>'original')::uuid,'aguardando_remessa','sistema','Rejeição desfeita: '||p_justificativa);
PERFORM set_config('triagem.t04_apoio','off',true);
END LOOP;
ELSE
UPDATE public.lab_exam_results SET notes=CASE WHEN coalesce((triagem_ressalva->>'adicionado')::boolean,false) THEN trim(replace(coalesce(notes,''),triagem_ressalva->>'texto','')) ELSE notes END,triagem_ressalva=NULL WHERE company_id=cid AND order_id=o.id AND triagem_ressalva->>'tuboId'=t.id::text;
END IF;
UPDATE public.triagem_tubo SET resultado='aceito',recoleta_estado=CASE WHEN t.resultado='rejeitado' THEN 'desfeita' END,desfeito_em=now(),desfeito_por=auth.uid(),desfeito_justificativa=trim(p_justificativa) WHERE id=t.id;
PERFORM set_config('triagem.t04_desfazer','off',true);
END $$;
REVOKE EXECUTE ON FUNCTION public.triagem_t04_desfazer(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.triagem_t04_desfazer(uuid,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.triagem_t04_avisar(p_tubo uuid,p_avisado boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.get_user_company_id(auth.uid()); t record;
BEGIN
IF NOT public.triagem_t04_ativo() THEN RAISE EXCEPTION 'T04 não está ativo' USING ERRCODE='42501'; END IF;
SELECT * INTO t FROM public.triagem_tubo WHERE id=p_tubo AND company_id=cid FOR UPDATE;
IF t.id IS NULL OR t.recoleta_estado IS NULL OR t.recoleta_estado='desfeita' THEN RAISE EXCEPTION 'Recoleta não encontrada'; END IF;
IF NOT public.triagem_t04_coletor(auth.uid(),cid,t.origem_id) THEN RAISE EXCEPTION 'Sem permissão de coleta nesta unidade' USING ERRCODE='42501'; END IF;
UPDATE public.triagem_tubo SET paciente_avisado_em=CASE WHEN p_avisado THEN now() END,paciente_avisado_por=CASE WHEN p_avisado THEN auth.uid() END,paciente_avisado_nome=CASE WHEN p_avisado THEN public.soroteca__usuario_nome() END WHERE id=t.id;
END $$;
REVOKE EXECUTE ON FUNCTION public.triagem_t04_avisar(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.triagem_t04_avisar(uuid,boolean) TO authenticated;
CREATE OR REPLACE FUNCTION public.triagem_t04_recoletas(p_origem uuid) RETURNS SETOF public.triagem_tubo LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.get_user_company_id(auth.uid());
BEGIN
IF NOT public.triagem_t04_ativo() THEN RETURN; END IF;
IF NOT public.triagem_t04_coletor(auth.uid(),cid,p_origem) THEN RAISE EXCEPTION 'Sem permissão de coleta nesta unidade' USING ERRCODE='42501'; END IF;
RETURN QUERY SELECT * FROM public.triagem_tubo WHERE company_id=cid AND origem_id=p_origem AND recoleta_estado='pendente' ORDER BY triado_em,id;
END $$;
REVOKE EXECUTE ON FUNCTION public.triagem_t04_recoletas(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.triagem_t04_recoletas(uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.triagem_t04_aliquotar(p_mae uuid,p_exames text[],p_quantidade integer,p_recipiente text) RETURNS SETOF public.triagem_tubo LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.triagem__guarda('triagem.aliquota','Fazer alíquota'); t record; o record; i int; seq int; filho public.triagem_tubo; itens jsonb;
BEGIN
IF NOT public.triagem_t04_ativo() THEN RAISE EXCEPTION 'T04 não está ativo' USING ERRCODE='42501'; END IF;
SELECT * INTO t FROM public.triagem_tubo WHERE id=p_mae AND company_id=cid;
IF t.id IS NULL THEN RAISE EXCEPTION 'Tubo não encontrado'; END IF;
SELECT * INTO o FROM public.attendance_orders WHERE id=t.order_id AND company_id=cid FOR UPDATE;
SELECT * INTO t FROM public.triagem_tubo WHERE id=p_mae AND company_id=cid FOR UPDATE;
IF t.resultado='rejeitado' OR t.aliquota_mae_id IS NOT NULL THEN RAISE EXCEPTION 'Selecione um tubo mãe aceito'; END IF;
IF coalesce(cardinality(p_exames),0)=0 OR NOT p_exames<@t.exame_ids OR cardinality(p_exames)<>(SELECT count(DISTINCT x) FROM unnest(p_exames) x) THEN RAISE EXCEPTION 'Selecione exames disponíveis no tubo mãe'; END IF;
IF p_quantidade IS NULL OR p_quantidade<1 OR p_quantidade>cardinality(p_exames) THEN RAISE EXCEPTION 'Quantidade deve ser de 1 até o número de exames selecionados'; END IF;
IF length(trim(coalesce(p_recipiente,'')))=0 THEN RAISE EXCEPTION 'Informe o recipiente'; END IF;
PERFORM 1 FROM public.lab_exam_results WHERE company_id=cid AND order_id=o.id FOR UPDATE;
IF EXISTS(SELECT 1 FROM public.lab_exam_results WHERE company_id=cid AND order_id=o.id AND exam_ref=ANY(ARRAY(SELECT o.id::text||':'||x FROM unnest(p_exames) x)) AND (status IN ('released','completed','concluded') OR released_at IS NOT NULL)) THEN RAISE EXCEPTION 'Laudo liberado não pode ser alterado'; END IF;
SELECT coalesce(max((dados_tubo->>'numeroAliquota')::int),0) INTO seq FROM public.triagem_tubo WHERE aliquota_mae_id=t.id;
FOR i IN 1..p_quantidade LOOP
SELECT jsonb_agg(e) INTO itens FROM jsonb_array_elements(o.lab_guides) g,jsonb_array_elements(g->'exams') e WHERE coalesce(e->>'examId',e->>'id') IN (SELECT x FROM unnest(p_exames) WITH ORDINALITY a(x,n) WHERE (n-1)%p_quantidade=i-1);
IF EXISTS(SELECT 1 FROM jsonb_array_elements(itens) e WHERE nullif(e->>'collectedAt','') IS NULL) THEN RAISE EXCEPTION 'Amostra sem coleta'; END IF;
INSERT INTO public.triagem_tubo(company_id,order_id,tubo_indice,codigo_amostra,codigo_alfanumerico,malote_tubo_id,sem_transporte,resultado,exame_ids,destinos,estabilidade,triado_por,triado_por_nome,aliquota_mae_id,origem_id,coletor,dados_tubo)
VALUES(cid,o.id,t.tubo_indice,t.codigo_amostra||'-A'||(seq+i),t.codigo_alfanumerico||'-A'||(seq+i),t.malote_tubo_id,t.sem_transporte,'aceito',ARRAY(SELECT coalesce(e->>'examId',e->>'id') FROM jsonb_array_elements(itens) e),(SELECT coalesce(jsonb_agg(DISTINCT jsonb_build_object('chave',coalesce(e->>'bancadaId',e->>'workbenchId',e->>'apoioId'),'nome',coalesce(e->>'bancadaNome',e->>'workbench',e->>'apoioNome'),'tipo',e->>'bancadaTipo')),'[]') FROM jsonb_array_elements(itens) e),t.estabilidade,auth.uid(),public.soroteca__usuario_nome(),t.id,o.origin_id,coalesce(t.coletor,itens->0->'collectedBy'),t.dados_tubo||jsonb_build_object('numeroAliquota',seq+i,'exames',itens,'recipiente',trim(p_recipiente),'material',coalesce(t.dados_tubo->>'material',itens->0->>'material'),'coletadoEm',coalesce(t.dados_tubo->>'coletadoEm',itens->0->>'collectedAt'),'mae',t.codigo_alfanumerico)) RETURNING * INTO filho;
RETURN NEXT filho;
END LOOP;
UPDATE public.triagem_tubo SET exame_ids=ARRAY(SELECT x FROM unnest(exame_ids) x WHERE NOT x=ANY(p_exames)) WHERE id=t.id;
RETURN;
END $$;
REVOKE EXECUTE ON FUNCTION public.triagem_t04_aliquotar(uuid,text[],integer,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.triagem_t04_aliquotar(uuid,text[],integer,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.triagem_t04_tubos(p_order uuid) RETURNS SETOF public.triagem_tubo LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.triagem__guarda('triagem.triar','Triar amostras');
BEGIN IF NOT public.triagem_t04_ativo() THEN RETURN; END IF; RETURN QUERY SELECT * FROM public.triagem_tubo WHERE company_id=cid AND order_id=p_order ORDER BY triado_em,id; END $$;
REVOKE EXECUTE ON FUNCTION public.triagem_t04_tubos(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.triagem_t04_tubos(uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.triagem_t04_decidir(p_tubo uuid,p_resultado text,p_motivo uuid,p_justificativa text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.triagem__guarda('triagem.triar','Triar amostras'); t record; m record;
BEGIN
IF NOT public.triagem_t04_ativo() THEN RAISE EXCEPTION 'T04 não está ativo' USING ERRCODE='42501'; END IF;
IF p_resultado NOT IN ('rejeitado','aceito_ressalva') THEN RAISE EXCEPTION 'Resultado inválido'; END IF;
IF NOT public.triagem_tem_permissao(CASE WHEN p_resultado='rejeitado' THEN 'triagem.rejeitar' ELSE 'triagem.ressalva' END) THEN RAISE EXCEPTION 'Sem permissão' USING ERRCODE='42501'; END IF;
SELECT * INTO t FROM public.triagem_tubo WHERE id=p_tubo AND company_id=cid; IF t.id IS NULL THEN RAISE EXCEPTION 'Tubo não encontrado'; END IF;
PERFORM 1 FROM public.attendance_orders WHERE id=t.order_id AND company_id=cid FOR UPDATE;
SELECT * INTO t FROM public.triagem_tubo WHERE id=p_tubo AND company_id=cid FOR UPDATE;
IF t.resultado<>'aceito' THEN RAISE EXCEPTION 'Tubo já possui decisão'; END IF;
SELECT * INTO m FROM public.lab_motivo_coleta WHERE id=p_motivo AND company_id=cid AND ativo AND aparece_triagem AND tipo=CASE WHEN p_resultado='rejeitado' THEN 'rejeitar' ELSE 'ressalva' END;
IF m.id IS NULL THEN RAISE EXCEPTION 'Escolha um motivo da Triagem'; END IF;
IF (p_resultado='aceito_ressalva' OR m.exige_justificativa) AND length(trim(coalesce(p_justificativa,'')))<5 THEN RAISE EXCEPTION 'Informe justificativa'; END IF;
UPDATE public.triagem_tubo SET resultado=p_resultado,motivo_id=m.id,motivo_texto=m.descricao,justificativa=trim(p_justificativa),triado_por=auth.uid(),triado_por_nome=public.soroteca__usuario_nome(),triado_em=now(),desfeito_em=NULL,desfeito_por=NULL,desfeito_justificativa=NULL WHERE id=t.id;
END $$;
REVOKE EXECUTE ON FUNCTION public.triagem_t04_decidir(uuid,text,uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.triagem_t04_decidir(uuid,text,uuid,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.triagem_t04_unidades() RETURNS TABLE(id uuid,nome text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT o.id,o.name FROM public.origins o WHERE o.company_id=public.get_user_company_id(auth.uid()) AND public.triagem_t04_ativo() AND public.triagem_t04_coletor(auth.uid(),o.company_id,o.id) ORDER BY o.name,o.id $$;
REVOKE EXECUTE ON FUNCTION public.triagem_t04_unidades() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.triagem_t04_unidades() TO authenticated;
CREATE OR REPLACE FUNCTION public.triagem_t04_coletar(p_tubo uuid,p_data timestamptz) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.get_user_company_id(auth.uid()); t record; o record; gs jsonb:='[]'; es jsonb; g jsonb; e jsonb;
BEGIN
IF NOT public.triagem_t04_ativo() THEN RAISE EXCEPTION 'T04 não está ativo' USING ERRCODE='42501'; END IF;
SELECT * INTO t FROM public.triagem_tubo WHERE id=p_tubo AND company_id=cid; IF t.id IS NULL THEN RAISE EXCEPTION 'Recoleta não encontrada'; END IF;
SELECT * INTO o FROM public.attendance_orders WHERE id=t.order_id AND company_id=cid FOR UPDATE;
SELECT * INTO t FROM public.triagem_tubo WHERE id=p_tubo AND company_id=cid FOR UPDATE;
IF t.recoleta_estado IS DISTINCT FROM 'pendente' THEN RAISE EXCEPTION 'Recoleta não está pendente'; END IF;
IF NOT public.triagem_t04_coletor(auth.uid(),cid,t.origem_id) THEN RAISE EXCEPTION 'Sem permissão de coleta nesta unidade' USING ERRCODE='42501'; END IF;
IF p_data IS NULL OR p_data<=t.triado_em OR p_data>now()+interval '5 minutes' THEN RAISE EXCEPTION 'Horário deve ser posterior à rejeição e não pode estar no futuro'; END IF;
FOR g IN SELECT value FROM jsonb_array_elements(o.lab_guides) LOOP
es:='[]'; FOR e IN SELECT value FROM jsonb_array_elements(g->'exams') LOOP
es:=es||jsonb_build_array(CASE WHEN coalesce(e->>'examId',e->>'id')=ANY(t.exame_ids) THEN e - 'triagemRejeitada'||jsonb_build_object('collected',true,'isColeta',true,'collectedAt',p_data,'collectedBy',jsonb_build_object('id',auth.uid(),'name',public.soroteca__usuario_nome())) ELSE e END);
END LOOP; gs:=gs||jsonb_build_array(g||jsonb_build_object('exams',es)); END LOOP;
UPDATE public.attendance_orders SET lab_guides=gs,status=CASE WHEN EXISTS(SELECT 1 FROM public.triagem_tubo z WHERE z.order_id=o.id AND z.id<>t.id AND z.recoleta_estado='pendente') THEN 'waiting_collection' ELSE 'collection_done' END WHERE id=o.id;
END $$;
REVOKE EXECUTE ON FUNCTION public.triagem_t04_coletar(uuid,timestamptz) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.triagem_t04_coletar(uuid,timestamptz) TO authenticated;
CREATE OR REPLACE FUNCTION public.triagem_t04_indicadores() RETURNS TABLE(categoria text,unidade uuid,coletor jsonb,exame text,motivo text,total bigint) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.triagem__guarda('triagem.relatorios.ver','Ver indicadores da triagem');
BEGIN IF NOT public.triagem_t04_ativo() THEN RETURN; END IF;
RETURN QUERY SELECT t.categoria_nc,t.origem_id,t.coletor,x,t.motivo_texto,count(*) FROM public.triagem_tubo t,unnest(t.exame_ids) x WHERE t.company_id=cid AND t.categoria_nc IS NOT NULL AND t.desfeito_em IS NULL GROUP BY t.categoria_nc,t.origem_id,t.coletor,x,t.motivo_texto;
END $$;
REVOKE EXECUTE ON FUNCTION public.triagem_t04_indicadores() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.triagem_t04_indicadores() TO authenticated;