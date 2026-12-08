ALTER TABLE public.lab_settings ALTER COLUMN hemo3p_estimativa_ativa SET DEFAULT true;
ALTER TABLE public.lab_settings ALTER COLUMN hemo5p_regra_ativa SET DEFAULT true;

CREATE OR REPLACE FUNCTION public.hemograma_regras_empresa_nova() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.lab_settings (company_id, hemo3p_estimativa_ativa, hemo5p_regra_ativa)
  VALUES (NEW.id, true, true)
  ON CONFLICT (company_id) DO UPDATE SET hemo3p_estimativa_ativa = true, hemo5p_regra_ativa = true;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.hemograma_regras_empresa_nova() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS zz_hemograma_regras_empresa_nova ON public.companies;
CREATE TRIGGER zz_hemograma_regras_empresa_nova AFTER INSERT ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.hemograma_regras_empresa_nova();