ALTER TABLE public.triagem_modulo ADD COLUMN IF NOT EXISTS t06_ativo boolean NOT NULL DEFAULT false;
ALTER TABLE public.triagem_modulo ADD COLUMN IF NOT EXISTS relatorio_config jsonb NOT NULL DEFAULT '{"tarde":"12:00","noite":"18:00","manha":"06:00","sem_malote_h":2,"nao_triado_h":2}'::jsonb;
UPDATE public.triagem_modulo SET t06_ativo = true WHERE company_id = '7858af33-878e-40c4-9305-e912cc6655c3';

CREATE OR REPLACE FUNCTION public.triagem_t06_ativo() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT auth.uid() IS NOT NULL AND coalesce((SELECT ativo AND t06_ativo FROM public.triagem_modulo WHERE company_id=public.get_user_company_id(auth.uid())),false) $$;
REVOKE EXECUTE ON FUNCTION public.triagem_t06_ativo() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.triagem_t06_ativo() TO authenticated;

CREATE OR REPLACE FUNCTION public.triagem_relatorio_config_definir(p_config jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v jsonb;
BEGIN
  IF NOT public.triagem_t06_ativo() OR NOT public.is_company_manager(auth.uid()) THEN RAISE EXCEPTION 'Só o administrador pode mudar a configuração dos relatórios' USING ERRCODE='42501'; END IF;
  IF coalesce(p_config->>'manha','') !~ '^\d{2}:\d{2}$' OR coalesce(p_config->>'tarde','') !~ '^\d{2}:\d{2}$' OR coalesce(p_config->>'noite','') !~ '^\d{2}:\d{2}$'
     OR NOT (p_config->>'manha' < p_config->>'tarde' AND p_config->>'tarde' < p_config->>'noite') THEN RAISE EXCEPTION 'Horários dos turnos inválidos'; END IF;
  IF coalesce((p_config->>'sem_malote_h')::numeric,0) <= 0 OR coalesce((p_config->>'nao_triado_h')::numeric,0) <= 0 THEN RAISE EXCEPTION 'Horas de pendência devem ser maiores que zero'; END IF;
  v := jsonb_build_object('manha',p_config->>'manha','tarde',p_config->>'tarde','noite',p_config->>'noite','sem_malote_h',(p_config->>'sem_malote_h')::numeric,'nao_triado_h',(p_config->>'nao_triado_h')::numeric);
  UPDATE public.triagem_modulo SET relatorio_config = v WHERE company_id = public.get_user_company_id(auth.uid());
  RETURN v;
END $$;
REVOKE EXECUTE ON FUNCTION public.triagem_relatorio_config_definir(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.triagem_relatorio_config_definir(jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.triagem_relatorio(p_de timestamptz, p_ate timestamptz) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v_c uuid := public.get_user_company_id(auth.uid());
BEGIN
  IF auth.uid() IS NULL OR NOT public.triagem_t06_ativo() OR NOT public.triagem_tem_permissao('triagem.relatorios.ver') THEN
    RAISE EXCEPTION 'Sem acesso aos relatórios da triagem' USING ERRCODE='42501'; END IF;
  IF p_de IS NULL OR p_ate IS NULL OR p_ate < p_de OR p_ate - p_de > interval '100 days' THEN RAISE EXCEPTION 'Escolha um período de até 100 dias'; END IF;
  RETURN jsonb_build_object(
    'agora', now(),
    'config', (SELECT relatorio_config FROM public.triagem_modulo WHERE company_id=v_c),
    'origens', coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'nome',name,'papel_laboratorio',papel_laboratorio,'destino_id',laboratorio_destino_id) ORDER BY name) FROM public.origins WHERE company_id=v_c),'[]'::jsonb),
    'rotas', coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'nome',nome,'transito_max_min',transito_max_min) ORDER BY nome) FROM public.triagem_rota WHERE company_id=v_c),'[]'::jsonb),
    'condicoes', coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'nome',nome,'temp_min',temp_min,'temp_max',temp_max)) FROM public.triagem_condicao_transporte WHERE company_id=v_c),'[]'::jsonb),
    'malotes', coalesce((SELECT jsonb_agg(jsonb_build_object('id',m.id,'numero',m.numero,'origem_id',m.origem_id,'destino_id',m.destino_id,'rota_id',m.rota_id,'condicao_id',m.condicao_id,
        'status',m.status,'transportador',m.transportador,'temp_saida',m.temp_saida,'temp_saida_fora_faixa',m.temp_saida_fora_faixa,'temp_chegada',m.temp_chegada,
        'lacre_chegada',m.lacre_chegada,'nao_conformidades',to_jsonb(m.nao_conformidades),'created_at',m.created_at,'fechado_em',m.fechado_em,'despachado_em',m.despachado_em,'recebido_em',m.recebido_em,'transito_min',m.transito_min))
      FROM public.triagem_malote m WHERE m.company_id=v_c AND m.status<>'cancelado' AND (m.created_at BETWEEN p_de AND p_ate OR m.despachado_em BETWEEN p_de AND p_ate OR m.recebido_em BETWEEN p_de AND p_ate OR m.status='em_transito')),'[]'::jsonb),
    'malote_tubos', coalesce((SELECT jsonb_agg(jsonb_build_object('id',t.id,'malote_id',t.malote_id,'hash',t.codigo_alfanumerico,'codigo',t.codigo_amostra,'status',t.status,
        'paciente',t.dados->>'paciente','exames',t.dados->'exames','material',t.dados->>'material','bancada',t.dados->>'bancada','coletado_em',t.coletado_em,'incluido_em',t.incluido_em,
        'recebido_em',t.recebido_em,'baixado_em',t.divergencia_baixada_em,'baixado_obs',t.divergencia_baixada_obs,'fora_do_malote',t.fora_do_malote))
      FROM public.triagem_malote_tubo t JOIN public.triagem_malote m ON m.id=t.malote_id
      WHERE t.company_id=v_c AND t.status<>'removido' AND m.status<>'cancelado' AND (t.incluido_em BETWEEN p_de AND p_ate OR m.recebido_em BETWEEN p_de AND p_ate OR m.status='em_transito' OR (t.status='recebido' AND NOT EXISTS (SELECT 1 FROM public.triagem_tubo tt WHERE tt.company_id=v_c AND tt.codigo_alfanumerico=t.codigo_alfanumerico)))),'[]'::jsonb),
    'triados', coalesce((SELECT jsonb_agg(jsonb_build_object('id',tt.id,'hash',tt.codigo_alfanumerico,'codigo',tt.codigo_amostra,'malote_tubo_id',tt.malote_tubo_id,'sem_transporte',tt.sem_transporte,
        'resultado',tt.resultado,'motivo',coalesce(mc.descricao,tt.motivo_texto),'categoria',tt.categoria_nc,'justificativa',tt.justificativa,'exame_ids',to_jsonb(tt.exame_ids),
        'estabilidade',tt.estabilidade,'triado_por',tt.triado_por_nome,'triado_em',tt.triado_em,'aliquota',tt.aliquota_mae_id IS NOT NULL,'origem_id',coalesce(tt.origem_id,o.origin_id),
        'coletor',tt.coletor,'recoleta_estado',tt.recoleta_estado,'recoletado_em',CASE WHEN tt.recoleta_estado='realizada' THEN tt.dados_tubo->>'coletadoEm' END,
        'desfeito',tt.desfeito_em IS NOT NULL,'material',tt.dados_tubo->>'material','exames',coalesce(tt.dados_tubo->'snapshot'->'exames',tt.dados_tubo->'exames'),
        'paciente',coalesce(tt.dados_tubo->>'paciente',o.patient_name),'coletado_em',tt.dados_tubo->>'coletadoEm'))
      FROM public.triagem_tubo tt LEFT JOIN public.lab_motivo_coleta mc ON mc.id=tt.motivo_id LEFT JOIN public.attendance_orders o ON o.id=tt.order_id
      WHERE tt.company_id=v_c AND (tt.triado_em BETWEEN p_de AND p_ate OR tt.recoleta_estado='pendente')),'[]'::jsonb),
    'pedidos_recentes', coalesce((SELECT jsonb_agg(jsonb_build_object('id',o.id,'origem_id',o.origin_id,'protocolo',coalesce(o.order_number,o.protocol),'empresa_seq',o.empresa_seq,'lab_guides',o.lab_guides,'paciente',o.patient_name))
      FROM public.attendance_orders o JOIN public.origins og ON og.id=o.origin_id
      WHERE o.company_id=v_c AND og.laboratorio_destino_id IS NOT NULL AND NOT coalesce(og.papel_laboratorio,false) AND o.created_at >= now()-interval '3 days' AND o.status NOT IN ('deleted','cancelled')),'[]'::jsonb),
    'em_malote_recentes', coalesce((SELECT jsonb_agg(t.codigo_alfanumerico) FROM public.triagem_malote_tubo t WHERE t.company_id=v_c AND t.ativo AND t.incluido_em >= now()-interval '4 days'),'[]'::jsonb)
  );
END $$;
REVOKE EXECUTE ON FUNCTION public.triagem_relatorio(timestamptz, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.triagem_relatorio(timestamptz, timestamptz) TO authenticated;