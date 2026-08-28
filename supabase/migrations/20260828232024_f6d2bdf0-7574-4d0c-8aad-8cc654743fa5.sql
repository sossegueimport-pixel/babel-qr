CREATE TYPE public.app_role AS ENUM ('admin', 'merchant');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE TABLE public.merchants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  category text NOT NULL DEFAULT 'restaurante',
  native_language text NOT NULL DEFAULT 'pt-BR',
  available_languages text[] NOT NULL DEFAULT ARRAY['en-US','es-ES'],
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.merchants TO anon;
GRANT SELECT, INSERT, UPDATE ON public.merchants TO authenticated;
GRANT ALL ON public.merchants TO service_role;
ALTER TABLE public.merchants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public reads active merchants" ON public.merchants FOR SELECT TO anon, authenticated USING (active = true);
CREATE POLICY "owners read own merchant" ON public.merchants FOR SELECT TO authenticated USING (auth.uid() = owner_user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "owners create merchant" ON public.merchants FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_user_id);
CREATE POLICY "owners update own merchant" ON public.merchants FOR UPDATE TO authenticated USING (auth.uid() = owner_user_id OR public.has_role(auth.uid(), 'admin')) WITH CHECK (auth.uid() = owner_user_id OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.translation_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid REFERENCES public.merchants(id) ON DELETE SET NULL,
  public_room_id uuid NOT NULL DEFAULT gen_random_uuid(),
  source_language text NOT NULL DEFAULT 'pt-BR',
  target_language text NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  last_heartbeat_at timestamptz NOT NULL DEFAULT now(),
  duration_seconds integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active',
  client_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_sessions_merchant ON public.translation_sessions(merchant_id, started_at DESC);
CREATE INDEX idx_sessions_status ON public.translation_sessions(status);
GRANT SELECT ON public.translation_sessions TO authenticated;
GRANT ALL ON public.translation_sessions TO service_role;
ALTER TABLE public.translation_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owners read own sessions" ON public.translation_sessions FOR SELECT TO authenticated USING (
  public.has_role(auth.uid(), 'admin')
  OR EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = translation_sessions.merchant_id AND m.owner_user_id = auth.uid())
);

CREATE TABLE public.usage_daily (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid REFERENCES public.merchants(id) ON DELETE CASCADE,
  date date NOT NULL DEFAULT (now() AT TIME ZONE 'utc')::date,
  session_count integer NOT NULL DEFAULT 0,
  duration_seconds integer NOT NULL DEFAULT 0,
  UNIQUE (merchant_id, date)
);
GRANT SELECT ON public.usage_daily TO authenticated;
GRANT ALL ON public.usage_daily TO service_role;
ALTER TABLE public.usage_daily ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owners read own usage" ON public.usage_daily FOR SELECT TO authenticated USING (
  public.has_role(auth.uid(), 'admin')
  OR EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = usage_daily.merchant_id AND m.owner_user_id = auth.uid())
);

INSERT INTO public.merchants (name, slug, category, native_language, available_languages)
VALUES ('Restaurante Brasil', 'restaurante-brasil', 'restaurante', 'pt-BR', ARRAY['en-US','es-ES']);