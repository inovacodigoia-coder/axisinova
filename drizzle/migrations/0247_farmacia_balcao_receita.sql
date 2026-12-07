-- Etapa 3B: dispensação por receita no balcão das farmácias.
ALTER TABLE public.farmacia_medicamentos ADD COLUMN controlado boolean NOT NULL DEFAULT false, ADD COLUMN padronizado boolean NOT NULL DEFAULT true;
COMMENT ON COLUMN public.farmacia_medicamentos.controlado IS 'Controlado (Portaria 344): bloqueado no balcão até existir fluxo específico';
COMMENT ON COLUMN public.farmacia_medicamentos.padronizado IS 'Consta na REMUME da empresa';
ALTER TABLE public.almox_movimentos ADD COLUMN farmacia_balcao_id uuid;

INSERT INTO public.farmacia_funcoes(codigo,nome,acao,ordem) VALUES
 ('farmacia_multi.balcao.dispensar','Dispensar por receita (balcão)','create',22),
 ('farmacia_multi.balcao.configurar','Configurar retirada por receita','edit',23);

CREATE TABLE public.farmacia_balcao_config(
 company_id uuid PRIMARY KEY REFERENCES public.companies(id),
 documentos_obrigatorios text[] NOT NULL DEFAULT ARRAY['receita_legivel','documento_foto'],
 validade_dias integer NOT NULL DEFAULT 30 CHECK (validade_dias BETWEEN 1 AND 3650),
 validade_continuo_dias integer NOT NULL DEFAULT 180 CHECK (validade_continuo_dias BETWEEN 1 AND 3650),
 nao_padronizado text NOT NULL DEFAULT 'avisar' CHECK (nao_padronizado IN ('avisar','bloquear')),
 janela_repeticao_dias integer NOT NULL DEFAULT 30 CHECK (janela_repeticao_dias BETWEEN 0 AND 3650),
 alterado_por uuid, alterado_em timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.farmacia_balcao_config TO service_role;
ALTER TABLE public.farmacia_balcao_config ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.farmacia_balcao_retiradas(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 company_id uuid NOT NULL REFERENCES public.companies(id),
 farmacia_id text NOT NULL REFERENCES public.company_sectors(id),
 patient_id uuid NOT NULL REFERENCES public.patients(id),
 receita_tipo text NOT NULL CHECK (receita_tipo IN ('medica','odontologica')),
 receita_origem text NOT NULL CHECK (receita_origem IN ('sus','particular','convenio')),
 receita_emissao date NOT NULL,
 uso_continuo boolean NOT NULL DEFAULT false,
 prescritor_nome text NOT NULL,
 prescritor_conselho text NOT NULL CHECK (prescritor_conselho IN ('CRM','CRO')),
 prescritor_numero text NOT NULL,
 prescritor_uf text NOT NULL,
 terceiro boolean NOT NULL DEFAULT false,
 terceiro_nome text, terceiro_documento text,
 documentos_conferidos text[] NOT NULL DEFAULT '{}',
 ator uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.farmacia_balcao_retiradas TO authenticated;
GRANT ALL ON public.farmacia_balcao_retiradas TO service_role;
ALTER TABLE public.farmacia_balcao_retiradas ENABLE ROW LEVEL SECURITY;
CREATE INDEX farmacia_balcao_ret_farmacia ON public.farmacia_balcao_retiradas(farmacia_id,created_at DESC);
CREATE INDEX farmacia_balcao_ret_paciente ON public.farmacia_balcao_retiradas(patient_id,created_at DESC);
CREATE INDEX farmacia_balcao_ret_company ON public.farmacia_balcao_retiradas(company_id);

CREATE TABLE public.farmacia_balcao_itens(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 retirada_id uuid NOT NULL REFERENCES public.farmacia_balcao_retiradas(id),
 company_id uuid NOT NULL REFERENCES public.companies(id),
 medicamento_id uuid NOT NULL REFERENCES public.farmacia_medicamentos(id),
 nome text NOT NULL,
 quantidade_prescrita numeric NOT NULL CHECK (quantidade_prescrita>0),
 quantidade_dispensada numeric NOT NULL CHECK (quantidade_dispensada>0 AND quantidade_dispensada<=quantidade_prescrita),
 posologia text,
 saldo_antes numeric NOT NULL, saldo_depois numeric NOT NULL
);
GRANT SELECT ON public.farmacia_balcao_itens TO authenticated;
GRANT ALL ON public.farmacia_balcao_itens TO service_role;
ALTER TABLE public.farmacia_balcao_itens ENABLE ROW LEVEL SECURITY;
CREATE INDEX farmacia_balcao_itens_ret ON public.farmacia_balcao_itens(retirada_id);
CREATE INDEX farmacia_balcao_itens_med ON public.farmacia_balcao_itens(medicamento_id);
CREATE INDEX farmacia_balcao_itens_company ON public.farmacia_balcao_itens(company_id);

CREATE FUNCTION public.farmacia_balcao_imutavel() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN RAISE EXCEPTION 'Retirada por receita é imutável: corrija por ajuste de estoque com justificativa'; END $$;
REVOKE ALL ON FUNCTION public.farmacia_balcao_imutavel() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER farmacia_balcao_ret_imutavel BEFORE UPDATE OR DELETE ON public.farmacia_balcao_retiradas FOR EACH ROW EXECUTE FUNCTION public.farmacia_balcao_imutavel();
CREATE TRIGGER farmacia_balcao_itens_imutavel BEFORE UPDATE OR DELETE ON public.farmacia_balcao_itens FOR EACH ROW EXECUTE FUNCTION public.farmacia_balcao_imutavel();

-- Leitura: só da farmácia vinculada e com a função de balcão.
CREATE POLICY farmacia_balcao_ret_ler ON public.farmacia_balcao_retiradas FOR SELECT TO authenticated
 USING (company_id=(select public.get_user_company_id((select auth.uid()))) AND (select public.farmacia_multi_tem_permissao('farmacia_multi.balcao.dispensar')) AND public.farmacia_acesso(farmacia_id));
CREATE POLICY farmacia_balcao_itens_ler ON public.farmacia_balcao_itens FOR SELECT TO authenticated
 USING (retirada_id IN (SELECT r.id FROM public.farmacia_balcao_retiradas r));

CREATE FUNCTION public.farmacia__balcao_cfg(_company uuid) RETURNS public.farmacia_balcao_config LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT coalesce((SELECT c FROM farmacia_balcao_config c WHERE c.company_id=_company),
  ROW(_company,ARRAY['receita_legivel','documento_foto'],30,180,'avisar',30,NULL,now())::farmacia_balcao_config) $$;
REVOKE ALL ON FUNCTION public.farmacia__balcao_cfg(uuid) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.farmacia__balcao_exigir(_farmacia text) RETURNS public.company_sectors LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE f company_sectors;
BEGIN
 PERFORM public.farmacia_multi_exigir('farmacia_multi.balcao.dispensar');
 IF NOT public.farmacia_acesso(_farmacia) THEN RAISE EXCEPTION 'Sem acesso a esta farmácia' USING ERRCODE='42501'; END IF;
 SELECT * INTO f FROM company_sectors WHERE id=_farmacia AND tipo='farmacia' AND is_active AND company_id=public.get_user_company_id(auth.uid());
 IF NOT FOUND THEN RAISE EXCEPTION 'Farmácia inválida ou inativa' USING ERRCODE='42501'; END IF;
 RETURN f;
END $$;
REVOKE ALL ON FUNCTION public.farmacia__balcao_exigir(text) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.farmacia_balcao_config_obter() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE c farmacia_balcao_config;
BEGIN
 IF NOT (public.farmacia_multi_tem_permissao('farmacia_multi.balcao.dispensar') OR public.farmacia_multi_tem_permissao('farmacia_multi.balcao.configurar')) THEN RAISE EXCEPTION 'Função inativa ou sem permissão de multi-farmácia' USING ERRCODE='42501'; END IF;
 c:=public.farmacia__balcao_cfg(public.get_user_company_id(auth.uid()));
 RETURN jsonb_build_object('documentos_obrigatorios',to_jsonb(c.documentos_obrigatorios),'validade_dias',c.validade_dias,'validade_continuo_dias',c.validade_continuo_dias,'nao_padronizado',c.nao_padronizado,'janela_repeticao_dias',c.janela_repeticao_dias);
END $$;
REVOKE EXECUTE ON FUNCTION public.farmacia_balcao_config_obter() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_balcao_config_obter() TO authenticated,service_role;

CREATE FUNCTION public.farmacia_balcao_config_salvar(_dados jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.get_user_company_id(auth.uid()); docs text[];
BEGIN
 PERFORM public.farmacia_multi_exigir('farmacia_multi.balcao.configurar');
 SELECT coalesce(array_agg(DISTINCT d),'{}') INTO docs FROM jsonb_array_elements_text(coalesce(_dados->'documentos_obrigatorios','[]')) d;
 IF NOT docs <@ ARRAY['receita_legivel','documento_foto','sus_ou_cpf','comprovante_residencia'] THEN RAISE EXCEPTION 'Documento obrigatório inválido'; END IF;
 INSERT INTO farmacia_balcao_config(company_id,documentos_obrigatorios,validade_dias,validade_continuo_dias,nao_padronizado,janela_repeticao_dias,alterado_por,alterado_em)
 VALUES(cid,docs,(_dados->>'validade_dias')::int,(_dados->>'validade_continuo_dias')::int,_dados->>'nao_padronizado',(_dados->>'janela_repeticao_dias')::int,auth.uid(),now())
 ON CONFLICT(company_id) DO UPDATE SET documentos_obrigatorios=excluded.documentos_obrigatorios,validade_dias=excluded.validade_dias,validade_continuo_dias=excluded.validade_continuo_dias,nao_padronizado=excluded.nao_padronizado,janela_repeticao_dias=excluded.janela_repeticao_dias,alterado_por=excluded.alterado_por,alterado_em=now();
END $$;
REVOKE EXECUTE ON FUNCTION public.farmacia_balcao_config_salvar(jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_balcao_config_salvar(jsonb) TO authenticated,service_role;
CREATE TRIGGER farmacia_balcao_config_auditar AFTER INSERT OR UPDATE ON public.farmacia_balcao_config FOR EACH ROW EXECUTE FUNCTION public.apoio_auditar();

CREATE FUNCTION public.farmacia__sem_acento(_t text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT lower(translate(coalesce(_t,''),'ÁÀÂÃÄáàâãäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ','AAAAAaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn')) $$;
REVOKE ALL ON FUNCTION public.farmacia__sem_acento(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia__sem_acento(text) TO authenticated,service_role;

CREATE FUNCTION public.farmacia__cns(_p public.patients) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT (SELECT regexp_replace(e->>'nationalHealthCard','\D','','g') FROM jsonb_array_elements(CASE WHEN jsonb_typeof(_p.convenios)='array' THEN _p.convenios ELSE '[]'::jsonb END) e WHERE coalesce(e->>'nationalHealthCard','')<>'' LIMIT 1) $$;
REVOKE ALL ON FUNCTION public.farmacia__cns(public.patients) FROM PUBLIC,anon,authenticated;

-- Busca mínima (dados mascarados) só para quem dispensa no balcão.
CREATE FUNCTION public.farmacia_balcao_paciente_buscar(_farmacia text,_termo text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.get_user_company_id(auth.uid()); t text:=trim(coalesce(_termo,'')); dig text:=regexp_replace(coalesce(_termo,''),'\D','','g');
BEGIN
 PERFORM public.farmacia__balcao_exigir(_farmacia);
 IF length(t)<3 THEN RETURN '[]'::jsonb; END IF;
 RETURN coalesce((SELECT jsonb_agg(x ORDER BY x->>'nome') FROM (
  SELECT jsonb_build_object('id',p.id,'nome',p.name,'nascimento',p.birth_date,
   'cpf',CASE WHEN length(regexp_replace(coalesce(p.cpf,''),'\D','','g'))=11 THEN '***.'||substr(regexp_replace(p.cpf,'\D','','g'),4,3)||'.'||substr(regexp_replace(p.cpf,'\D','','g'),7,3)||'-**' END,
   'cns',CASE WHEN public.farmacia__cns(p) IS NOT NULL THEN '***'||right(public.farmacia__cns(p),4) END) x
  FROM patients p WHERE p.company_id=cid AND coalesce(p.status,'active')<>'inactive' AND (
   (length(dig)=11 AND regexp_replace(coalesce(p.cpf,''),'\D','','g')=dig) OR (length(dig)=15 AND public.farmacia__cns(p)=dig)
   OR (length(dig)<11 AND public.farmacia__sem_acento(p.name) LIKE '%'||public.farmacia__sem_acento(t)||'%'))
  ORDER BY p.name LIMIT 20) s),'[]'::jsonb);
END $$;
REVOKE EXECUTE ON FUNCTION public.farmacia_balcao_paciente_buscar(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_balcao_paciente_buscar(text,text) TO authenticated,service_role;

-- Cadastro rápido no cadastro de pacientes existente; CPF repetido na empresa é recusado.
CREATE FUNCTION public.farmacia_balcao_paciente_criar(_farmacia text,_dados jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid:=public.get_user_company_id(auth.uid()); v_cpf text:=nullif(regexp_replace(coalesce(_dados->>'cpf',''),'\D','','g'),''); v_cns text:=nullif(regexp_replace(coalesce(_dados->>'cns',''),'\D','','g'),''); nasc date; pid uuid;
BEGIN
 PERFORM public.farmacia__balcao_exigir(_farmacia);
 IF length(trim(coalesce(_dados->>'nome','')))<3 THEN RAISE EXCEPTION 'Informe o nome completo do paciente'; END IF;
 IF v_cpf IS NULL AND v_cns IS NULL THEN RAISE EXCEPTION 'Informe CPF ou Cartão SUS'; END IF;
 IF v_cpf IS NOT NULL AND length(v_cpf)<>11 THEN RAISE EXCEPTION 'CPF deve ter 11 dígitos'; END IF;
 IF v_cns IS NOT NULL AND length(v_cns)<>15 THEN RAISE EXCEPTION 'Cartão SUS deve ter 15 dígitos'; END IF;
 nasc:=nullif(_dados->>'nascimento','')::date;
 IF nasc IS NULL OR nasc>current_date THEN RAISE EXCEPTION 'Informe a data de nascimento'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('farmacia_balcao_pac_'||cid::text));
 IF v_cpf IS NOT NULL AND EXISTS(SELECT 1 FROM patients p WHERE p.company_id=cid AND regexp_replace(coalesce(p.cpf,''),'\D','','g')=v_cpf) THEN RAISE EXCEPTION 'CPF já cadastrado: busque o paciente pelo CPF' USING ERRCODE='23505'; END IF;
 IF v_cns IS NOT NULL AND EXISTS(SELECT 1 FROM patients p WHERE p.company_id=cid AND public.farmacia__cns(p)=v_cns) THEN RAISE EXCEPTION 'Cartão SUS já cadastrado: busque o paciente pelo Cartão SUS' USING ERRCODE='23505'; END IF;
 INSERT INTO patients(company_id,name,cpf,birth_date,phone,address_data,convenios,registered_by)
 VALUES(cid,trim(_dados->>'nome'),v_cpf,nasc,nullif(trim(coalesce(_dados->>'telefone','')),''),
  CASE WHEN coalesce(trim(_dados->>'municipio'),'')<>'' THEN jsonb_build_object('city',trim(_dados->>'municipio')) END,
  CASE WHEN v_cns IS NOT NULL THEN jsonb_build_array(jsonb_build_object('convenioId','sus','convenioName','SUS','cardNumber',v_cns,'isHolder',true,'nationalHealthCard',v_cns)) ELSE '[]'::jsonb END,auth.uid())
 RETURNING id INTO pid;
 RETURN pid;
END $$;
REVOKE EXECUTE ON FUNCTION public.farmacia_balcao_paciente_criar(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_balcao_paciente_criar(text,jsonb) TO authenticated,service_role;

-- Catálogo com saldo da própria farmácia e a última retirada do paciente (só em dias).
CREATE FUNCTION public.farmacia_balcao_catalogo(_farmacia text,_patient uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE f company_sectors; loc text; cid uuid:=public.get_user_company_id(auth.uid());
BEGIN
 f:=public.farmacia__balcao_exigir(_farmacia);
 loc:=CASE WHEN f.farmacia_subtipo='central' THEN 'farmacia' ELSE 'farmacia:'||f.id END;
 RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('id',m.id,'nome',m.nome,'apresentacao',m.apresentacao,'unidade',m.unidade,'controlado',m.controlado,'padronizado',m.padronizado,
   'saldo',coalesce((SELECT sum(s.quantidade) FROM almox_saldos s JOIN almox_itens a ON a.id=s.item_id AND a.company_id=s.company_id WHERE s.company_id=cid AND s.farmacia_id=f.id AND s.local=loc AND a.medicamento_id=m.id AND a.unidade=m.unidade AND a.ativo),0),
   'ultima_dias',(SELECT current_date-max(r.created_at)::date FROM farmacia_balcao_itens i JOIN farmacia_balcao_retiradas r ON r.id=i.retirada_id WHERE r.company_id=cid AND r.patient_id=_patient AND i.medicamento_id=m.id)) ORDER BY m.nome)
  FROM farmacia_medicamentos m WHERE m.company_id=cid AND m.ativo),'[]'::jsonb);
END $$;
REVOKE EXECUTE ON FUNCTION public.farmacia_balcao_catalogo(text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_balcao_catalogo(text,uuid) TO authenticated,service_role;

CREATE FUNCTION public.farmacia_balcao_registrar(_farmacia text,_dados jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE f company_sectors; loc text; cid uuid:=public.get_user_company_id(auth.uid()); c farmacia_balcao_config; rid uuid; emissao date; continuo boolean; validade int; docs text[]; it record; m farmacia_medicamentos; b record; restante numeric; baixar numeric; antes numeric; depois numeric; pnome text; ref text; terceiro boolean;
BEGIN
 f:=public.farmacia__balcao_exigir(_farmacia);
 loc:=CASE WHEN f.farmacia_subtipo='central' THEN 'farmacia' ELSE 'farmacia:'||f.id END;
 c:=public.farmacia__balcao_cfg(cid);
 SELECT name INTO pnome FROM patients WHERE id=(_dados->>'patient_id')::uuid AND company_id=cid;
 IF pnome IS NULL THEN RAISE EXCEPTION 'Paciente não encontrado'; END IF;
 IF coalesce(_dados->>'receita_tipo','') NOT IN ('medica','odontologica') THEN RAISE EXCEPTION 'Informe o tipo da receita'; END IF;
 IF coalesce(_dados->>'receita_origem','') NOT IN ('sus','particular','convenio') THEN RAISE EXCEPTION 'Informe a origem da receita'; END IF;
 IF coalesce(_dados->>'prescritor_conselho','') NOT IN ('CRM','CRO') THEN RAISE EXCEPTION 'Informe o conselho do prescritor (CRM ou CRO)'; END IF;
 IF length(trim(coalesce(_dados->>'prescritor_nome','')))<3 OR trim(coalesce(_dados->>'prescritor_numero',''))='' OR trim(coalesce(_dados->>'prescritor_uf','')) !~ '^[A-Za-z]{2}$' THEN RAISE EXCEPTION 'Informe nome, número e UF do prescritor'; END IF;
 emissao:=nullif(_dados->>'receita_emissao','')::date;
 IF emissao IS NULL OR emissao>current_date THEN RAISE EXCEPTION 'Data de emissão da receita inválida'; END IF;
 continuo:=coalesce((_dados->>'uso_continuo')::boolean,false);
 validade:=CASE WHEN continuo THEN c.validade_continuo_dias ELSE c.validade_dias END;
 IF current_date-emissao>validade THEN RAISE EXCEPTION 'Receita vencida: emitida há % dias, validade de % dias%',current_date-emissao,validade,CASE WHEN continuo THEN ' (uso contínuo)' ELSE '' END; END IF;
 terceiro:=coalesce((_dados->>'terceiro')::boolean,false);
 IF terceiro AND (length(trim(coalesce(_dados->>'terceiro_nome','')))<3 OR trim(coalesce(_dados->>'terceiro_documento',''))='') THEN RAISE EXCEPTION 'Informe nome e documento de quem está retirando'; END IF;
 SELECT coalesce(array_agg(DISTINCT d),'{}') INTO docs FROM jsonb_array_elements_text(coalesce(_dados->'documentos','[]')) d WHERE d IN ('receita_legivel','documento_foto','sus_ou_cpf','comprovante_residencia');
 IF NOT c.documentos_obrigatorios <@ docs THEN RAISE EXCEPTION 'Confira todos os documentos obrigatórios antes de finalizar'; END IF;
 IF jsonb_typeof(_dados->'itens')<>'array' OR jsonb_array_length(_dados->'itens')=0 THEN RAISE EXCEPTION 'Inclua ao menos um medicamento'; END IF;
 INSERT INTO farmacia_balcao_retiradas(company_id,farmacia_id,patient_id,receita_tipo,receita_origem,receita_emissao,uso_continuo,prescritor_nome,prescritor_conselho,prescritor_numero,prescritor_uf,terceiro,terceiro_nome,terceiro_documento,documentos_conferidos,ator)
 VALUES(cid,f.id,(_dados->>'patient_id')::uuid,_dados->>'receita_tipo',_dados->>'receita_origem',emissao,continuo,trim(_dados->>'prescritor_nome'),_dados->>'prescritor_conselho',trim(_dados->>'prescritor_numero'),upper(trim(_dados->>'prescritor_uf')),terceiro,
  CASE WHEN terceiro THEN trim(_dados->>'terceiro_nome') END,CASE WHEN terceiro THEN trim(_dados->>'terceiro_documento') END,docs,auth.uid()) RETURNING id INTO rid;
 ref:=left('Balcão · Receita '||(_dados->>'prescritor_conselho')||' '||trim(_dados->>'prescritor_numero')||'/'||upper(trim(_dados->>'prescritor_uf'))||' · '||trim(_dados->>'prescritor_nome')||' · '||pnome,300);
 FOR it IN SELECT (e->>'medicamento_id')::uuid mid, nullif(e->>'prescrita','')::numeric qp, nullif(e->>'dispensada','')::numeric qd, nullif(trim(coalesce(e->>'posologia','')),'') pos FROM jsonb_array_elements(_dados->'itens') e ORDER BY 1 LOOP
  SELECT * INTO m FROM farmacia_medicamentos WHERE id=it.mid AND company_id=cid AND ativo;
  IF NOT FOUND THEN RAISE EXCEPTION 'Medicamento indisponível'; END IF;
  IF m.controlado THEN RAISE EXCEPTION 'Dispensação de controlados exige fluxo específico, indisponível nesta versão'; END IF;
  IF NOT m.padronizado AND c.nao_padronizado='bloquear' THEN RAISE EXCEPTION '"%" não é padronizado (REMUME) e não pode ser dispensado no balcão',m.nome; END IF;
  IF it.qp IS NULL OR it.qp<=0 OR it.qd IS NULL OR it.qd<=0 THEN RAISE EXCEPTION 'Informe as quantidades prescrita e dispensada de %',m.nome; END IF;
  IF it.qd>it.qp THEN RAISE EXCEPTION 'Quantidade dispensada de % maior que a prescrita',m.nome; END IF;
  IF EXISTS(SELECT 1 FROM farmacia_balcao_itens WHERE retirada_id=rid AND medicamento_id=m.id) THEN RAISE EXCEPTION '% repetido na receita',m.nome; END IF;
  restante:=it.qd; antes:=NULL; depois:=NULL;
  FOR b IN SELECT s.id,s.quantidade,s.item_id FROM almox_saldos s JOIN almox_itens a ON a.id=s.item_id AND a.company_id=s.company_id WHERE s.company_id=cid AND s.farmacia_id=f.id AND s.local=loc AND a.medicamento_id=m.id AND a.unidade=m.unidade AND a.ativo ORDER BY s.item_id FOR UPDATE OF s LOOP
   antes:=coalesce(antes,0)+b.quantidade;
   baixar:=least(restante,b.quantidade);
   IF baixar>0 THEN
    UPDATE almox_saldos SET quantidade=quantidade-baixar WHERE id=b.id;
    INSERT INTO almox_movimentos(company_id,item_id,origem,destino,setor_id,quantidade,ator,farmacia_id,farmacia_tipo,saldo_antes,saldo_depois,farmacia_referencia,farmacia_balcao_id)
    VALUES(cid,b.item_id,loc,'dispensacao',f.id,baixar,auth.uid(),f.id,'dispensacao',b.quantidade,b.quantidade-baixar,ref,rid);
    restante:=restante-baixar;
   END IF;
  END LOOP;
  IF restante>0 THEN RAISE EXCEPTION 'Saldo insuficiente de % nesta farmácia: disponível %, solicitado %',m.nome,coalesce(antes,0),it.qd; END IF;
  INSERT INTO farmacia_balcao_itens(retirada_id,company_id,medicamento_id,nome,quantidade_prescrita,quantidade_dispensada,posologia,saldo_antes,saldo_depois)
  VALUES(rid,cid,m.id,m.nome||coalesce(' '||m.apresentacao,''),it.qp,it.qd,it.pos,antes,antes-it.qd);
 END LOOP;
 RETURN rid;
END $$;
REVOKE EXECUTE ON FUNCTION public.farmacia_balcao_registrar(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_balcao_registrar(text,jsonb) TO authenticated,service_role;

CREATE FUNCTION public.farmacia_balcao_comprovante(_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE r farmacia_balcao_retiradas; p patients; fnome text;
BEGIN
 SELECT * INTO r FROM farmacia_balcao_retiradas WHERE id=_id AND company_id=public.get_user_company_id(auth.uid());
 IF NOT FOUND THEN RAISE EXCEPTION 'Retirada não encontrada' USING ERRCODE='42501'; END IF;
 PERFORM public.farmacia__balcao_exigir(r.farmacia_id);
 SELECT * INTO p FROM patients WHERE id=r.patient_id;
 SELECT name INTO fnome FROM company_sectors WHERE id=r.farmacia_id;
 RETURN jsonb_build_object('id',r.id,'data',r.created_at,'farmacia',fnome,'paciente',p.name,'nascimento',p.birth_date,
  'cpf',CASE WHEN length(regexp_replace(coalesce(p.cpf,''),'\D','','g'))=11 THEN '***.'||substr(regexp_replace(p.cpf,'\D','','g'),4,3)||'.'||substr(regexp_replace(p.cpf,'\D','','g'),7,3)||'-**' END,
  'prescritor',r.prescritor_nome||' — '||r.prescritor_conselho||' '||r.prescritor_numero||'/'||r.prescritor_uf,'emissao',r.receita_emissao,'uso_continuo',r.uso_continuo,
  'terceiro',CASE WHEN r.terceiro THEN r.terceiro_nome||' (doc. '||r.terceiro_documento||')' END,
  'atendente',(SELECT full_name FROM profiles WHERE id=r.ator),
  'itens',(SELECT jsonb_agg(jsonb_build_object('nome',i.nome,'prescrita',i.quantidade_prescrita,'dispensada',i.quantidade_dispensada,'posologia',i.posologia) ORDER BY i.nome) FROM farmacia_balcao_itens i WHERE i.retirada_id=r.id));
END $$;
REVOKE EXECUTE ON FUNCTION public.farmacia_balcao_comprovante(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_balcao_comprovante(uuid) TO authenticated,service_role;

-- Catálogo: os novos campos são opcionais no salvar (mantidos quando não enviados).
CREATE OR REPLACE FUNCTION public.farmacia_medicamento_salvar(_id uuid, _dados jsonb)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE cid uuid := public.get_user_company_id(auth.uid()); m farmacia_medicamentos; novo numeric; rid uuid;
BEGIN
  IF cid IS NULL THEN RAISE EXCEPTION 'Sem login'; END IF;
  IF coalesce(trim(_dados->>'nome'),'') = '' THEN RAISE EXCEPTION 'Informe o nome'; END IF;
  novo := nullif(_dados->>'custo','')::numeric;
  IF novo IS NOT NULL AND novo < 0 THEN RAISE EXCEPTION 'Custo inválido'; END IF;
  IF _id IS NULL THEN
    IF NOT public.farmacia_tem_permissao('criar') THEN RAISE EXCEPTION 'Sem permissão para cadastrar medicamento'; END IF;
    PERFORM pg_advisory_xact_lock(hashtext('farmacia_med_' || cid::text));
    INSERT INTO farmacia_medicamentos(company_id, codigo, nome, principio_ativo, apresentacao, forma, unidade, custo, created_by, controlado, padronizado)
    VALUES (cid, coalesce((SELECT max(codigo) FROM farmacia_medicamentos WHERE company_id = cid),0)+1,
      trim(_dados->>'nome'), nullif(trim(_dados->>'principio_ativo'),''), nullif(trim(_dados->>'apresentacao'),''),
      nullif(trim(_dados->>'forma'),''), coalesce(nullif(trim(_dados->>'unidade'),''),'unidade'), novo, auth.uid(),
      coalesce((_dados->>'controlado')::boolean,false), coalesce((_dados->>'padronizado')::boolean,true))
    RETURNING id INTO rid;
    IF novo IS NOT NULL THEN
      INSERT INTO farmacia_medicamento_custos(company_id, medicamento_id, custo_anterior, custo_novo, alterado_por) VALUES (cid, rid, NULL, novo, auth.uid());
    END IF;
    RETURN rid;
  END IF;
  IF NOT public.farmacia_tem_permissao('editar') THEN RAISE EXCEPTION 'Sem permissão para editar medicamento'; END IF;
  SELECT * INTO m FROM farmacia_medicamentos WHERE id = _id AND company_id = cid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Medicamento não encontrado'; END IF;
  UPDATE farmacia_medicamentos SET nome = trim(_dados->>'nome'), principio_ativo = nullif(trim(_dados->>'principio_ativo'),''),
    apresentacao = nullif(trim(_dados->>'apresentacao'),''), forma = nullif(trim(_dados->>'forma'),''),
    unidade = coalesce(nullif(trim(_dados->>'unidade'),''),'unidade'), custo = novo,
    controlado = coalesce((_dados->>'controlado')::boolean, m.controlado), padronizado = coalesce((_dados->>'padronizado')::boolean, m.padronizado),
    updated_at = now() WHERE id = _id;
  IF m.custo IS DISTINCT FROM novo THEN
    INSERT INTO farmacia_medicamento_custos(company_id, medicamento_id, custo_anterior, custo_novo, alterado_por) VALUES (cid, _id, m.custo, novo, auth.uid());
  END IF;
  RETURN _id;
END $function$;