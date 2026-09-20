-- Reforço: além de exigir gestor de um dos lados, o próprio atendente nunca
-- move o perfil para outro estabelecimento (somente a plataforma pode fazê-lo).
-- Elimina qualquer ambiguidade sobre quem pode alterar merchant_id em UPDATE.

CREATE OR REPLACE FUNCTION public.assert_attendant_merchant_move()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.merchant_id IS DISTINCT FROM OLD.merchant_id THEN
    IF auth.uid() IS NULL THEN
      RETURN NEW;
    END IF;
    IF auth.uid() = OLD.user_id AND NOT public.is_platform_admin(auth.uid()) THEN
      RAISE EXCEPTION 'Atendente não pode trocar o próprio estabelecimento'
        USING ERRCODE = 'check_violation';
    END IF;
    IF NOT (
      public.is_platform_admin(auth.uid())
      OR public.has_merchant_role(auth.uid(), OLD.merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[])
      OR public.has_merchant_role(auth.uid(), NEW.merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[])
    ) THEN
      RAISE EXCEPTION 'Movimento de atendente entre estabelecimentos exige gestor de um dos lados'
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;