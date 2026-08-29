ALTER TABLE public.plans
  ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'monthly',
  ADD COLUMN IF NOT EXISTS duration_hours integer;

INSERT INTO public.plans (code, name, kind, duration_hours, monthly_minutes, daily_minutes, max_session_minutes, max_concurrent_sessions, sort_order, active)
VALUES ('daily_pass', 'Passe Diário', 'pass', 24, 120, 120, 10, 1, -1, true)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.plan_prices (plan_id, country, currency, amount_cents, provider, active)
SELECT p.id, v.country, v.currency, v.amount_cents, v.provider, true
FROM public.plans p
CROSS JOIN (VALUES
  ('BR','BRL',500,'efi'),
  ('US','USD',199,'stripe'),
  ('GB','GBP',149,'stripe'),
  ('EU','EUR',179,'stripe')
) AS v(country, currency, amount_cents, provider)
WHERE p.code = 'daily_pass'
  AND NOT EXISTS (
    SELECT 1 FROM public.plan_prices pp WHERE pp.plan_id = p.id AND pp.country = v.country
  );

CREATE TABLE IF NOT EXISTS public.demo_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  host_token text NOT NULL,
  guest_token text NOT NULL,
  host_language text NOT NULL DEFAULT 'pt-BR',
  guest_language text NOT NULL DEFAULT 'en-US',
  client_hash text,
  sessions_used integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS demo_rooms_client_hash_idx ON public.demo_rooms (client_hash, created_at DESC);

GRANT ALL ON public.demo_rooms TO service_role;
ALTER TABLE public.demo_rooms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admins read demo rooms" ON public.demo_rooms
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role));

GRANT SELECT ON public.demo_rooms TO authenticated;

INSERT INTO public.admin_settings (key, value)
VALUES ('demo_limits', jsonb_build_object(
  'demo_enabled', true,
  'demo_max_session_minutes', 3,
  'demo_max_sessions_per_device', 2,
  'demo_max_sessions_per_ip', 4,
  'demo_max_minutes_per_day', 15,
  'demo_max_concurrent_sessions', 4
))
ON CONFLICT (key) DO NOTHING;