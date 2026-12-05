DROP POLICY IF EXISTS "team updates requests" ON public.support_requests;
REVOKE UPDATE ON public.support_requests FROM authenticated;

DROP POLICY IF EXISTS "users read own translation sessions" ON public.translation_sessions;
CREATE POLICY "users read own translation sessions" ON public.translation_sessions
  FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR (auth.uid() = attendant_user_id AND merchant_id IS NOT NULL AND public.is_merchant_member(auth.uid(), merchant_id))
  );

DROP POLICY IF EXISTS "team manages invites" ON public.member_invites;
CREATE POLICY "team manages invites" ON public.member_invites
  FOR ALL TO authenticated
  USING (
    public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[])
    OR public.is_platform_admin(auth.uid())
  )
  WITH CHECK (
    public.is_platform_admin(auth.uid())
    OR (
      public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[])
      AND role <> 'owner'::public.merchant_role
      AND public.merchant_role_weight(role) <= public.actor_merchant_rank(merchant_id)
    )
  );