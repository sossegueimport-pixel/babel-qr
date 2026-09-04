ALTER TABLE public.translation_sessions
  ADD COLUMN IF NOT EXISTS conversation_state text NOT NULL DEFAULT 'IDLE',
  ADD COLUMN IF NOT EXISTS state_sequence integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS state_updated_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS last_activity_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS end_reason text;

CREATE INDEX IF NOT EXISTS translation_sessions_state_idx ON public.translation_sessions (conversation_state) WHERE status = 'active';