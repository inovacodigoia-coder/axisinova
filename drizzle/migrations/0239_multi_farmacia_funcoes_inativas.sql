CREATE TABLE public.farmacia_funcoes (
 codigo text PRIMARY KEY,
 nome text NOT NULL,
 acao text NOT NULL,
 ordem integer NOT NULL UNIQUE
);
GRANT SELECT ON public.farmacia_funcoes TO authenticated;
GRANT ALL ON public.farmacia_funcoes TO service_role;
ALTER TABLE public.farmacia_funcoes ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.farmacia_funcoes_empresa (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 company_id uuid NOT NULL REFERENCES public.companies(id),
 funcao_codigo text NOT NULL REFERENCES public.farmacia_funcoes(codigo),
 ativo boolean NOT NULL DEFAULT false,
 alterado_por uuid,
 alterado_em timestamptz NOT NULL DEFAULT now(),
 UNIQUE(company_id,funcao_codigo)
);
GRANT SELECT ON public.farmacia_funcoes_empresa TO authenticated;
GRANT ALL ON public.farmacia_funcoes_empresa TO service_role;
ALTER TABLE public.farmacia_funcoes_empresa ENABLE ROW LEVEL SECURITY;
CREATE INDEX farmacia_funcoes_empresa_codigo_idx ON public.farmacia_funcoes_empresa(funcao_codigo);

CREATE POLICY farmacia_funcoes_empresa_ler ON public.farmacia_funcoes_empresa FOR SELECT TO authenticated
 USING ((select private.is_super_admin()) OR (ativo AND company_id=(select public.get_user_company_id((select auth.uid())))));
CREATE POLICY farmacia_funcoes_ler ON public.farmacia_funcoes FOR SELECT TO authenticated
 USING ((select private.is_super_admin()) OR codigo IN (SELECT funcao_codigo FROM public.farmacia_funcoes_empresa WHERE ativo AND company_id=(select public.get_user_company_id((select auth.uid())))));

INSERT INTO public.farmacia_funcoes(codigo,nome,acao,ordem) VALUES
 ('farmacia_multi.farmacias.ver','Ver farmácias de Unidade','view',1),
 ('farmacia_multi.farmacias.criar','Criar farmácias de Unidade','create',2),
 ('farmacia_multi.farmacias.editar','Editar farmácias de Unidade','edit',3),
 ('farmacia_multi.farmacias.inativar','Inativar farmácias de Unidade','edit',4),
 ('farmacia_multi.usuarios.gerenciar','Gerenciar vínculos de usuários a farmácias','edit',5),
 ('farmacia_multi.estoque.ver','Ver estoque da própria farmácia','view',6),
 ('farmacia_multi.estoque.ajustar','Ajustar estoque com justificativa','edit',7),
 ('farmacia_multi.estoque.outras','Ver estoque de outras farmácias (Central)','view',8),
 ('farmacia_multi.catalogo.ver','Ver catálogo de materiais para solicitação (sem saldo da Central)','view',9),
 ('farmacia_multi.solicitacoes.criar','Criar solicitações à Central (UBS)','create',10),
 ('farmacia_multi.solicitacoes.ver','Ver solicitações à Central','view',11),
 ('farmacia_multi.solicitacoes.aprovar','Aprovar/atender solicitações das UBS (Central)','approve',12),
 ('farmacia_multi.solicitacoes.recusar','Recusar solicitações das UBS (Central)','approve',13),
 ('farmacia_multi.envio.criar','Criar envio direto da Central para UBS','create',14),
 ('farmacia_multi.movimentos.ver','Ver saídas e movimentações de estoque','view',15),
 ('farmacia_multi.movimentos.registrar','Registrar saídas e movimentações de estoque','create',16),
 ('farmacia_multi.alertas.ver','Ver alertas de estoque baixo','view',17),
 ('farmacia_multi.alertas.configurar','Configurar nível mínimo por item','edit',18),
 ('farmacia_multi.bi.ver','Ver BI da Farmácia','view',19),
 ('farmacia_multi.bi.exportar','Exportar BI da Farmácia','export',20),
 ('farmacia_multi.ativa.alternar','Usar troca de farmácia ativa','edit',21);

CREATE TRIGGER farmacia_funcoes_empresa_auditar AFTER INSERT OR UPDATE ON public.farmacia_funcoes_empresa FOR EACH ROW EXECUTE FUNCTION public.apoio_auditar();

