-- Etapa 4: BI da Farmácia. Fonte única almox_movimentos; agregações no banco; escopo pela farmácia ativa.
CREATE FUNCTION public.farmacia__bi_classe(_tipo text,_origem text,_destino text,_disp uuid,_balcao uuid) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT CASE
  WHEN _tipo='transferencia_recebida' THEN 'transferencia_recebida'
  WHEN _tipo='transferencia_enviada' THEN 'transferencia_enviada'
  WHEN _tipo='ajuste' THEN CASE WHEN _destino='ajuste' THEN 'ajuste_saida' ELSE 'ajuste_entrada' END
  WHEN _balcao IS NOT NULL THEN 'dispensacao_balcao'
  WHEN _tipo='dispensacao' OR _disp IS NOT NULL OR _destino='dispensacao' THEN 'dispensacao_prescricao'
  WHEN _origem='almoxarifado' THEN 'entrada_almoxarifado'
  WHEN _destino LIKE 'farmacia%' THEN 'outra_entrada'
  ELSE 'outra_saida' END $$;
REVOKE ALL ON FUNCTION public.farmacia__bi_classe(text,text,text,uuid,uuid) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.farmacia__bi_escopo(_ativa text,_farmacia text) RETURNS text[] LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.get_user_company_id(auth.uid()); a company_sectors;
BEGIN
 PERFORM public.farmacia_multi_exigir('farmacia_multi.bi.ver');
 SELECT * INTO a FROM company_sectors WHERE id=_ativa AND company_id=cid AND tipo='farmacia' AND is_active;
 IF NOT FOUND OR NOT public.farmacia_acesso(_ativa) THEN RAISE EXCEPTION 'Sem acesso a esta farmácia' USING ERRCODE='42501'; END IF;
 IF a.farmacia_subtipo='central' THEN
  IF coalesce(_farmacia,'') IN ('','todas') THEN RETURN ARRAY(SELECT id FROM company_sectors WHERE company_id=cid AND tipo='farmacia'); END IF;
  IF NOT EXISTS(SELECT 1 FROM company_sectors WHERE id=_farmacia AND company_id=cid AND tipo='farmacia') THEN RAISE EXCEPTION 'Sem acesso a esta farmácia' USING ERRCODE='42501'; END IF;
  RETURN ARRAY[_farmacia];
 END IF;
 IF coalesce(_farmacia,'') NOT IN ('','todas',_ativa) THEN RAISE EXCEPTION 'Sem acesso a esta farmácia' USING ERRCODE='42501'; END IF;
 RETURN ARRAY[_ativa];
END $$;
REVOKE ALL ON FUNCTION public.farmacia__bi_escopo(text,text) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.farmacia__bi_periodo(_de date,_ate date,OUT ini timestamptz,OUT fim timestamptz) LANGUAGE plpgsql STABLE SET search_path=public AS $$
BEGIN
 IF _de IS NULL OR _ate IS NULL OR _ate<_de THEN RAISE EXCEPTION 'Período inválido'; END IF;
 IF _ate-_de>366 THEN RAISE EXCEPTION 'Período máximo de 367 dias'; END IF;
 ini:=_de::timestamp AT TIME ZONE 'America/Sao_Paulo'; fim:=(_ate+1)::timestamp AT TIME ZONE 'America/Sao_Paulo';
END $$;
REVOKE ALL ON FUNCTION public.farmacia__bi_periodo(date,date) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.farmacia__bi_movs(_ids text[],_ini timestamptz,_fim timestamptz,_item uuid)
RETURNS TABLE(id uuid,created_at timestamptz,farmacia_id text,item_id uuid,classe text,sentido int,quantidade numeric,contraparte text,referencia text,saldo_antes numeric,saldo_depois numeric,ator uuid)
LANGUAGE sql STABLE SET search_path=public AS $$
 SELECT m.id,m.created_at,m.farmacia_id,m.item_id,c.classe,CASE WHEN c.classe IN ('transferencia_recebida','ajuste_entrada','entrada_almoxarifado','outra_entrada') THEN 1 ELSE -1 END,
  m.quantidade,m.farmacia_contraparte_id,m.farmacia_referencia,m.saldo_antes,m.saldo_depois,m.ator
 FROM almox_movimentos m CROSS JOIN LATERAL (SELECT public.farmacia__bi_classe(m.farmacia_tipo,m.origem,m.destino,m.dispensacao_id,m.farmacia_balcao_id) classe) c
 WHERE m.farmacia_id=ANY(_ids) AND m.created_at>=_ini AND m.created_at<_fim AND (_item IS NULL OR m.item_id=_item) $$;
