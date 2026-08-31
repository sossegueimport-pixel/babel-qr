ALTER TABLE public.member_invites ALTER COLUMN email DROP NOT NULL;
ALTER TABLE public.member_invites ADD COLUMN IF NOT EXISTS code text;
ALTER TABLE public.member_invites ADD COLUMN IF NOT EXISTS location_id uuid REFERENCES public.locations(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS member_invites_code_key ON public.member_invites (code) WHERE code IS NOT NULL;

ALTER TABLE public.locations ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.locations ADD COLUMN IF NOT EXISTS primary_language text NOT NULL DEFAULT 'pt-BR';
ALTER TABLE public.locations ADD COLUMN IF NOT EXISTS capacity integer NOT NULL DEFAULT 1;