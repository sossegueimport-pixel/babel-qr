CREATE TABLE public.emergency_profiles (
  user_id uuid PRIMARY KEY,
  enabled boolean NOT NULL DEFAULT false,
  public_token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(18), 'hex'),
  full_name text,
  native_language text NOT NULL DEFAULT 'pt-BR',
  blood_type text,
  allergies text,
  conditions text,
  medications text,
  contact_name text,
  contact_phone text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emergency_profiles TO authenticated;
GRANT ALL ON public.emergency_profiles TO service_role;
ALTER TABLE public.emergency_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads own emergency profile" ON public.emergency_profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Owner inserts own emergency profile" ON public.emergency_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owner updates own emergency profile" ON public.emergency_profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owner deletes own emergency profile" ON public.emergency_profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER emergency_profiles_updated_at BEFORE UPDATE ON public.emergency_profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();