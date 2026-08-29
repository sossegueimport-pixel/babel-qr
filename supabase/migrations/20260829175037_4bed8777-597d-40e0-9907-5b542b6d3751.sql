-- ============ MERCHANTS: campos globais ============
ALTER TABLE public.merchants
  ADD COLUMN IF NOT EXISTS country text NOT NULL DEFAULT 'BR',
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'BRL',
  ADD COLUMN IF NOT EXISTS locale text NOT NULL DEFAULT 'pt-BR',
  ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT 'America/Sao_Paulo',
  ADD COLUMN IF NOT EXISTS billing_status text NOT NULL DEFAULT 'trial',
  ADD COLUMN IF NOT EXISTS stripe_customer_id text,
  ADD COLUMN IF NOT EXISTS efi_customer_ref text,
  ADD COLUMN IF NOT EXISTS is_available boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_seen_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

DROP TRIGGER IF EXISTS update_merchants_updated_at ON public.merchants;
CREATE TRIGGER update_merchants_updated_at BEFORE UPDATE ON public.merchants
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ QR CODES ============
CREATE TABLE public.merchant_qrcodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  public_code text NOT NULL UNIQUE,
  headline text NOT NULL DEFAULT 'Fale conosco no seu idioma',
  subline text NOT NULL DEFAULT 'Scan - Speak - Listen',
  logo_url text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.merchant_qrcodes TO authenticated;
GRANT SELECT ON public.merchant_qrcodes TO anon;
GRANT ALL ON public.merchant_qrcodes TO service_role;
ALTER TABLE public.merchant_qrcodes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public reads active qrcodes" ON public.merchant_qrcodes
FOR SELECT TO anon, authenticated USING (active = true);
CREATE POLICY "owners read own qrcodes" ON public.merchant_qrcodes
FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = merchant_id AND m.owner_user_id = auth.uid()));
CREATE POLICY "owners insert own qrcodes" ON public.merchant_qrcodes
FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = merchant_id AND m.owner_user_id = auth.uid()));
CREATE POLICY "owners update own qrcodes" ON public.merchant_qrcodes
FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = merchant_id AND m.owner_user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = merchant_id AND m.owner_user_id = auth.uid()));
CREATE TRIGGER update_qrcodes_updated_at BEFORE UPDATE ON public.merchant_qrcodes
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX idx_qrcodes_merchant ON public.merchant_qrcodes(merchant_id);

-- ============ PLANS ============
CREATE TABLE public.plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  monthly_minutes integer NOT NULL DEFAULT 300,
  daily_minutes integer NOT NULL DEFAULT 60,
  max_session_minutes integer NOT NULL DEFAULT 10,
  max_concurrent_sessions integer NOT NULL DEFAULT 1,
  sort_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.plans TO anon, authenticated;
GRANT ALL ON public.plans TO service_role;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public reads active plans" ON public.plans
FOR SELECT TO anon, authenticated USING (active = true);
CREATE TRIGGER update_plans_updated_at BEFORE UPDATE ON public.plans
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.plan_prices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.plans(id) ON DELETE CASCADE,
  country text NOT NULL,
  currency text NOT NULL,
  amount_cents integer NOT NULL,
  provider text NOT NULL,
  stripe_price_id text,
  efi_configuration jsonb,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plan_id, country, currency)
);
GRANT SELECT ON public.plan_prices TO anon, authenticated;
GRANT ALL ON public.plan_prices TO service_role;
ALTER TABLE public.plan_prices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public reads active prices" ON public.plan_prices
FOR SELECT TO anon, authenticated USING (active = true);
CREATE TRIGGER update_plan_prices_updated_at BEFORE UPDATE ON public.plan_prices
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX idx_plan_prices_plan ON public.plan_prices(plan_id);

-- ============ SUBSCRIPTIONS ============
CREATE TABLE public.merchant_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.plans(id),
  provider text NOT NULL,
  currency text NOT NULL,
  amount_cents integer NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  external_subscription_id text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.merchant_subscriptions TO authenticated;
GRANT ALL ON public.merchant_subscriptions TO service_role;
ALTER TABLE public.merchant_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owners read own subscriptions" ON public.merchant_subscriptions
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = merchant_id AND m.owner_user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
);
CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON public.merchant_subscriptions
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX idx_subscriptions_merchant ON public.merchant_subscriptions(merchant_id);

