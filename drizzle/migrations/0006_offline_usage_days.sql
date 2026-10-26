CREATE TABLE public.offline_usage_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  usage_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, usage_date)
);
GRANT SELECT, INSERT ON public.offline_usage_days TO authenticated;
GRANT ALL ON public.offline_usage_days TO service_role;
ALTER TABLE public.offline_usage_days ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own usage read" ON public.offline_usage_days FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own usage insert" ON public.offline_usage_days FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND usage_date BETWEEN current_date - 400 AND current_date + 1);