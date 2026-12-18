DROP POLICY IF EXISTS pricing_plans_public_read ON public.pricing_plans;

CREATE POLICY pricing_plans_public_read
  ON public.pricing_plans
  FOR SELECT
  TO anon
  USING (is_visible = true);

CREATE POLICY pricing_plans_authenticated_read
  ON public.pricing_plans
  FOR SELECT
  TO authenticated
  USING (
    is_visible = true
    OR (select private.is_super_admin())
  );