ALTER TABLE public.lab_settings ADD COLUMN IF NOT EXISTS hemo3p_sem_limites boolean NOT NULL DEFAULT false;
DO $$
DECLARE d text := pg_get_functiondef('public.hemo3p_estimar(uuid)'::regprocedure);
BEGIN
  d := replace(d, 'hemo3p_limite_mid lim_m', 'hemo3p_limite_mid lim_m, hemo3p_sem_limites sem_lim');
  d := replace(d, 'IF leuco >= cfg.lim_l THEN', 'IF NOT cfg.sem_lim AND leuco >= cfg.lim_l THEN');
  d := replace(d, 'IF mid >= cfg.lim_m THEN', 'IF NOT cfg.sem_lim AND mid >= cfg.lim_m THEN');
  IF (length(d) - length(replace(d, 'sem_lim', ''))) / 7 < 3 THEN RAISE EXCEPTION 'replace falhou'; END IF;
  EXECUTE d;
END $$;