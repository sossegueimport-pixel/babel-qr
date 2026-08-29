-- ENUMS
CREATE TYPE public.merchant_role AS ENUM ('owner','admin','manager','attendant');
CREATE TYPE public.attendant_status AS ENUM ('ONLINE_AVAILABLE','PAUSED','BUSY','OFFLINE');
CREATE TYPE public.support_request_status AS ENUM ('WAITING','OFFERED','ACCEPTED','IN_SESSION','COMPLETED','CANCELLED','EXPIRED');

-- MERCHANT MEMBERS
CREATE TABLE public.merchant_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role public.merchant_role NOT NULL DEFAULT 'attendant',
  display_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (merchant_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.merchant_members TO authenticated;
GRANT ALL ON public.merchant_members TO service_role;
ALTER TABLE public.merchant_members ENABLE ROW LEVEL SECURITY;

-- Security definer helpers (avoid recursive RLS)
CREATE OR REPLACE FUNCTION public.is_platform_admin(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = _user_id AND ur.role = 'admin'::app_role)
$$;

CREATE OR REPLACE FUNCTION public.has_merchant_role(_user_id uuid, _merchant_id uuid, _roles public.merchant_role[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.merchant_members mm
    WHERE mm.user_id = _user_id AND mm.merchant_id = _merchant_id AND mm.role = ANY(_roles)
  ) OR EXISTS (
    SELECT 1 FROM public.merchants m
    WHERE m.id = _merchant_id AND m.owner_user_id = _user_id
  )
$$;

CREATE OR REPLACE FUNCTION public.is_merchant_member(_user_id uuid, _merchant_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_merchant_role(_user_id, _merchant_id, ARRAY['owner','admin','manager','attendant']::public.merchant_role[])
$$;

CREATE POLICY "members read own merchant team" ON public.merchant_members
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_merchant_member(auth.uid(), merchant_id) OR public.is_platform_admin(auth.uid()));
CREATE POLICY "managers insert team" ON public.merchant_members
  FOR INSERT TO authenticated
  WITH CHECK (public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[]) OR public.is_platform_admin(auth.uid()));
CREATE POLICY "managers update team" ON public.merchant_members
  FOR UPDATE TO authenticated
  USING (public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[]) OR public.is_platform_admin(auth.uid()))
  WITH CHECK (public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[]) OR public.is_platform_admin(auth.uid()));
CREATE POLICY "managers delete team" ON public.merchant_members
  FOR DELETE TO authenticated
  USING (public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin']::public.merchant_role[]) OR public.is_platform_admin(auth.uid()));

CREATE TRIGGER update_merchant_members_updated_at BEFORE UPDATE ON public.merchant_members
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- LOCATIONS
CREATE TABLE public.locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  name text NOT NULL,
  kind text NOT NULL DEFAULT 'general',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.locations TO authenticated;
GRANT SELECT ON public.locations TO anon;
GRANT ALL ON public.locations TO service_role;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public reads active locations" ON public.locations
  FOR SELECT TO anon, authenticated USING (active = true);
CREATE POLICY "team manages locations" ON public.locations
  FOR ALL TO authenticated
  USING (public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[]) OR public.is_platform_admin(auth.uid()))
  WITH CHECK (public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[]) OR public.is_platform_admin(auth.uid()));
CREATE TRIGGER update_locations_updated_at BEFORE UPDATE ON public.locations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- MEMBER INVITES
CREATE TABLE public.member_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  email text NOT NULL,
  display_name text NOT NULL DEFAULT '',
  role public.merchant_role NOT NULL DEFAULT 'attendant',
  department text,
  languages text[] NOT NULL DEFAULT ARRAY['pt-BR']::text[],
  token text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending',
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.member_invites TO authenticated;
GRANT ALL ON public.member_invites TO service_role;
ALTER TABLE public.member_invites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "team manages invites" ON public.member_invites
  FOR ALL TO authenticated
  USING (public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[]) OR public.is_platform_admin(auth.uid()))
  WITH CHECK (public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[]) OR public.is_platform_admin(auth.uid()));
CREATE TRIGGER update_member_invites_updated_at BEFORE UPDATE ON public.member_invites
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ATTENDANT PROFILES
CREATE TABLE public.attendant_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  display_name text NOT NULL DEFAULT '',
  department text,
  languages text[] NOT NULL DEFAULT ARRAY['pt-BR']::text[],
  location_ids uuid[] NOT NULL DEFAULT ARRAY[]::uuid[],
  status public.attendant_status NOT NULL DEFAULT 'OFFLINE',
  available_since timestamptz,
  active_sessions integer NOT NULL DEFAULT 0,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (merchant_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.attendant_profiles TO authenticated;
GRANT ALL ON public.attendant_profiles TO service_role;
ALTER TABLE public.attendant_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "team reads attendants" ON public.attendant_profiles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_merchant_member(auth.uid(), merchant_id) OR public.is_platform_admin(auth.uid()));
CREATE POLICY "managers insert attendants" ON public.attendant_profiles
  FOR INSERT TO authenticated
  WITH CHECK (public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[]) OR public.is_platform_admin(auth.uid()));
CREATE POLICY "attendant or manager updates profile" ON public.attendant_profiles
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[]) OR public.is_platform_admin(auth.uid()))
  WITH CHECK (user_id = auth.uid() OR public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[]) OR public.is_platform_admin(auth.uid()));
