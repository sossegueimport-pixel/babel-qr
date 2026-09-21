CREATE TYPE public.credit_transaction_type AS ENUM (
  'PURCHASE','REFERRAL_BONUS','PROMOTION_BONUS','MANUAL_GRANT','REFUND','ADJUSTMENT','USAGE','REVERSAL'
);

CREATE TABLE public.credit_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  merchant_id uuid REFERENCES public.merchants(id) ON DELETE SET NULL,
  grant_id uuid REFERENCES public.credit_grants(id) ON DELETE SET NULL,
  type public.credit_transaction_type NOT NULL,
  seconds integer NOT NULL,
  reference_type text,
  reference_id text,
  idempotency_key text NOT NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT credit_transactions_scope_required CHECK (user_id IS NOT NULL OR merchant_id IS NOT NULL),
  CONSTRAINT credit_transactions_seconds_sign CHECK (
    (type IN ('USAGE','REVERSAL','ADJUSTMENT') AND seconds <> 0)
    OR (type NOT IN ('USAGE','REVERSAL','ADJUSTMENT') AND seconds > 0)
  )
);

CREATE UNIQUE INDEX credit_transactions_idempotency_key_unique
  ON public.credit_transactions (idempotency_key);
CREATE INDEX credit_transactions_user_idx
  ON public.credit_transactions (user_id, created_at DESC);
CREATE INDEX credit_transactions_merchant_idx
  ON public.credit_transactions (merchant_id, created_at DESC);
CREATE INDEX credit_transactions_reference_idx
  ON public.credit_transactions (reference_type, reference_id);

GRANT SELECT ON public.credit_transactions TO authenticated;
GRANT ALL ON public.credit_transactions TO service_role;

ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner or merchant member reads credit transactions"
  ON public.credit_transactions
  FOR SELECT
  TO authenticated
  USING (
    (user_id IS NOT NULL AND user_id = auth.uid())
    OR (merchant_id IS NOT NULL AND public.is_merchant_member(auth.uid(), merchant_id))
    OR public.is_platform_admin(auth.uid())
  );