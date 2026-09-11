CREATE TABLE public.conversation_utterances (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  room_key text NOT NULL,
  session_id uuid REFERENCES public.translation_sessions(id) ON DELETE CASCADE,
  utterance_id text NOT NULL,
  sender_identity text NOT NULL,
  sender_party text NOT NULL,
  from_language text NOT NULL,
  to_language text NOT NULL,
  original text NOT NULL,
  translated text NOT NULL,
  seq bigint NOT NULL,
  confirmed_at timestamp with time zone NOT NULL DEFAULT now(),
  delivered_at timestamp with time zone,
  playback_started_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT conversation_utterances_room_utterance_key UNIQUE (room_key, utterance_id),
  CONSTRAINT conversation_utterances_room_seq_key UNIQUE (room_key, seq)
);

GRANT ALL ON public.conversation_utterances TO service_role;

ALTER TABLE public.conversation_utterances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "conversation_utterances_service_only"
  ON public.conversation_utterances FOR ALL
  USING (false) WITH CHECK (false);

CREATE INDEX conversation_utterances_room_seq_idx
  ON public.conversation_utterances (room_key, seq);

CREATE INDEX conversation_utterances_created_idx
  ON public.conversation_utterances (created_at);

CREATE TRIGGER update_conversation_utterances_updated_at
  BEFORE UPDATE ON public.conversation_utterances
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.translation_sessions
  ADD COLUMN IF NOT EXISTS location_id uuid REFERENCES public.locations(id) ON DELETE SET NULL;

ALTER TABLE public.conversation_rooms
  ADD COLUMN IF NOT EXISTS channel_key text;