REVOKE ALL ON FUNCTION public.farmacia__bi_movs(text[],timestamptz,timestamptz,uuid) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.farmacia_bi_opcoes(_ativa text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE ids text[]:=public.farmacia__bi_escopo(_ativa,NULL);
BEGIN
 RETURN jsonb_build_object(
  'central',(SELECT farmacia_subtipo='central' FROM company_sectors WHERE id=_ativa),
  'exportar',public.farmacia_multi_tem_permissao('farmacia_multi.bi.exportar'),
  'farmacias',coalesce((SELECT jsonb_agg(jsonb_build_object('id',s.id,'nome',s.name,'subtipo',s.farmacia_subtipo,'ativa',s.is_active) ORDER BY s.farmacia_subtipo,s.name) FROM company_sectors s WHERE s.id=ANY(ids)),'[]'),
  'itens',coalesce((SELECT jsonb_agg(jsonb_build_object('id',i.id,'nome',i.nome) ORDER BY i.nome) FROM almox_itens i WHERE i.company_id=public.get_user_company_id(auth.uid())
     AND (EXISTS(SELECT 1 FROM almox_saldos s WHERE s.item_id=i.id AND s.farmacia_id=ANY(ids)) OR EXISTS(SELECT 1 FROM almox_movimentos m WHERE m.item_id=i.id AND m.farmacia_id=ANY(ids)))),'[]'));
END $$;

CREATE FUNCTION public.farmacia_bi_resumo(_ativa text,_farmacia text,_de date,_ate date,_item uuid DEFAULT NULL,_tipo text DEFAULT NULL,_granularidade text DEFAULT 'dia') RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE ids text[]:=public.farmacia__bi_escopo(_ativa,_farmacia); p record; dias int:=_ate-_de+1; cid uuid:=public.get_user_company_id(auth.uid()); r jsonb; g text;
 central boolean:=(SELECT farmacia_subtipo='central' FROM company_sectors WHERE id=_ativa);
BEGIN
 SELECT * INTO p FROM public.farmacia__bi_periodo(_de,_ate);
 g:=CASE _granularidade WHEN 'semana' THEN 'week' WHEN 'mes' THEN 'month' ELSE 'day' END;
 WITH _bi_m AS MATERIALIZED (SELECT * FROM public.farmacia__bi_movs(ids,p.ini,p.fim,_item))
 SELECT jsonb_build_object(
  'cards',(SELECT jsonb_build_object(
     'entradas',coalesce(sum(quantidade) FILTER (WHERE sentido=1),0),
     'saidas',coalesce(sum(quantidade) FILTER (WHERE sentido=-1),0),
     'dispensacoes',count(*) FILTER (WHERE classe LIKE 'dispensacao%'),
     'dispensado_qtd',coalesce(sum(quantidade) FILTER (WHERE classe LIKE 'dispensacao%'),0),
     'transf_enviadas',coalesce(sum(quantidade) FILTER (WHERE classe='transferencia_enviada'),0),
     'transf_recebidas',coalesce(sum(quantidade) FILTER (WHERE classe='transferencia_recebida'),0),
     'ajustes',count(*) FILTER (WHERE classe LIKE 'ajuste%'),
     'estoque_baixo',(SELECT count(*) FROM farmacia_estoque_minimo e LEFT JOIN almox_saldos s ON s.farmacia_id=e.farmacia_id AND s.item_id=e.item_id WHERE e.company_id=cid AND e.farmacia_id=ANY(ids) AND e.minimo>0 AND (_item IS NULL OR e.item_id=_item) AND coalesce(s.quantidade,0)<e.minimo),
     'solicitacoes_pendentes',(SELECT count(*) FROM farmacia_solicitacoes s WHERE s.company_id=cid AND s.farmacia_id=ANY(ids) AND s.status='pendente'))
    FROM _bi_m WHERE _tipo IS NULL OR classe=_tipo),
  'serie',coalesce((SELECT jsonb_agg(jsonb_build_object('periodo',to_char(d,'YYYY-MM-DD'),'entradas',e,'saidas',s) ORDER BY d) FROM (
     SELECT date_trunc(g,created_at AT TIME ZONE 'America/Sao_Paulo') d,coalesce(sum(quantidade) FILTER (WHERE sentido=1),0) e,coalesce(sum(quantidade) FILTER (WHERE sentido=-1),0) s
     FROM _bi_m WHERE _tipo IS NULL OR classe=_tipo GROUP BY 1) x),'[]'),
  'mais_dispensados',coalesce((SELECT jsonb_agg(x ORDER BY x.quantidade DESC) FROM (SELECT i.nome,sum(m.quantidade) quantidade,count(*) vezes FROM _bi_m m JOIN almox_itens i ON i.id=m.item_id WHERE m.classe LIKE 'dispensacao%' GROUP BY i.nome ORDER BY 2 DESC LIMIT 10) x),'[]'),
  'mais_transferidos',coalesce((SELECT jsonb_agg(x ORDER BY x.quantidade DESC) FROM (SELECT i.nome,sum(m.quantidade) quantidade,count(*) vezes FROM _bi_m m JOIN almox_itens i ON i.id=m.item_id
     WHERE m.classe='transferencia_enviada' OR (m.classe='transferencia_recebida' AND NOT (m.contraparte=ANY(ids))) GROUP BY i.nome ORDER BY 2 DESC LIMIT 10) x),'[]'),
  'cobertura',coalesce((SELECT jsonb_agg(x ORDER BY x.dias NULLS LAST,x.item) FROM (
     SELECT f.name farmacia,i.nome item,coalesce(s.quantidade,0) saldo,coalesce(c.q,0) consumo,round(coalesce(c.q,0)/dias,2) media_dia,
       CASE WHEN coalesce(c.q,0)>0 THEN round(coalesce(s.quantidade,0)/(c.q/dias),1) END dias
     FROM (SELECT farmacia_id,item_id FROM almox_saldos WHERE farmacia_id=ANY(ids) AND (_item IS NULL OR item_id=_item) UNION SELECT farmacia_id,item_id FROM _bi_m) k
     JOIN company_sectors f ON f.id=k.farmacia_id JOIN almox_itens i ON i.id=k.item_id
     LEFT JOIN almox_saldos s ON s.farmacia_id=k.farmacia_id AND s.item_id=k.item_id
     LEFT JOIN (SELECT farmacia_id,item_id,sum(quantidade) q FROM _bi_m WHERE classe IN ('dispensacao_prescricao','dispensacao_balcao','transferencia_enviada') GROUP BY 1,2) c ON c.farmacia_id=k.farmacia_id AND c.item_id=k.item_id
     ORDER BY 6 NULLS LAST,2 LIMIT 200) x),'[]'),
  'por_unidade',CASE WHEN central THEN coalesce((SELECT jsonb_agg(x ORDER BY x.unidade) FROM (
     SELECT u.id,u.name unidade,
      coalesce((SELECT sum(quantidade) FROM _bi_m m WHERE m.farmacia_id=u.id AND m.classe='transferencia_recebida'),0) recebido,
      coalesce((SELECT sum(quantidade) FROM _bi_m m WHERE m.farmacia_id=u.id AND m.classe LIKE 'dispensacao%'),0) dispensado,
      coalesce((SELECT sum(quantidade) FROM almox_saldos s WHERE s.farmacia_id=u.id AND (_item IS NULL OR s.item_id=_item)),0) saldo,
      (SELECT count(*) FROM farmacia_estoque_minimo e LEFT JOIN almox_saldos s ON s.farmacia_id=e.farmacia_id AND s.item_id=e.item_id WHERE e.farmacia_id=u.id AND e.minimo>0 AND (_item IS NULL OR e.item_id=_item) AND coalesce(s.quantidade,0)<e.minimo) abaixo_minimo
     FROM company_sectors u WHERE u.id=ANY(ids) AND u.farmacia_subtipo='unidade') x),'[]') END,
  'solicitacoes',(SELECT jsonb_build_object(
     'total',count(*),'pendentes',count(*) FILTER (WHERE status='pendente'),'aprovadas',count(*) FILTER (WHERE status='aprovada'),
     'parciais',count(*) FILTER (WHERE status='aprovada_parcial'),'recusadas',count(*) FILTER (WHERE status='recusada'),'canceladas',count(*) FILTER (WHERE status='cancelada'),
     'pct_atendido',(SELECT round(100*sum(coalesce(i.quantidade_aprovada,0))/nullif(sum(i.quantidade),0),1) FROM farmacia_solicitacao_itens i JOIN farmacia_solicitacoes s2 ON s2.id=i.solicitacao_id
        WHERE s2.company_id=cid AND s2.farmacia_id=ANY(ids) AND s2.created_at>=p.ini AND s2.created_at<p.fim AND s2.status IN ('aprovada','aprovada_parcial','recusada') AND (_item IS NULL OR i.item_id=_item)),
     'tempo_medio_horas',round((extract(epoch FROM avg(decidido_em-created_at) FILTER (WHERE status IN ('aprovada','aprovada_parcial','recusada') AND decidido_em IS NOT NULL))/3600)::numeric,1))
    FROM farmacia_solicitacoes s WHERE s.company_id=cid AND s.farmacia_id=ANY(ids) AND s.created_at>=p.ini AND s.created_at<p.fim
     AND (_item IS NULL OR EXISTS(SELECT 1 FROM farmacia_solicitacao_itens i WHERE i.solicitacao_id=s.id AND i.item_id=_item))),
  'dias',dias) INTO r;
 RETURN r;
END $$;

CREATE FUNCTION public.farmacia_bi_movimentos(_ativa text,_farmacia text,_de date,_ate date,_item uuid DEFAULT NULL,_tipo text DEFAULT NULL,_limite int DEFAULT 50,_offset int DEFAULT 0,_exportar boolean DEFAULT false) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE ids text[]:=public.farmacia__bi_escopo(_ativa,_farmacia); p record; lim int;
BEGIN
 IF _exportar THEN PERFORM public.farmacia_multi_exigir('farmacia_multi.bi.exportar'); END IF;
 lim:=least(greatest(coalesce(_limite,50),1),CASE WHEN _exportar THEN 5000 ELSE 200 END);
 SELECT * INTO p FROM public.farmacia__bi_periodo(_de,_ate);
 RETURN jsonb_build_object(
  'total',(SELECT count(*) FROM public.farmacia__bi_movs(ids,p.ini,p.fim,_item) WHERE _tipo IS NULL OR classe=_tipo),
  'linhas',coalesce((SELECT jsonb_agg(x ORDER BY x.created_at DESC,x.id) FROM (
    SELECT m.id,m.created_at,f.name farmacia,i.nome item,m.classe,m.sentido,m.quantidade,cp.name contraparte,m.referencia,m.saldo_antes,m.saldo_depois,pr.full_name ator
    FROM public.farmacia__bi_movs(ids,p.ini,p.fim,_item) m JOIN company_sectors f ON f.id=m.farmacia_id JOIN almox_itens i ON i.id=m.item_id
    LEFT JOIN company_sectors cp ON cp.id=m.contraparte LEFT JOIN profiles pr ON pr.id=m.ator
    WHERE _tipo IS NULL OR m.classe=_tipo ORDER BY m.created_at DESC,m.id LIMIT lim OFFSET greatest(coalesce(_offset,0),0)) x),'[]'));
END $$;

-- Conciliação por farmácia+item: saldo final do período = saldo atual − (entradas − saídas) posteriores; inicial = final − (entradas − saídas) do período.
-- "confere" compara com o saldo_antes do(s) 1º(s) e o saldo_depois do(s) último(s) movimento(s) do período quando o movimento grava saldos.
CREATE FUNCTION public.farmacia_bi_conciliacao(_ativa text,_farmacia text,_de date,_ate date,_item uuid DEFAULT NULL,_limite int DEFAULT 50,_offset int DEFAULT 0) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE ids text[]:=public.farmacia__bi_escopo(_ativa,_farmacia); p record;
BEGIN
 SELECT * INTO p FROM public.farmacia__bi_periodo(_de,_ate);
 RETURN (WITH per AS (SELECT * FROM public.farmacia__bi_movs(ids,p.ini,p.fim,_item)),
  dep AS (SELECT farmacia_id,item_id,sum(sentido*quantidade) liq FROM public.farmacia__bi_movs(ids,p.fim,'infinity',_item) GROUP BY 1,2),
  k AS (SELECT farmacia_id,item_id FROM almox_saldos WHERE farmacia_id=ANY(ids) AND (_item IS NULL OR item_id=_item) UNION SELECT farmacia_id,item_id FROM per),
  l AS (SELECT f.name farmacia,i.nome item,
     coalesce(s.quantidade,0)-coalesce(d.liq,0) final,
     coalesce((SELECT sum(quantidade) FROM per WHERE per.farmacia_id=k.farmacia_id AND per.item_id=k.item_id AND sentido=1),0) entradas,
     coalesce((SELECT sum(quantidade) FROM per WHERE per.farmacia_id=k.farmacia_id AND per.item_id=k.item_id AND sentido=-1),0) saidas,
     (SELECT array_agg(saldo_antes) FROM per WHERE per.farmacia_id=k.farmacia_id AND per.item_id=k.item_id AND saldo_antes IS NOT NULL AND created_at=(SELECT min(created_at) FROM per p2 WHERE p2.farmacia_id=k.farmacia_id AND p2.item_id=k.item_id)) prim_antes,
     (SELECT array_agg(saldo_depois) FROM per WHERE per.farmacia_id=k.farmacia_id AND per.item_id=k.item_id AND saldo_depois IS NOT NULL AND created_at=(SELECT max(created_at) FROM per p2 WHERE p2.farmacia_id=k.farmacia_id AND p2.item_id=k.item_id)) ult_depois
    FROM k JOIN company_sectors f ON f.id=k.farmacia_id JOIN almox_itens i ON i.id=k.item_id
    LEFT JOIN almox_saldos s ON s.farmacia_id=k.farmacia_id AND s.item_id=k.item_id
    LEFT JOIN dep d ON d.farmacia_id=k.farmacia_id AND d.item_id=k.item_id),
  c AS (SELECT farmacia,item,final-entradas+saidas inicial,entradas,saidas,final,
     CASE WHEN prim_antes IS NULL AND ult_depois IS NULL THEN NULL ELSE (prim_antes IS NULL OR (final-entradas+saidas)=ANY(prim_antes)) AND (ult_depois IS NULL OR final=ANY(ult_depois)) END confere FROM l)
  SELECT jsonb_build_object('total',(SELECT count(*) FROM c),'divergentes',(SELECT count(*) FROM c WHERE confere=false),
   'linhas',coalesce((SELECT jsonb_agg(x) FROM (SELECT * FROM c ORDER BY confere NULLS LAST,farmacia,item LIMIT least(greatest(coalesce(_limite,50),1),500) OFFSET greatest(coalesce(_offset,0),0)) x),'[]')));
END $$;

DO $$ DECLARE f text; BEGIN FOREACH f IN ARRAY ARRAY['farmacia_bi_opcoes(text)','farmacia_bi_resumo(text,text,date,date,uuid,text,text)','farmacia_bi_movimentos(text,text,date,date,uuid,text,int,int,boolean)','farmacia_bi_conciliacao(text,text,date,date,uuid,int,int)'] LOOP
 EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC,anon',f); EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated,service_role',f); END LOOP; END $$;