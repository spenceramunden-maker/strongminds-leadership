ALTER POLICY "task update" ON public.onboarding_tasks
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.families f WHERE f.id = onboarding_tasks.family_id AND f.owner_id = (select auth.uid()))
    OR EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = (select auth.uid()) AND r.role IN ('admin','staff'))
  );
ALTER POLICY "oreg update" ON public.orientation_registrations
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.families f WHERE f.id = orientation_registrations.family_id AND f.owner_id = (select auth.uid()))
    OR EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = (select auth.uid()) AND r.role IN ('admin','staff'))
  );
ALTER POLICY "handbook read" ON public.handbook_versions
  USING (
    EXISTS (SELECT 1 FROM public.families f WHERE f.owner_id = (select auth.uid()))
    OR EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = (select auth.uid()) AND r.role IN ('admin','staff'))
  );