DROP POLICY IF EXISTS "owners read own payments" ON public.payments;
CREATE POLICY "owners read own payments"
ON public.payments
FOR SELECT
TO authenticated
USING (
  (merchant_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.merchants m
    WHERE m.id = payments.merchant_id AND m.owner_user_id = auth.uid()
  ))
  OR EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.payment_id = payments.id AND o.user_id = auth.uid()
  )
  OR public.is_platform_admin(auth.uid())
);