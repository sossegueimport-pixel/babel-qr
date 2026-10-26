CREATE TABLE public.activity_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('demo_start','qr_session','pocket_turn','listing_click')),
  country text NOT NULL DEFAULT 'XX',
  from_language text,
  to_language text,
  merchant_id uuid,
  action text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.activity_events TO service_role;
ALTER TABLE public.activity_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin reads activity" ON public.activity_events FOR SELECT TO authenticated USING (public.is_platform_admin(auth.uid()));
GRANT SELECT ON public.activity_events TO authenticated;
CREATE INDEX activity_events_created_idx ON public.activity_events (created_at DESC);
COMMENT ON TABLE public.activity_events IS 'Métricas anônimas: só país ISO, idiomas e tipo. Nunca IP ou texto.';