CREATE FUNCTION public.farmacia_solicitacoes_listar(_farmacia text,_status text DEFAULT NULL,_urgencia text DEFAULT NULL,_unidade text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.get_user_company_id(auth.uid()); f company_sectors;
BEGIN
 SELECT * INTO f FROM company_sectors WHERE id=_farmacia AND company_id=cid AND tipo='farmacia' AND is_active;
 IF NOT FOUND OR NOT public.farmacia_acesso(_farmacia) THEN RAISE EXCEPTION 'Sem acesso a esta farmácia' USING ERRCODE='42501'; END IF;
 IF f.farmacia_subtipo='central' THEN
  IF NOT (public.farmacia_multi_tem_permissao('farmacia_multi.solicitacoes.ver') OR public.farmacia_multi_tem_permissao('farmacia_multi.solicitacoes.aprovar') OR public.farmacia_multi_tem_permissao('farmacia_multi.solicitacoes.recusar')) THEN RAISE EXCEPTION 'Função inativa ou sem permissão de multi-farmácia' USING ERRCODE='42501'; END IF;
 ELSE
  PERFORM public.farmacia_multi_exigir('farmacia_multi.solicitacoes.ver');
 END IF;
 RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('id',s.id,'farmacia_id',s.farmacia_id,'urgencia',s.urgencia,'observacao',s.observacao,'status',s.status,'created_at',s.created_at,'motivo',s.motivo,
   'farmacia_solicitacao_itens',coalesce((SELECT jsonb_agg(jsonb_build_object('id',i.id,'item_id',i.item_id,'quantidade',i.quantidade,'quantidade_aprovada',i.quantidade_aprovada,'almox_itens',jsonb_build_object('nome',a.nome,'unidade',a.unidade)) ORDER BY a.nome) FROM farmacia_solicitacao_itens i LEFT JOIN almox_itens a ON a.id=i.item_id WHERE i.solicitacao_id=s.id),'[]'::jsonb)) ORDER BY s.created_at DESC,s.id)
  FROM farmacia_solicitacoes s WHERE s.company_id=cid
   AND (CASE WHEN f.farmacia_subtipo='central' THEN (_unidade IS NULL OR s.farmacia_id=_unidade) ELSE s.farmacia_id=f.id END)
   AND (_status IS NULL OR s.status=_status) AND (_urgencia IS NULL OR s.urgencia=_urgencia)),'[]'::jsonb);
END $$;
REVOKE ALL ON FUNCTION public.farmacia_solicitacoes_listar(text,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_solicitacoes_listar(text,text,text,text) TO authenticated,service_role;
DROP POLICY farmacia_solicitacoes_ler ON public.farmacia_solicitacoes;
DROP POLICY farmacia_solicitacao_itens_ler ON public.farmacia_solicitacao_itens;
COMMENT ON TABLE public.farmacia_solicitacoes IS 'Leitura só via farmacia_solicitacoes_listar (escopo pelo tipo da farmácia ativa).';