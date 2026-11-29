ALTER TABLE public.triagem_modulo ADD COLUMN IF NOT EXISTS t05_ativo boolean NOT NULL DEFAULT false;
ALTER TABLE public.triagem_modulo ADD COLUMN IF NOT EXISTS painel_som boolean NOT NULL DEFAULT false;
UPDATE public.triagem_modulo SET t05_ativo = true WHERE company_id = '7858af33-878e-40c4-9305-e912cc6655c3';

CREATE OR REPLACE FUNCTION public.triagem_t05_ativo() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT auth.uid() IS NOT NULL AND coalesce((SELECT ativo AND t05_ativo FROM public.triagem_modulo WHERE company_id=public.get_user_company_id(auth.uid())),false) $$;
REVOKE EXECUTE ON FUNCTION public.triagem_t05_ativo() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.triagem_t05_ativo() TO authenticated;

CREATE OR REPLACE FUNCTION public.triagem_painel_som_definir(p_som boolean) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT public.triagem_t05_ativo() OR NOT public.is_company_manager(auth.uid()) THEN RAISE EXCEPTION 'Só o administrador pode mudar o som do painel' USING ERRCODE='42501'; END IF;
  UPDATE public.triagem_modulo SET painel_som = coalesce(p_som,false) WHERE company_id = public.get_user_company_id(auth.uid());
  RETURN coalesce(p_som,false);
