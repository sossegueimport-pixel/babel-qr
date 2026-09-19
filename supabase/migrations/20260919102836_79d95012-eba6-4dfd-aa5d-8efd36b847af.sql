-- Correção do finding attendant_profiles_cross_tenant_reassignment
-- Um atendente não pode mais mover a si mesmo para outro estabelecimento.

DROP POLICY IF EXISTS "attendant or manager updates profile" ON public.attendant_profiles;

CREATE POLICY "attendant or manager updates profile" ON public.attendant_profiles
  FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[])
    OR public.is_platform_admin(auth.uid())
  )
  WITH CHECK (
    -- apenas dono/admin/gerente do estabelecimento (ou equipe da plataforma) movem atendente
    public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[])
    OR public.is_platform_admin(auth.uid())
    OR (
      -- o próprio atendente pode editar o cadastro, mas não trocar de estabelecimento
      user_id = auth.uid()
      AND merchant_id = (SELECT ap.merchant_id FROM public.attendant_profiles ap WHERE ap.id = attendant_profiles.id)
    )
  );

-- Locais vinculados ao atendente devem pertencer ao mesmo estabelecimento.
CREATE OR REPLACE FUNCTION public.assert_attendant_locations()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  lid uuid;
  owner uuid;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.location_ids IS NOT DISTINCT FROM OLD.location_ids THEN
    RETURN NEW;
  END IF;

  FOREACH lid IN ARRAY COALESCE(NEW.location_ids, ARRAY[]::uuid[])
  LOOP
    SELECT merchant_id INTO owner FROM locations WHERE id = lid;
    IF owner IS NULL OR owner IS DISTINCT FROM NEW.merchant_id THEN
      RAISE EXCEPTION 'Local % não pertence a este estabelecimento', lid
        USING ERRCODE = 'check_violation';
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS attendant_profiles_location_integrity ON public.attendant_profiles;
CREATE TRIGGER attendant_profiles_location_integrity
  BEFORE INSERT OR UPDATE ON public.attendant_profiles
  FOR EACH ROW EXECUTE FUNCTION public.assert_attendant_locations();