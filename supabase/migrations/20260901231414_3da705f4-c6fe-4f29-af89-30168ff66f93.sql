ALTER TABLE public.translation_sessions
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_translation_sessions_user ON public.translation_sessions(user_id, started_at DESC);

INSERT INTO public.admin_settings (key, value)
VALUES ('feature_flags', '{"TRANSLATION_ENABLED":false,"DEMO_ENABLED":true,"OFFLINE_ENABLED":false}'::jsonb)
ON CONFLICT (key) DO NOTHING;