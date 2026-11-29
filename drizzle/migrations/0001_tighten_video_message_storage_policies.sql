DROP POLICY IF EXISTS "msg update" ON public.messages;
CREATE POLICY "msg update" ON public.messages FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.message_threads t JOIN public.families f ON f.id = t.family_id WHERE t.id = messages.thread_id AND f.owner_id = (select auth.uid())) OR (select public.is_smla_staff((select auth.uid()))))
WITH CHECK (EXISTS (SELECT 1 FROM public.message_threads t JOIN public.families f ON f.id = t.family_id WHERE t.id = messages.thread_id AND f.owner_id = (select auth.uid())) OR (select public.is_smla_staff((select auth.uid()))));

DROP POLICY IF EXISTS "thread update" ON public.message_threads;
CREATE POLICY "thread update" ON public.message_threads FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.families f WHERE f.id = message_threads.family_id AND f.owner_id = (select auth.uid())) OR (select public.is_smla_staff((select auth.uid()))))
WITH CHECK (EXISTS (SELECT 1 FROM public.families f WHERE f.id = message_threads.family_id AND f.owner_id = (select auth.uid())) OR (select public.is_smla_staff((select auth.uid()))));

DROP POLICY IF EXISTS "Families can view videos" ON public.videos;
CREATE POLICY "Families can view videos" ON public.videos FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.families f WHERE f.owner_id = (select auth.uid())) OR (select public.is_smla_staff((select auth.uid()))));

DROP POLICY IF EXISTS "Signed-in families can open family documents" ON storage.objects;
CREATE POLICY "Signed-in families can open family documents" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'family-documents' AND (EXISTS (SELECT 1 FROM public.families f WHERE f.owner_id = (select auth.uid())) OR (select public.is_smla_staff((select auth.uid())))));

DROP POLICY IF EXISTS "Signed-in families can stream arena videos" ON storage.objects;
CREATE POLICY "Signed-in families can stream arena videos" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'arena-videos' AND (EXISTS (SELECT 1 FROM public.families f WHERE f.owner_id = (select auth.uid())) OR (select public.is_smla_staff((select auth.uid())))));