CREATE POLICY "managers delete attendants" ON public.attendant_profiles
  FOR DELETE TO authenticated
  USING (public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin']::public.merchant_role[]) OR public.is_platform_admin(auth.uid()));
CREATE TRIGGER update_attendant_profiles_updated_at BEFORE UPDATE ON public.attendant_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- SUPPORT REQUESTS
CREATE TABLE public.support_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  location_id uuid REFERENCES public.locations(id) ON DELETE SET NULL,
  qrcode_id uuid REFERENCES public.merchant_qrcodes(id) ON DELETE SET NULL,
  visitor_token text NOT NULL,
  visitor_language text NOT NULL,
  merchant_language text NOT NULL DEFAULT 'pt-BR',
  status public.support_request_status NOT NULL DEFAULT 'WAITING',
  offered_attendant_id uuid,
  offered_at timestamptz,
  offer_expires_at timestamptz,
  declined_attendants uuid[] NOT NULL DEFAULT ARRAY[]::uuid[],
  assigned_attendant_id uuid,
  accepted_at timestamptz,
  session_id uuid,
  host_token text,
  guest_token text,
  client_hash text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz
);
CREATE INDEX support_requests_merchant_status_idx ON public.support_requests (merchant_id, status);
CREATE INDEX support_requests_offer_idx ON public.support_requests (offered_attendant_id, status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.support_requests TO authenticated;
GRANT ALL ON public.support_requests TO service_role;
ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "team reads requests" ON public.support_requests
  FOR SELECT TO authenticated
  USING (public.is_merchant_member(auth.uid(), merchant_id) OR public.is_platform_admin(auth.uid()));
CREATE POLICY "team updates requests" ON public.support_requests
  FOR UPDATE TO authenticated
  USING (public.is_merchant_member(auth.uid(), merchant_id) OR public.is_platform_admin(auth.uid()))
  WITH CHECK (public.is_merchant_member(auth.uid(), merchant_id) OR public.is_platform_admin(auth.uid()));
CREATE TRIGGER update_support_requests_updated_at BEFORE UPDATE ON public.support_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- USAGE LEDGER
CREATE TABLE public.usage_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid REFERENCES public.merchants(id) ON DELETE SET NULL,
  session_id uuid,
  support_request_id uuid,
  plan_id uuid REFERENCES public.plans(id) ON DELETE SET NULL,
  country text NOT NULL DEFAULT 'BR',
  provider text NOT NULL DEFAULT 'azure',
  source_language text NOT NULL DEFAULT 'pt-BR',
  target_language text NOT NULL DEFAULT 'en-US',
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz NOT NULL DEFAULT now(),
  duration_seconds integer NOT NULL DEFAULT 0,
  estimated_cost_cents numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX usage_ledger_merchant_idx ON public.usage_ledger (merchant_id, created_at);
GRANT SELECT ON public.usage_ledger TO authenticated;
GRANT ALL ON public.usage_ledger TO service_role;
ALTER TABLE public.usage_ledger ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owners read own ledger" ON public.usage_ledger
  FOR SELECT TO authenticated
  USING (
    public.is_platform_admin(auth.uid())
    OR (merchant_id IS NOT NULL AND public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[]))
  );

-- PLATFORM COUNTRIES
CREATE TABLE public.platform_countries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  currency text NOT NULL,
  default_language text NOT NULL DEFAULT 'en-US',
  timezone text NOT NULL DEFAULT 'UTC',
  price_region text NOT NULL DEFAULT 'INTL',
  payment_provider text NOT NULL DEFAULT 'stripe',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.platform_countries TO anon, authenticated;
GRANT ALL ON public.platform_countries TO service_role;
ALTER TABLE public.platform_countries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public reads active countries" ON public.platform_countries
  FOR SELECT TO anon, authenticated USING (active = true);
CREATE TRIGGER update_platform_countries_updated_at BEFORE UPDATE ON public.platform_countries
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.platform_countries (code, name, currency, default_language, timezone, price_region, payment_provider) VALUES
  ('BR','Brasil','BRL','pt-BR','America/Sao_Paulo','BR','efi'),
  ('US','United States','USD','en-US','America/New_York','US','stripe'),
  ('PT','Portugal','EUR','pt-PT','Europe/Lisbon','EU','stripe'),
  ('ES','España','EUR','es-ES','Europe/Madrid','EU','stripe'),
  ('FR','France','EUR','fr-FR','Europe/Paris','EU','stripe'),
  ('GB','United Kingdom','GBP','en-GB','Europe/London','UK','stripe');

-- EXTENSIONS TO EXISTING TABLES
ALTER TABLE public.merchant_qrcodes
  ADD COLUMN location_id uuid REFERENCES public.locations(id) ON DELETE SET NULL,
  ADD COLUMN label text NOT NULL DEFAULT 'QR principal';

ALTER TABLE public.merchants
  ADD COLUMN legal_name text,
  ADD COLUMN trade_name text;

ALTER TABLE public.translation_sessions
  ADD COLUMN support_request_id uuid REFERENCES public.support_requests(id) ON DELETE SET NULL,
  ADD COLUMN attendant_user_id uuid;

-- TIMEOUT SETTINGS
INSERT INTO public.admin_settings (key, value) VALUES
  ('dispatch_timeouts', '{"queue_timeout_seconds":180,"offer_timeout_seconds":25,"session_timeout_minutes":15,"idle_timeout_seconds":90}'::jsonb)
ON CONFLICT (key) DO NOTHING;
