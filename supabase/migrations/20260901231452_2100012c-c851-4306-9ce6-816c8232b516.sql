CREATE POLICY "users read own translation sessions" ON public.translation_sessions
FOR SELECT TO authenticated USING (
  auth.uid() = user_id OR auth.uid() = attendant_user_id
);