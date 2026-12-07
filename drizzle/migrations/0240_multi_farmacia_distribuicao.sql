ALTER TABLE public.almox_movimentos
 ADD COLUMN farmacia_tipo text,
 ADD COLUMN farmacia_contraparte_id text REFERENCES public.company_sectors(id),
 ADD COLUMN farmacia_solicitacao_id uuid,
 ADD COLUMN farmacia_remessa_id uuid,
 ADD COLUMN saldo_antes numeric,
 ADD COLUMN saldo_depois numeric,
 ADD COLUMN justificativa text;
COMMENT ON COLUMN public.almox_movimentos.farmacia_tipo IS 'transferencia_enviada | transferencia_recebida | ajuste (dispensação é identificada por dispensacao_id)';

CREATE TABLE public.farmacia_solicitacoes(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 company_id uuid NOT NULL REFERENCES public.companies(id),
 farmacia_id text NOT NULL REFERENCES public.company_sectors(id),
 urgencia text NOT NULL DEFAULT 'normal' CHECK (urgencia IN ('normal','urgente')),
 observacao text,
 status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','aprovada','aprovada_parcial','recusada','cancelada')),
 solicitado_por uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 decidido_por uuid,
 decidido_em timestamptz,
 motivo text
);
CREATE TABLE public.farmacia_solicitacao_itens(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 company_id uuid NOT NULL,
 solicitacao_id uuid NOT NULL REFERENCES public.farmacia_solicitacoes(id),
 item_id uuid NOT NULL REFERENCES public.almox_itens(id),
 quantidade numeric NOT NULL CHECK (quantidade > 0),
 quantidade_aprovada numeric CHECK (quantidade_aprovada >= 0),
 UNIQUE(solicitacao_id,item_id)
);
CREATE TABLE public.farmacia_remessas(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 company_id uuid NOT NULL REFERENCES public.companies(id),
 origem_id text NOT NULL REFERENCES public.company_sectors(id),
 destino_id text NOT NULL REFERENCES public.company_sectors(id),
 solicitacao_id uuid REFERENCES public.farmacia_solicitacoes(id),
 observacao text,
 criado_por uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.farmacia_estoque_minimo(
 company_id uuid NOT NULL REFERENCES public.companies(id),
 farmacia_id text NOT NULL REFERENCES public.company_sectors(id),
 item_id uuid NOT NULL REFERENCES public.almox_itens(id),
 minimo numeric NOT NULL CHECK (minimo >= 0),
 alterado_por uuid,
 alterado_em timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(farmacia_id,item_id)
);
GRANT SELECT ON public.farmacia_solicitacoes,public.farmacia_solicitacao_itens,public.farmacia_remessas,public.farmacia_estoque_minimo TO authenticated;
GRANT ALL ON public.farmacia_solicitacoes,public.farmacia_solicitacao_itens,public.farmacia_remessas,public.farmacia_estoque_minimo TO service_role;
ALTER TABLE public.farmacia_solicitacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farmacia_solicitacao_itens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farmacia_remessas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farmacia_estoque_minimo ENABLE ROW LEVEL SECURITY;
CREATE INDEX farmacia_solicitacoes_local ON public.farmacia_solicitacoes(company_id,farmacia_id,created_at DESC);
CREATE INDEX farmacia_solicitacoes_status ON public.farmacia_solicitacoes(company_id,status,created_at DESC);
CREATE INDEX farmacia_solicitacao_itens_item ON public.farmacia_solicitacao_itens(item_id);
CREATE INDEX farmacia_remessas_destino ON public.farmacia_remessas(company_id,destino_id,created_at DESC);
CREATE INDEX farmacia_remessas_origem ON public.farmacia_remessas(origem_id);
CREATE INDEX farmacia_remessas_solicitacao ON public.farmacia_remessas(solicitacao_id);
CREATE INDEX farmacia_estoque_minimo_item ON public.farmacia_estoque_minimo(item_id);
CREATE INDEX farmacia_estoque_minimo_empresa ON public.farmacia_estoque_minimo(company_id,farmacia_id);
CREATE INDEX farmacia_movimentos_contraparte ON public.almox_movimentos(farmacia_contraparte_id);
CREATE INDEX farmacia_movimentos_fsolicitacao ON public.almox_movimentos(farmacia_solicitacao_id);
CREATE INDEX farmacia_movimentos_remessa ON public.almox_movimentos(farmacia_remessa_id);

CREATE FUNCTION public.farmacia__central(_company uuid) RETURNS company_sectors LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT * FROM company_sectors WHERE company_id=_company AND tipo='farmacia' AND farmacia_subtipo='central' LIMIT 1 $$;
REVOKE ALL ON FUNCTION public.farmacia__central(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.farmacia__central(uuid) TO service_role;

CREATE FUNCTION public.farmacia_multi_e_central(p_codigo text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT public.farmacia_multi_tem_permissao(p_codigo) AND public.farmacia_acesso((public.farmacia__central(public.get_user_company_id(auth.uid()))).id) $$;
REVOKE ALL ON FUNCTION public.farmacia_multi_e_central(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_multi_e_central(text) TO authenticated,service_role;

CREATE FUNCTION public.farmacia_multi_minhas_funcoes() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT jsonb_build_object('funcoes',coalesce((SELECT jsonb_agg(f.codigo ORDER BY f.ordem) FROM farmacia_funcoes f WHERE public.farmacia_multi_tem_permissao(f.codigo)),'[]'::jsonb),
  'central',public.farmacia_acesso((public.farmacia__central(public.get_user_company_id(auth.uid()))).id)) $$;
REVOKE ALL ON FUNCTION public.farmacia_multi_minhas_funcoes() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_multi_minhas_funcoes() TO authenticated,service_role;

CREATE POLICY farmacia_solicitacoes_ler ON public.farmacia_solicitacoes FOR SELECT TO authenticated USING(
 company_id=(select public.get_user_company_id((select auth.uid()))) AND public.farmacia_acesso(farmacia_id) AND (
 (select public.farmacia_multi_tem_permissao('farmacia_multi.solicitacoes.ver')) OR (select public.farmacia_multi_tem_permissao('farmacia_multi.solicitacoes.criar'))
 OR (select public.farmacia_multi_e_central('farmacia_multi.solicitacoes.aprovar')) OR (select public.farmacia_multi_e_central('farmacia_multi.solicitacoes.recusar'))));
CREATE POLICY farmacia_solicitacao_itens_ler ON public.farmacia_solicitacao_itens FOR SELECT TO authenticated USING(
 company_id=(select public.get_user_company_id((select auth.uid()))) AND solicitacao_id IN (SELECT id FROM public.farmacia_solicitacoes));
CREATE POLICY farmacia_remessas_ler ON public.farmacia_remessas FOR SELECT TO authenticated USING(
 company_id=(select public.get_user_company_id((select auth.uid()))) AND public.farmacia_acesso(destino_id) AND (
 (select public.farmacia_multi_tem_permissao('farmacia_multi.movimentos.ver')) OR (select public.farmacia_multi_e_central('farmacia_multi.envio.criar'))));
CREATE POLICY farmacia_estoque_minimo_ler ON public.farmacia_estoque_minimo FOR SELECT TO authenticated USING(
 company_id=(select public.get_user_company_id((select auth.uid()))) AND public.farmacia_acesso(farmacia_id));

CREATE FUNCTION public.farmacia_solicitacoes_imutavel() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Histórico de solicitações imutável'; END IF;
 IF OLD.status<>'pendente' THEN RAISE EXCEPTION 'Solicitação já decidida não pode ser alterada'; END IF;
 IF NEW.company_id<>OLD.company_id OR NEW.farmacia_id<>OLD.farmacia_id OR NEW.solicitado_por<>OLD.solicitado_por OR NEW.created_at<>OLD.created_at THEN RAISE EXCEPTION 'Dados de origem da solicitação não podem mudar'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.farmacia_solicitacoes_imutavel() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER farmacia_solicitacoes_imutavel BEFORE UPDATE OR DELETE ON public.farmacia_solicitacoes FOR EACH ROW EXECUTE FUNCTION public.farmacia_solicitacoes_imutavel();
CREATE FUNCTION public.farmacia_registro_imutavel() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN RAISE EXCEPTION 'Histórico de distribuição imutável'; END $$;
REVOKE ALL ON FUNCTION public.farmacia_registro_imutavel() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER farmacia_remessas_imutavel BEFORE UPDATE OR DELETE ON public.farmacia_remessas FOR EACH ROW EXECUTE FUNCTION public.farmacia_registro_imutavel();
CREATE TRIGGER farmacia_solicitacao_itens_imutavel BEFORE DELETE ON public.farmacia_solicitacao_itens FOR EACH ROW EXECUTE FUNCTION public.farmacia_registro_imutavel();

CREATE FUNCTION public.farmacia__local(_f company_sectors) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT CASE WHEN _f.farmacia_subtipo='central' THEN 'farmacia' ELSE 'farmacia:'||_f.id END $$;
REVOKE ALL ON FUNCTION public.farmacia__local(company_sectors) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.farmacia__transferir(_company uuid,_destino text,_itens jsonb,_remessa uuid,_solicitacao uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c company_sectors; d company_sectors; it record; s almox_saldos; nome text; dq numeric; antes_d numeric;
BEGIN
 c:=public.farmacia__central(_company);
 SELECT * INTO d FROM company_sectors WHERE id=_destino AND company_id=_company AND tipo='farmacia' AND farmacia_subtipo='unidade' AND is_active;
 IF NOT FOUND THEN RAISE EXCEPTION 'Farmácia de Unidade de destino inválida ou inativa'; END IF;
 FOR it IN SELECT (e->>'item_id')::uuid item_id, sum((e->>'quantidade')::numeric) q FROM jsonb_array_elements(_itens) e GROUP BY 1 HAVING sum((e->>'quantidade')::numeric)>0 ORDER BY 1 LOOP
  SELECT a.nome INTO nome FROM almox_itens a WHERE a.id=it.item_id AND a.company_id=_company AND a.ativo;
  IF nome IS NULL THEN RAISE EXCEPTION 'Item inválido ou inativo'; END IF;
  SELECT * INTO s FROM almox_saldos WHERE company_id=_company AND item_id=it.item_id AND local='farmacia' FOR UPDATE;
  IF NOT FOUND OR s.quantidade < it.q THEN RAISE EXCEPTION 'Saldo insuficiente na Central para "%": disponível %, solicitado %', nome, coalesce(s.quantidade,0), it.q USING ERRCODE='P0001'; END IF;
  UPDATE almox_saldos SET quantidade=quantidade-it.q, farmacia_id=c.id WHERE id=s.id;
  INSERT INTO almox_saldos(company_id,item_id,local,quantidade,farmacia_id) VALUES(_company,it.item_id,'farmacia:'||d.id,0,d.id)
   ON CONFLICT(company_id,item_id,local) DO NOTHING;
  SELECT quantidade INTO antes_d FROM almox_saldos WHERE company_id=_company AND item_id=it.item_id AND local='farmacia:'||d.id FOR UPDATE;
  UPDATE almox_saldos SET quantidade=quantidade+it.q, farmacia_id=d.id WHERE company_id=_company AND item_id=it.item_id AND local='farmacia:'||d.id RETURNING quantidade INTO dq;
  INSERT INTO almox_movimentos(company_id,item_id,origem,destino,quantidade,ator,farmacia_id,farmacia_tipo,farmacia_contraparte_id,farmacia_solicitacao_id,farmacia_remessa_id,saldo_antes,saldo_depois)
   VALUES(_company,it.item_id,'farmacia','farmacia:'||d.id,it.q,auth.uid(),c.id,'transferencia_enviada',d.id,_solicitacao,_remessa,s.quantidade,s.quantidade-it.q),
         (_company,it.item_id,'farmacia','farmacia:'||d.id,it.q,auth.uid(),d.id,'transferencia_recebida',c.id,_solicitacao,_remessa,antes_d,dq);
 END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.farmacia__transferir(uuid,text,jsonb,uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.farmacia__transferir(uuid,text,jsonb,uuid,uuid) TO service_role;

CREATE FUNCTION public.farmacia__validar_itens(_company uuid,_itens jsonb) RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE el jsonb; q numeric;
BEGIN
 IF jsonb_typeof(_itens)<>'array' OR jsonb_array_length(_itens)=0 THEN RAISE EXCEPTION 'Informe ao menos um item'; END IF;
 IF jsonb_array_length(_itens)>200 THEN RAISE EXCEPTION 'Máximo de 200 itens'; END IF;
 FOR el IN SELECT * FROM jsonb_array_elements(_itens) LOOP
  BEGIN q:=(el->>'quantidade')::numeric; EXCEPTION WHEN others THEN RAISE EXCEPTION 'Quantidade inválida'; END;
  IF q IS NULL OR q<=0 OR q::text IN ('NaN','Infinity') THEN RAISE EXCEPTION 'Quantidade deve ser maior que zero'; END IF;
  IF NOT EXISTS(SELECT 1 FROM almox_itens WHERE id=nullif(el->>'item_id','')::uuid AND company_id=_company AND ativo) THEN RAISE EXCEPTION 'Item inválido ou inativo'; END IF;
 END LOOP;
 IF (SELECT count(DISTINCT e->>'item_id') FROM jsonb_array_elements(_itens) e)<>jsonb_array_length(_itens) THEN RAISE EXCEPTION 'Item repetido na lista'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.farmacia__validar_itens(uuid,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.farmacia__validar_itens(uuid,jsonb) TO service_role;

CREATE FUNCTION public.farmacia_catalogo_solicitacao() RETURNS TABLE(id uuid,nome text,categoria text,unidade text,apresentacao text) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM public.farmacia_multi_exigir('farmacia_multi.catalogo.ver');
 RETURN QUERY SELECT a.id,a.nome,a.categoria,a.unidade,coalesce(m.apresentacao,a.dados_medicamento->>'apresentacao') FROM almox_itens a LEFT JOIN farmacia_medicamentos m ON m.id=a.medicamento_id AND m.company_id=a.company_id
  WHERE a.company_id=public.get_user_company_id(auth.uid()) AND a.ativo ORDER BY a.nome;
END $$;
REVOKE ALL ON FUNCTION public.farmacia_catalogo_solicitacao() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_catalogo_solicitacao() TO authenticated,service_role;

CREATE FUNCTION public.farmacia_solicitacao_criar(_farmacia text,_urgencia text,_observacao text,_itens jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.get_user_company_id(auth.uid()); rid uuid;
BEGIN
 PERFORM public.farmacia_multi_exigir('farmacia_multi.solicitacoes.criar');
 IF NOT public.farmacia_acesso(_farmacia) OR NOT EXISTS(SELECT 1 FROM company_sectors WHERE id=_farmacia AND company_id=cid AND tipo='farmacia' AND farmacia_subtipo='unidade' AND is_active) THEN RAISE EXCEPTION 'Selecione uma farmácia de Unidade vinculada' USING ERRCODE='42501'; END IF;
 IF coalesce(_urgencia,'') NOT IN ('normal','urgente') THEN RAISE EXCEPTION 'Urgência inválida'; END IF;
 PERFORM public.farmacia__validar_itens(cid,_itens);
 INSERT INTO farmacia_solicitacoes(company_id,farmacia_id,urgencia,observacao,solicitado_por) VALUES(cid,_farmacia,_urgencia,nullif(trim(left(_observacao,1000)),''),auth.uid()) RETURNING id INTO rid;
 INSERT INTO farmacia_solicitacao_itens(company_id,solicitacao_id,item_id,quantidade) SELECT cid,rid,(e->>'item_id')::uuid,(e->>'quantidade')::numeric FROM jsonb_array_elements(_itens) e;
 RETURN rid;
END $$;

CREATE FUNCTION public.farmacia_solicitacao_cancelar(_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s farmacia_solicitacoes;
BEGIN
 PERFORM public.farmacia_multi_exigir('farmacia_multi.solicitacoes.criar');
 SELECT * INTO s FROM farmacia_solicitacoes WHERE id=_id AND company_id=public.get_user_company_id(auth.uid()) FOR UPDATE;
 IF NOT FOUND OR NOT public.farmacia_acesso(s.farmacia_id) THEN RAISE EXCEPTION 'Solicitação não encontrada' USING ERRCODE='42501'; END IF;
 IF s.status<>'pendente' THEN RAISE EXCEPTION 'Só é possível cancelar solicitação pendente'; END IF;
 UPDATE farmacia_solicitacoes SET status='cancelada',decidido_por=auth.uid(),decidido_em=now() WHERE id=_id;
END $$;

CREATE FUNCTION public.farmacia_solicitacao_aprovar(_id uuid,_itens jsonb) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.get_user_company_id(auth.uid()); s farmacia_solicitacoes; i record; q numeric; total numeric:=0; parcial boolean:=false; rem uuid; novo text;
BEGIN
 IF NOT public.farmacia_multi_e_central('farmacia_multi.solicitacoes.aprovar') THEN RAISE EXCEPTION 'Função inativa ou sem permissão de multi-farmácia' USING ERRCODE='42501'; END IF;
 SELECT * INTO s FROM farmacia_solicitacoes WHERE id=_id AND company_id=cid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Solicitação não encontrada' USING ERRCODE='42501'; END IF;
 IF s.status<>'pendente' THEN RAISE EXCEPTION 'Solicitação não está pendente'; END IF;
 FOR i IN SELECT * FROM farmacia_solicitacao_itens WHERE solicitacao_id=_id ORDER BY item_id LOOP
  q:=CASE WHEN _itens IS NULL THEN i.quantidade ELSE (SELECT nullif(e->>'quantidade','')::numeric FROM jsonb_array_elements(_itens) e WHERE e->>'item_id'=i.item_id::text LIMIT 1) END;
  q:=coalesce(q,0);
  IF q<0 OR q>i.quantidade THEN RAISE EXCEPTION 'Quantidade aprovada deve estar entre 0 e a solicitada'; END IF;
  IF q<i.quantidade THEN parcial:=true; END IF;
  total:=total+q;
  UPDATE farmacia_solicitacao_itens SET quantidade_aprovada=q WHERE id=i.id;
 END LOOP;
 IF total=0 THEN RAISE EXCEPTION 'Nenhuma quantidade aprovada: use Recusar com motivo'; END IF;
 INSERT INTO farmacia_remessas(company_id,origem_id,destino_id,solicitacao_id,criado_por) VALUES(cid,(public.farmacia__central(cid)).id,s.farmacia_id,_id,auth.uid()) RETURNING id INTO rem;
 PERFORM public.farmacia__transferir(cid,s.farmacia_id,(SELECT jsonb_agg(jsonb_build_object('item_id',item_id,'quantidade',quantidade_aprovada)) FROM farmacia_solicitacao_itens WHERE solicitacao_id=_id AND quantidade_aprovada>0),rem,_id);
 novo:=CASE WHEN parcial THEN 'aprovada_parcial' ELSE 'aprovada' END;
 UPDATE farmacia_solicitacoes SET status=novo,decidido_por=auth.uid(),decidido_em=now() WHERE id=_id;
 RETURN novo;
END $$;

CREATE FUNCTION public.farmacia_solicitacao_recusar(_id uuid,_motivo text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s farmacia_solicitacoes;
BEGIN
 IF NOT public.farmacia_multi_e_central('farmacia_multi.solicitacoes.recusar') THEN RAISE EXCEPTION 'Função inativa ou sem permissão de multi-farmácia' USING ERRCODE='42501'; END IF;
 IF length(trim(coalesce(_motivo,'')))<3 THEN RAISE EXCEPTION 'Informe o motivo da recusa'; END IF;
 SELECT * INTO s FROM farmacia_solicitacoes WHERE id=_id AND company_id=public.get_user_company_id(auth.uid()) FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Solicitação não encontrada' USING ERRCODE='42501'; END IF;
 IF s.status<>'pendente' THEN RAISE EXCEPTION 'Solicitação não está pendente'; END IF;
 UPDATE farmacia_solicitacoes SET status='recusada',motivo=trim(left(_motivo,1000)),decidido_por=auth.uid(),decidido_em=now() WHERE id=_id;
END $$;

CREATE FUNCTION public.farmacia_remessa_enviar(_destino text,_itens jsonb,_observacao text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.get_user_company_id(auth.uid()); rem uuid;
BEGIN
 IF NOT public.farmacia_multi_e_central('farmacia_multi.envio.criar') THEN RAISE EXCEPTION 'Função inativa ou sem permissão de multi-farmácia' USING ERRCODE='42501'; END IF;
 PERFORM public.farmacia__validar_itens(cid,_itens);
 IF NOT EXISTS(SELECT 1 FROM company_sectors WHERE id=_destino AND company_id=cid AND tipo='farmacia' AND farmacia_subtipo='unidade' AND is_active) THEN RAISE EXCEPTION 'Farmácia de Unidade de destino inválida ou inativa'; END IF;
 INSERT INTO farmacia_remessas(company_id,origem_id,destino_id,observacao,criado_por) VALUES(cid,(public.farmacia__central(cid)).id,_destino,nullif(trim(left(_observacao,1000)),''),auth.uid()) RETURNING id INTO rem;
 PERFORM public.farmacia__transferir(cid,_destino,_itens,rem,NULL);
 RETURN rem;
END $$;

CREATE FUNCTION public.farmacia_estoque_ajustar(_farmacia text,_item uuid,_delta numeric,_justificativa text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.get_user_company_id(auth.uid()); f company_sectors; loc text; antes numeric; depois numeric;
BEGIN
 PERFORM public.farmacia_multi_exigir('farmacia_multi.estoque.ajustar');
 IF length(trim(coalesce(_justificativa,'')))<5 THEN RAISE EXCEPTION 'Justificativa obrigatória (mínimo 5 caracteres)'; END IF;
 IF _delta IS NULL OR _delta=0 OR _delta::text IN ('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'Informe uma quantidade diferente de zero'; END IF;
 SELECT * INTO f FROM company_sectors WHERE id=_farmacia AND company_id=cid AND tipo='farmacia' AND is_active;
 IF NOT FOUND OR NOT public.farmacia_acesso(_farmacia) THEN RAISE EXCEPTION 'Sem acesso a esta farmácia' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM almox_itens WHERE id=_item AND company_id=cid) THEN RAISE EXCEPTION 'Item inválido'; END IF;
 loc:=public.farmacia__local(f);
 INSERT INTO almox_saldos(company_id,item_id,local,quantidade,farmacia_id) VALUES(cid,_item,loc,0,f.id) ON CONFLICT(company_id,item_id,local) DO NOTHING;
 SELECT quantidade INTO antes FROM almox_saldos WHERE company_id=cid AND item_id=_item AND local=loc FOR UPDATE;
 depois:=antes+_delta;
 IF depois<0 THEN RAISE EXCEPTION 'Ajuste deixaria o estoque negativo (saldo atual %)', antes; END IF;
 UPDATE almox_saldos SET quantidade=depois,farmacia_id=f.id WHERE company_id=cid AND item_id=_item AND local=loc;
 INSERT INTO almox_movimentos(company_id,item_id,origem,destino,quantidade,ator,farmacia_id,farmacia_tipo,saldo_antes,saldo_depois,justificativa)
  VALUES(cid,_item,CASE WHEN _delta<0 THEN loc ELSE 'ajuste' END,CASE WHEN _delta<0 THEN 'ajuste' ELSE loc END,abs(_delta),auth.uid(),f.id,'ajuste',antes,depois,trim(left(_justificativa,1000)));
END $$;

CREATE FUNCTION public.farmacia_minimo_definir(_farmacia text,_item uuid,_minimo numeric) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.get_user_company_id(auth.uid());
BEGIN
 PERFORM public.farmacia_multi_exigir('farmacia_multi.alertas.configurar');
 IF NOT public.farmacia_acesso(_farmacia) OR NOT EXISTS(SELECT 1 FROM company_sectors WHERE id=_farmacia AND company_id=cid AND tipo='farmacia') THEN RAISE EXCEPTION 'Sem acesso a esta farmácia' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM almox_itens WHERE id=_item AND company_id=cid) THEN RAISE EXCEPTION 'Item inválido'; END IF;
 IF _minimo IS NULL OR _minimo<0 OR _minimo::text IN ('NaN','Infinity') THEN RAISE EXCEPTION 'Mínimo inválido'; END IF;
 INSERT INTO farmacia_estoque_minimo(company_id,farmacia_id,item_id,minimo,alterado_por) VALUES(cid,_farmacia,_item,_minimo,auth.uid())
  ON CONFLICT(farmacia_id,item_id) DO UPDATE SET minimo=excluded.minimo,alterado_por=excluded.alterado_por,alterado_em=now();
END $$;

DO $$ DECLARE fn text; BEGIN
 FOREACH fn IN ARRAY ARRAY['farmacia_solicitacao_criar(text,text,text,jsonb)','farmacia_solicitacao_cancelar(uuid)','farmacia_solicitacao_aprovar(uuid,jsonb)','farmacia_solicitacao_recusar(uuid,text)','farmacia_remessa_enviar(text,jsonb,text)','farmacia_estoque_ajustar(text,uuid,numeric,text)','farmacia_minimo_definir(text,uuid,numeric)'] LOOP
  EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC,anon', fn);
  EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated,service_role', fn);
 END LOOP;
END $$;