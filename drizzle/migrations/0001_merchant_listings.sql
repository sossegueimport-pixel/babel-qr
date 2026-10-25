CREATE TABLE public.merchant_listings (
  merchant_id uuid PRIMARY KEY REFERENCES public.merchants(id) ON DELETE CASCADE,
  published boolean NOT NULL DEFAULT false,
  display_name text NOT NULL DEFAULT '',
  segment text NOT NULL DEFAULT 'comercio',
  description text,
  country text NOT NULL DEFAULT 'BR',
  region text,
  city text NOT NULL DEFAULT '',
  neighborhood text,
  address text,
  lat double precision,
  lng double precision,
  phone text,
  whatsapp text,
  wechat text,
  website text,
  instagram text,
  languages text[] NOT NULL DEFAULT '{}',
  amenities text[] NOT NULL DEFAULT '{}',
  moderation_status text NOT NULL DEFAULT 'ok',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.merchant_listings TO anon;
GRANT SELECT, INSERT, UPDATE ON public.merchant_listings TO authenticated;
GRANT ALL ON public.merchant_listings TO service_role;
ALTER TABLE public.merchant_listings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads published listings" ON public.merchant_listings
  FOR SELECT TO anon, authenticated USING (published AND moderation_status = 'ok');
CREATE POLICY "Managers read own listing" ON public.merchant_listings
  FOR SELECT TO authenticated USING (public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::merchant_role[]) OR EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = merchant_id AND m.owner_user_id = auth.uid()) OR public.is_platform_admin(auth.uid()));
CREATE POLICY "Managers insert own listing" ON public.merchant_listings
  FOR INSERT TO authenticated WITH CHECK (moderation_status = 'ok' AND (public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::merchant_role[]) OR EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = merchant_id AND m.owner_user_id = auth.uid())));
CREATE POLICY "Managers update own listing" ON public.merchant_listings
  FOR UPDATE TO authenticated USING (public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::merchant_role[]) OR EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = merchant_id AND m.owner_user_id = auth.uid()));
CREATE OR REPLACE FUNCTION public.protect_listing_moderation() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.moderation_status IS DISTINCT FROM OLD.moderation_status AND NOT public.is_platform_admin(auth.uid()) AND auth.role() <> 'service_role' THEN
    NEW.moderation_status := OLD.moderation_status;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER merchant_listings_protect BEFORE UPDATE ON public.merchant_listings
  FOR EACH ROW EXECUTE FUNCTION public.protect_listing_moderation();
CREATE INDEX merchant_listings_city_idx ON public.merchant_listings (country, city) WHERE published;