CREATE FUNCTION public.farmacia_funcoes_listar(p_company uuid) RETURNS jsonb
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE gestor boolean;
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=auth.uid() AND is_active IS TRUE) THEN RAISE EXCEPTION 'Acesso negado' USING ERRCODE='42501'; END IF;
 gestor := private.is_super_admin();
 IF NOT gestor AND p_company IS DISTINCT FROM public.get_user_company_id(auth.uid()) THEN RAISE EXCEPTION 'Acesso negado' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.companies WHERE id=p_company) THEN RAISE EXCEPTION 'Empresa não encontrada' USING ERRCODE='22023'; END IF;
 RETURN jsonb_build_object('gerenciar',gestor,'funcoes',coalesce((SELECT jsonb_agg(jsonb_build_object('codigo',f.codigo,'nome',f.nome,'acao',f.acao,'ativo',coalesce(e.ativo,false)) ORDER BY f.ordem) FROM public.farmacia_funcoes f LEFT JOIN public.farmacia_funcoes_empresa e ON e.funcao_codigo=f.codigo AND e.company_id=p_company WHERE gestor OR e.ativo IS TRUE),'[]'::jsonb));
END $$;
REVOKE EXECUTE ON FUNCTION public.farmacia_funcoes_listar(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_funcoes_listar(uuid) TO authenticated,service_role;

CREATE FUNCTION public.farmacia_funcao_definir(p_company uuid,p_codigo text,p_ativo boolean) RETURNS void
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT private.is_super_admin() OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=auth.uid() AND is_active IS TRUE) THEN RAISE EXCEPTION 'Somente Super Admin' USING ERRCODE='42501'; END IF;
 IF p_ativo IS NULL OR NOT EXISTS(SELECT 1 FROM public.farmacia_funcoes WHERE codigo=p_codigo) OR NOT EXISTS(SELECT 1 FROM public.companies WHERE id=p_company) THEN RAISE EXCEPTION 'Empresa, função ou situação inválida' USING ERRCODE='22023'; END IF;
 INSERT INTO public.farmacia_funcoes_empresa(company_id,funcao_codigo,ativo,alterado_por) VALUES(p_company,p_codigo,p_ativo,auth.uid())
 ON CONFLICT(company_id,funcao_codigo) DO UPDATE SET ativo=excluded.ativo,alterado_por=excluded.alterado_por,alterado_em=now();
END $$;
REVOKE EXECUTE ON FUNCTION public.farmacia_funcao_definir(uuid,text,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_funcao_definir(uuid,text,boolean) TO authenticated,service_role;

CREATE FUNCTION public.farmacia_multi_tem_permissao(p_codigo text) RETURNS boolean
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT auth.uid() IS NOT NULL
 AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND p.is_active IS TRUE)
 AND EXISTS(SELECT 1 FROM public.farmacia_funcoes_empresa e WHERE e.company_id=public.get_user_company_id(auth.uid()) AND e.funcao_codigo=p_codigo AND e.ativo)
 AND EXISTS(SELECT 1 FROM public.sector_users su
 JOIN public.company_sectors cs ON cs.id=su.sector_id AND cs.company_id=su.company_id AND cs.is_active IS TRUE
 JOIN public.access_profiles ap ON ap.id=ANY(cs.allowed_profile_ids::text[]) AND ap.company_id=cs.company_id AND ap.is_active IS TRUE
 WHERE su.user_id=auth.uid() AND su.company_id=public.get_user_company_id(auth.uid()) AND coalesce(ap.permissions->'farmacia_multi','[]'::jsonb) ? p_codigo);
$$;
REVOKE EXECUTE ON FUNCTION public.farmacia_multi_tem_permissao(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_multi_tem_permissao(text) TO authenticated,service_role;

CREATE FUNCTION public.farmacia_multi_exigir(p_codigo text) RETURNS void
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.farmacia_multi_tem_permissao(p_codigo) THEN RAISE EXCEPTION 'Função inativa ou sem permissão de multi-farmácia' USING ERRCODE='42501'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.farmacia_multi_exigir(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.farmacia_multi_exigir(text) TO authenticated,service_role;
COMMENT ON FUNCTION public.farmacia_multi_exigir(text) IS 'Guarda obrigatória dos fluxos futuros da multi-farmácia; não substitui a checagem de farmácia/vínculo nem altera permissões legadas.';