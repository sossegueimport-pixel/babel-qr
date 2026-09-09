-- 1. Presence: quem está conectado a cada ponto (room_key), server-authoritative.
CREATE TABLE public.point_presence (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  room_key text NOT NULL,
  identity text NOT NULL,
  role text NOT NULL DEFAULT 'guest',
  party text NOT NULL DEFAULT 'tourist',
  display_name text,
  connection text NOT NULL DEFAULT 'ONLINE',
  availability text NOT NULL DEFAULT 'AVAILABLE',
  last_seen_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT point_presence_room_identity_key UNIQUE (room_key, identity)
);

CREATE INDEX point_presence_room_seen_idx ON public.point_presence (room_key, last_seen_at DESC);

GRANT ALL ON public.point_presence TO service_role;

ALTER TABLE public.point_presence ENABLE ROW LEVEL SECURITY;

CREATE POLICY "point_presence_service_only"
  ON public.point_presence FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

CREATE TRIGGER update_point_presence_updated_at
  BEFORE UPDATE ON public.point_presence
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2. Conversa: destinatário eleito pelo servidor + idempotência por evento.
ALTER TABLE public.conversation_rooms
  ADD COLUMN IF NOT EXISTS callee_identity text,
  ADD COLUMN IF NOT EXISTS last_event_id text,
  ADD COLUMN IF NOT EXISTS destination_found_at timestamp with time zone;

-- 3. Sessão: o relógio faturável começa apenas em ACTIVE.
ALTER TABLE public.translation_sessions
  ADD COLUMN IF NOT EXISTS billable_started_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS billable_seconds integer NOT NULL DEFAULT 0;