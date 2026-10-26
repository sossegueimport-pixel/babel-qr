CREATE TABLE public.offline_coverage_grants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  days integer NOT NULL CHECK (days > 0 AND days <= 45),
  source text NOT NULL CHECK (source IN ('package','referral','referral_welcome')),
  reference text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.offline_coverage_grants TO authenticated;
GRANT ALL ON public.offline_coverage_grants TO service_role;
ALTER TABLE public.offline_coverage_grants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads own offline coverage" ON public.offline_coverage_grants
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE INDEX offline_coverage_grants_user_idx ON public.offline_coverage_grants (user_id, created_at);