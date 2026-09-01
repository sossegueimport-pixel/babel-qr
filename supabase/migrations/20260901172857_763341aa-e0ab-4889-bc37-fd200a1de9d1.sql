ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS pix_payload text,
  ADD COLUMN IF NOT EXISTS pix_qr_code_image text,
  ADD COLUMN IF NOT EXISTS pix_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS payment_token_hash text,
  ADD COLUMN IF NOT EXISTS payment_token_hint text;

CREATE UNIQUE INDEX IF NOT EXISTS payments_payment_token_hash_unique
  ON public.payments(payment_token_hash)
  WHERE payment_token_hash IS NOT NULL;

CREATE TABLE public.payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  provider text NOT NULL,
  external_event_id text NOT NULL,
  event_type text NOT NULL,
  external_transaction_id text,
  amount_cents integer,
  currency text,
  payload_hash text,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  status text NOT NULL DEFAULT 'received',
  error_message text,
  correlation_id text,
  UNIQUE (provider, external_event_id)
);
GRANT SELECT ON public.payment_events TO authenticated;
GRANT ALL ON public.payment_events TO service_role;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own payment events" ON public.payment_events
FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1
    FROM public.payments p
    JOIN public.merchants m ON m.id = p.merchant_id
    WHERE p.id = payment_events.payment_id
      AND (m.owner_user_id = auth.uid() OR public.is_platform_admin(auth.uid()))
  )
);
CREATE INDEX payment_events_payment_idx ON public.payment_events(payment_id, received_at DESC);
CREATE INDEX payment_events_external_transaction_idx ON public.payment_events(provider, external_transaction_id)
  WHERE external_transaction_id IS NOT NULL;