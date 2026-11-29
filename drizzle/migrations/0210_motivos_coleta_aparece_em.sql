ALTER TABLE public.lab_motivo_coleta
  ADD COLUMN IF NOT EXISTS aparece_coleta boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS aparece_triagem boolean NOT NULL DEFAULT false;

UPDATE public.lab_motivo_coleta
SET
  aparece_coleta = tipo IN ('cancelar', 'adiar'),
  aparece_triagem = tipo IN ('rejeitar', 'ressalva')
WHERE NOT aparece_coleta AND NOT aparece_triagem;

ALTER TABLE public.lab_motivo_coleta
  ADD CONSTRAINT lab_motivo_coleta_aparece_obrigatorio
    CHECK (aparece_coleta OR aparece_triagem),
  ADD CONSTRAINT lab_motivo_coleta_ressalva_somente_triagem
    CHECK (tipo <> 'ressalva' OR (aparece_triagem AND NOT aparece_coleta));

CREATE OR REPLACE FUNCTION public.lab_motivo_coleta_valida()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF length(trim(NEW.descricao)) < 3 THEN RAISE EXCEPTION 'Descrição muito curta'; END IF;
  IF NEW.tipo IN ('rejeitar','ressalva') AND NEW.categoria IS NULL THEN RAISE EXCEPTION 'Informe a categoria do motivo'; END IF;
  IF NEW.tipo = 'ressalva' AND coalesce(trim(NEW.texto_ressalva),'') = '' THEN RAISE EXCEPTION 'Motivo de RESSALVA precisa do texto da ressalva no laudo'; END IF;
  IF NOT NEW.aparece_coleta AND NOT NEW.aparece_triagem THEN RAISE EXCEPTION 'Escolha ao menos uma tela em "Aparece em"'; END IF;
  IF NEW.tipo = 'ressalva' AND (NEW.aparece_coleta OR NOT NEW.aparece_triagem) THEN RAISE EXCEPTION 'Ressalva só pode ser usada na Triagem Lab'; END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.triagem__semear(_company uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.triagem_condicao_transporte (company_id, nome, temp_min, temp_max, cor, icone, ordem) VALUES
    (_company, 'Ambiente', 15, 25, '#F59E0B', 'sun', 1),
    (_company, 'Refrigerado', 2, 8, '#0EA5E9', 'snowflake', 2),
    (_company, 'Congelado', NULL, -20, '#6366F1', 'snowflake', 3)
  ON CONFLICT (company_id, nome) DO NOTHING;
  INSERT INTO public.lab_motivo_coleta
    (company_id, tipo, descricao, categoria, gera_recoleta, texto_ressalva, exige_justificativa, ordem, aparece_coleta, aparece_triagem)
  VALUES
    (_company,'cancelar','Jejum inadequado',NULL,false,NULL,false,1,true,false),
    (_company,'adiar','Insumo indisponível',NULL,false,NULL,false,2,true,false),
    (_company,'rejeitar','Amostra hemolisada','hemolise',true,NULL,false,10,false,true),
    (_company,'rejeitar','Amostra coagulada','coagulo',true,NULL,false,11,false,true),
    (_company,'rejeitar','Volume insuficiente','volume',true,NULL,false,12,false,true),
    (_company,'rejeitar','Sem identificação / identificação ilegível','identificacao',true,NULL,false,13,false,true),
    (_company,'rejeitar','Identificação divergente do pedido','identificacao',true,NULL,false,14,false,true),
    (_company,'rejeitar','Tubo ou material inadequado','tubo_errado',true,NULL,false,15,false,true),
    (_company,'rejeitar','Vazamento / tubo quebrado','vazamento',true,NULL,false,16,false,true),
    (_company,'rejeitar','Temperatura de transporte fora da faixa','temperatura',true,NULL,false,17,false,true),
    (_company,'rejeitar','Estabilidade vencida','estabilidade',true,NULL,false,18,false,true),
    (_company,'ressalva','Hemólise leve','hemolise',false,'Amostra levemente hemolisada; o resultado pode estar alterado.',true,20,false,true),
    (_company,'ressalva','Lipemia','lipemia',false,'Amostra lipêmica; o resultado pode estar alterado.',true,21,false,true),
    (_company,'ressalva','Icterícia','ictericia',false,'Amostra ictérica; o resultado pode estar alterado.',true,22,false,true),
    (_company,'ressalva','Temperatura fora da faixa em amostra insubstituível','temperatura',false,'Amostra transportada fora da temperatura recomendada; analisada por ser insubstituível. Interpretar com cautela.',true,23,false,true),
    (_company,'ressalva','Estabilidade vencida em amostra insubstituível','estabilidade',false,'Amostra analisada após o prazo de estabilidade por ser insubstituível. Interpretar com cautela.',true,24,false,true)
  ON CONFLICT (company_id, tipo, descricao) DO NOTHING;
END $$;

REVOKE ALL ON FUNCTION public.triagem__semear(uuid) FROM PUBLIC, anon, authenticated;