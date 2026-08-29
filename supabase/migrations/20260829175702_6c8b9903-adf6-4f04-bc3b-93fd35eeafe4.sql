CREATE POLICY "admins read webhook events"
ON public.webhook_events
FOR SELECT
TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role));

GRANT SELECT ON public.webhook_events TO authenticated;