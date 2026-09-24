ALTER TABLE public.conversation_utterances
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'TRANSLATED',
  ADD COLUMN IF NOT EXISTS audio_ms integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS translated_at timestamptz,
  ADD COLUMN IF NOT EXISTS playback_completed_at timestamptz;
ALTER TABLE public.conversation_utterances ALTER COLUMN original SET DEFAULT '';
ALTER TABLE public.conversation_utterances ALTER COLUMN translated SET DEFAULT '';
ALTER TABLE public.conversation_utterances DROP CONSTRAINT IF EXISTS conversation_utterances_status_check;
ALTER TABLE public.conversation_utterances ADD CONSTRAINT conversation_utterances_status_check
  CHECK (status IN ('SENT','TRANSLATED','TRANSLATION_FAILED'));
ALTER TABLE public.conversation_utterances DROP CONSTRAINT IF EXISTS conversation_utterances_audio_ms_check;
ALTER TABLE public.conversation_utterances ADD CONSTRAINT conversation_utterances_audio_ms_check
  CHECK (audio_ms >= 0 AND audio_ms <= 120000);