DROP POLICY "owners read own merchant" ON public.merchants;
DROP POLICY "owners update own merchant" ON public.merchants;
DROP POLICY "owners read own sessions" ON public.translation_sessions;
DROP POLICY "owners read own usage" ON public.usage_daily;

CREATE POLICY "owners read own merchant" ON public.merchants FOR SELECT TO authenticated USING (
  auth.uid() = owner_user_id
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
);
CREATE POLICY "owners update own merchant" ON public.merchants FOR UPDATE TO authenticated USING (
  auth.uid() = owner_user_id
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
) WITH CHECK (
  auth.uid() = owner_user_id
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
);
CREATE POLICY "owners read own sessions" ON public.translation_sessions FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
  OR EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = translation_sessions.merchant_id AND m.owner_user_id = auth.uid())
);
CREATE POLICY "owners read own usage" ON public.usage_daily FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
  OR EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = usage_daily.merchant_id AND m.owner_user_id = auth.uid())
);

DROP FUNCTION IF EXISTS public.has_role(uuid, public.app_role);