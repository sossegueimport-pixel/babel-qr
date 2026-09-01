-- 1. Preferência de modo da conta única
CREATE TABLE public.account_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  current_mode text NOT NULL DEFAULT 'tourist',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.account_preferences TO authenticated;
GRANT ALL ON public.account_preferences TO service_role;
ALTER TABLE public.account_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own preferences" ON public.account_preferences
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE TRIGGER update_account_preferences_updated_at BEFORE UPDATE ON public.account_preferences
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2. Pedidos (ordem comercial idempotente)
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  merchant_id uuid REFERENCES public.merchants(id) ON DELETE SET NULL,
  mode text NOT NULL DEFAULT 'tourist',
  plan_id uuid REFERENCES public.plans(id),
  plan_code text NOT NULL,
  provider text NOT NULL,
  country text NOT NULL,
  currency text NOT NULL,
  amount_cents integer NOT NULL,
  minutes integer NOT NULL DEFAULT 0,
  validity_hours integer NOT NULL DEFAULT 24,
  offline_allowed boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'PENDING',
  correlation_id text NOT NULL UNIQUE,
  external_reference text,
  payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  paid_at timestamptz,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '2 hours'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orders_user_status_idx ON public.orders (user_id, status, created_at DESC);
CREATE INDEX orders_merchant_idx ON public.orders (merchant_id, created_at DESC);
GRANT SELECT ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or org orders" ON public.orders
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR (merchant_id IS NOT NULL AND public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin']::public.merchant_role[]))
    OR public.is_platform_admin(auth.uid())
  );
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.payments ADD COLUMN order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL;

-- 3. Créditos concedidos (minutos)
CREATE TABLE public.credit_grants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  merchant_id uuid REFERENCES public.merchants(id) ON DELETE SET NULL,
  order_id uuid UNIQUE REFERENCES public.orders(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'purchase',
  minutes integer NOT NULL,
  seconds_used integer NOT NULL DEFAULT 0,
  offline_allowed boolean NOT NULL DEFAULT false,
  valid_from timestamptz NOT NULL DEFAULT now(),
  valid_until timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX credit_grants_user_idx ON public.credit_grants (user_id, valid_until DESC);
CREATE INDEX credit_grants_merchant_idx ON public.credit_grants (merchant_id, valid_until DESC);
GRANT SELECT ON public.credit_grants TO authenticated;
GRANT ALL ON public.credit_grants TO service_role;
ALTER TABLE public.credit_grants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or org credits" ON public.credit_grants
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR (merchant_id IS NOT NULL AND public.is_merchant_member(auth.uid(), merchant_id))
    OR public.is_platform_admin(auth.uid())
  );
CREATE TRIGGER update_credit_grants_updated_at BEFORE UPDATE ON public.credit_grants
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 4. Consumo de créditos (debitado apenas pelo servidor)
CREATE TABLE public.credit_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grant_id uuid REFERENCES public.credit_grants(id) ON DELETE SET NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  merchant_id uuid REFERENCES public.merchants(id) ON DELETE SET NULL,
  session_id uuid REFERENCES public.translation_sessions(id) ON DELETE SET NULL,
  seconds integer NOT NULL,
  offline boolean NOT NULL DEFAULT false,
  correlation_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX credit_usage_session_unique ON public.credit_usage (session_id) WHERE session_id IS NOT NULL;
CREATE INDEX credit_usage_user_idx ON public.credit_usage (user_id, created_at DESC);
GRANT SELECT ON public.credit_usage TO authenticated;
GRANT ALL ON public.credit_usage TO service_role;
ALTER TABLE public.credit_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or org usage" ON public.credit_usage
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR (merchant_id IS NOT NULL AND public.is_merchant_member(auth.uid(), merchant_id))
    OR public.is_platform_admin(auth.uid())
  );