END $$;
REVOKE EXECUTE ON FUNCTION public.triagem_painel_som_definir(boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.triagem_painel_som_definir(boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.triagem_painel(p_destino uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v_c uuid := public.get_user_company_id(auth.uid()); v_hoje timestamptz := date_trunc('day', now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo';
BEGIN
  IF auth.uid() IS NULL OR NOT public.triagem_t05_ativo() OR NOT public.triagem_tem_permissao('triagem.painel.ver') THEN
    RAISE EXCEPTION 'Sem acesso ao painel da triagem' USING ERRCODE='42501'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.origins WHERE id=p_destino AND company_id=v_c) THEN RAISE EXCEPTION 'Unidade não encontrada'; END IF;
  RETURN jsonb_build_object(
    'agora', now(),
    'som', coalesce((SELECT painel_som FROM public.triagem_modulo WHERE company_id=v_c),false),
    'transito', coalesce((SELECT jsonb_agg(jsonb_build_object('id',m.id,'numero',m.numero,'origem',og.name,'destino',dg.name,'rota',r.nome,
        'despachado_em',m.despachado_em,'transito_max_min',r.transito_max_min,'tubos',(SELECT count(*) FROM public.triagem_malote_tubo t WHERE t.malote_id=m.id AND t.ativo)) ORDER BY m.despachado_em)
      FROM public.triagem_malote m JOIN public.origins og ON og.id=m.origem_id JOIN public.origins dg ON dg.id=m.destino_id LEFT JOIN public.triagem_rota r ON r.id=m.rota_id
      WHERE m.company_id=v_c AND m.destino_id=p_destino AND m.status='em_transito'),'[]'::jsonb),
    'esperando', coalesce((SELECT jsonb_agg(x) FROM (
      SELECT DISTINCT ON (t.codigo_alfanumerico) jsonb_build_object('hash',t.codigo_alfanumerico,'codigo',t.codigo_amostra,'malote_id',m.id,'malote',m.numero,'origem',og.name,
        'paciente',t.dados->>'paciente','exames',t.dados->'exames','material',t.dados->>'material','coletado_em',t.coletado_em,'recebido_em',m.recebido_em,
        'condicao',c.nome,'urgente',coalesce(o.is_urgent,false)) x
      FROM public.triagem_malote_tubo t JOIN public.triagem_malote m ON m.id=t.malote_id JOIN public.origins og ON og.id=m.origem_id
      LEFT JOIN public.triagem_condicao_transporte c ON c.id=m.condicao_id LEFT JOIN public.attendance_orders o ON o.id=t.order_id
      WHERE t.company_id=v_c AND m.destino_id=p_destino AND t.status='recebido' AND m.status IN ('recebido','recebido_divergencia')
        AND NOT EXISTS (SELECT 1 FROM public.triagem_tubo tt WHERE tt.company_id=v_c AND tt.codigo_alfanumerico=t.codigo_alfanumerico)
      ORDER BY t.codigo_alfanumerico, m.recebido_em DESC LIMIT 2000) s),'[]'::jsonb),
    'faltantes', coalesce((SELECT jsonb_agg(jsonb_build_object('hash',t.codigo_alfanumerico,'malote',m.numero,'malote_id',m.id,'origem',og.name,'paciente',t.dados->>'paciente'))
      FROM public.triagem_malote_tubo t JOIN public.triagem_malote m ON m.id=t.malote_id JOIN public.origins og ON og.id=m.origem_id
      WHERE t.company_id=v_c AND m.destino_id=p_destino AND t.status='faltante' AND t.ativo AND m.recebido_em >= v_hoje),'[]'::jsonb),
    'hoje', (SELECT jsonb_build_object(
      'recebidos',(SELECT count(*) FROM public.triagem_malote_tubo t JOIN public.triagem_malote m ON m.id=t.malote_id WHERE t.company_id=v_c AND m.destino_id=p_destino AND t.status='recebido' AND m.recebido_em>=v_hoje),
      'triados',count(*) FILTER (WHERE tt.aliquota_mae_id IS NULL),
      'rejeitados',count(*) FILTER (WHERE tt.resultado='rejeitado' AND tt.aliquota_mae_id IS NULL),
      'ressalva',count(*) FILTER (WHERE tt.resultado='aceito_ressalva' AND tt.aliquota_mae_id IS NULL),
      'aliquotas',count(*) FILTER (WHERE tt.aliquota_mae_id IS NOT NULL),
      'temp_fora',(SELECT count(*) FROM public.triagem_malote m LEFT JOIN public.triagem_condicao_transporte c ON c.id=m.condicao_id
         WHERE m.company_id=v_c AND m.destino_id=p_destino AND m.recebido_em>=v_hoje
           AND (m.temp_saida_fora_faixa OR (m.temp_chegada IS NOT NULL AND ((c.temp_min IS NOT NULL AND m.temp_chegada<c.temp_min) OR (c.temp_max IS NOT NULL AND m.temp_chegada>c.temp_max))))))
      FROM public.triagem_tubo tt
      WHERE tt.company_id=v_c AND tt.triado_em>=v_hoje AND (tt.malote_tubo_id IS NULL OR EXISTS (SELECT 1 FROM public.triagem_malote_tubo t JOIN public.triagem_malote m ON m.id=t.malote_id WHERE t.id=tt.malote_tubo_id AND m.destino_id=p_destino))),
    'unidades', coalesce((SELECT jsonb_agg(jsonb_build_object('id',og.id,'nome',og.name,
        'recebidos',(SELECT count(*) FROM public.triagem_malote_tubo t JOIN public.triagem_malote m ON m.id=t.malote_id WHERE m.origem_id=og.id AND m.destino_id=p_destino AND t.status='recebido' AND m.recebido_em>=v_hoje),
        'em_malote',(SELECT array_agg(t.codigo_alfanumerico) FROM public.triagem_malote_tubo t JOIN public.triagem_malote m ON m.id=t.malote_id WHERE m.origem_id=og.id AND t.ativo AND t.incluido_em>=v_hoje - interval '3 days'),
        'pedidos',(SELECT coalesce(jsonb_agg(jsonb_build_object('protocolo',coalesce(o.order_number,o.protocol),'empresa_seq',o.empresa_seq,'lab_guides',o.lab_guides)),'[]'::jsonb)
           FROM public.attendance_orders o WHERE o.company_id=v_c AND o.origin_id=og.id AND o.created_at>=v_hoje AND o.status NOT IN ('deleted','cancelled'))) ORDER BY og.name)
      FROM public.origins og WHERE og.company_id=v_c AND og.laboratorio_destino_id=p_destino AND og.id<>p_destino),'[]'::jsonb)
  );
END $$;
REVOKE EXECUTE ON FUNCTION public.triagem_painel(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.triagem_painel(uuid) TO authenticated;