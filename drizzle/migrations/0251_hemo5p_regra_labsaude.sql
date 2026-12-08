ALTER TABLE public.lab_settings ADD COLUMN IF NOT EXISTS hemo5p_regra_ativa boolean NOT NULL DEFAULT false;
INSERT INTO public.lab_settings (company_id, hemo3p_estimativa_ativa, hemo5p_regra_ativa)
SELECT '7858af33-878e-40c4-9305-e912cc6655c3', true, true
WHERE NOT EXISTS (SELECT 1 FROM public.lab_settings WHERE company_id = '7858af33-878e-40c4-9305-e912cc6655c3');
UPDATE public.lab_settings SET hemo3p_estimativa_ativa = true, hemo5p_regra_ativa = true
 WHERE company_id = '7858af33-878e-40c4-9305-e912cc6655c3';