-- ============ PAYMENTS ============
CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  subscription_id uuid REFERENCES public.merchant_subscriptions(id) ON DELETE SET NULL,
  provider text NOT NULL,
  kind text NOT NULL DEFAULT 'one_time',
  currency text NOT NULL,
  amount_cents integer NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  external_payment_id text,
  checkout_url text,
  paid_at timestamptz,
  correlation_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owners read own payments" ON public.payments
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = merchant_id AND m.owner_user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
);
CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON public.payments
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX idx_payments_merchant ON public.payments(merchant_id);
CREATE UNIQUE INDEX idx_payments_external ON public.payments(provider, external_payment_id) WHERE external_payment_id IS NOT NULL;

-- ============ USAGE EVENTS ============
CREATE TABLE public.usage_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid REFERENCES public.merchants(id) ON DELETE CASCADE,
  session_id uuid REFERENCES public.translation_sessions(id) ON DELETE SET NULL,
  started_at timestamptz NOT NULL,
  ended_at timestamptz NOT NULL DEFAULT now(),
  duration_seconds integer NOT NULL DEFAULT 0,
  billable_units numeric NOT NULL DEFAULT 0,
  source_language text NOT NULL,
  target_language text NOT NULL,
  provider text NOT NULL DEFAULT 'azure',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.usage_events TO authenticated;
GRANT ALL ON public.usage_events TO service_role;
ALTER TABLE public.usage_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owners read own usage events" ON public.usage_events
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = merchant_id AND m.owner_user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
);
CREATE INDEX idx_usage_events_merchant_date ON public.usage_events(merchant_id, created_at);

-- ============ WEBHOOK EVENTS ============
CREATE TABLE public.webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  external_event_id text NOT NULL,
  event_type text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  status text NOT NULL DEFAULT 'received',
  payload_hash text,
  error_message text,
  correlation_id text,
  UNIQUE (provider, external_event_id)
);
GRANT ALL ON public.webhook_events TO service_role;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

-- ============ AUDIT LOGS ============
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid,
  merchant_id uuid REFERENCES public.merchants(id) ON DELETE SET NULL,
  action text NOT NULL,
  correlation_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins read audit logs" ON public.audit_logs
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
);
CREATE INDEX idx_audit_logs_created ON public.audit_logs(created_at);

-- ============ ADMIN SETTINGS ============
CREATE TABLE public.admin_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.admin_settings TO authenticated;
GRANT ALL ON public.admin_settings TO service_role;
ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins read settings" ON public.admin_settings
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
);

INSERT INTO public.admin_settings (key, value) VALUES
  ('cost_estimates', '{"azure_cost_per_minute_usd":0.06,"stripe_fee_percent":2.9,"stripe_fee_fixed_usd":0.30,"efi_fee_percent":1.0}'::jsonb);

-- ============ SEED PLANOS ============
INSERT INTO public.plans (code, name, monthly_minutes, daily_minutes, max_session_minutes, max_concurrent_sessions, sort_order) VALUES
  ('basic', 'Basic', 300, 60, 10, 1, 1),
  ('pro', 'Professional', 2000, 300, 15, 3, 2),
  ('business', 'Business', 10000, 1200, 30, 10, 3);

INSERT INTO public.plan_prices (plan_id, country, currency, amount_cents, provider, active)
SELECT p.id, v.country, v.currency, v.amount, v.provider, true
FROM public.plans p
JOIN (VALUES
  ('basic','BR','BRL',990,'efi'),
  ('basic','US','USD',299,'stripe'),
  ('basic','EU','EUR',299,'stripe'),
  ('basic','GB','GBP',249,'stripe'),
  ('pro','BR','BRL',4990,'efi'),
  ('pro','US','USD',1499,'stripe'),
  ('pro','EU','EUR',1499,'stripe'),
  ('pro','GB','GBP',1299,'stripe'),
  ('business','BR','BRL',19900,'efi'),
  ('business','US','USD',4999,'stripe'),
  ('business','EU','EUR',4999,'stripe'),
  ('business','GB','GBP',4299,'stripe')
) AS v(code,country,currency,amount,provider) ON v.code = p.code;

-- QR permanente para merchants existentes
INSERT INTO public.merchant_qrcodes (merchant_id, public_code)
SELECT m.id, upper(substr(replace(gen_random_uuid()::text,'-',''),1,6))
FROM public.merchants m;