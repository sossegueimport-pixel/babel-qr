ALTER TABLE public.plans
  ADD COLUMN IF NOT EXISTS featured boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS estimated_provider_cost_cents integer;

COMMENT ON COLUMN public.plans.featured IS 'Pacote em destaque na vitrine (definido pelo administrador).';
COMMENT ON COLUMN public.plans.estimated_provider_cost_cents IS 'Custo estimado do provedor para o pacote inteiro, em centavos.';