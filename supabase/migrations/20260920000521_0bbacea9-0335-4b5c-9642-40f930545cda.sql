-- Guarda autoritativa para o movimento de atendentes entre estabelecimentos.
-- O trigger sempre enxerga o OLD real (antes da atualização), então a regra não
-- depende de como a política lê a linha durante o UPDATE.
-- Regra: ninguém troca o estabelecimento do próprio perfil sem que o autor seja
-- administrador da plataforma ou gestor (owner/admin/manager) de um dos lados.
-- Contexto de serviço (sem usuário na sessão, ex.: provisionamento interno) segue livre.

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

DROP TRIGGER IF EXISTS attendant_profiles_merchant_move ON public.attendant_profiles;
CREATE TRIGGER attendant_profiles_merchant_move
  BEFORE UPDATE ON public.attendant_profiles
  FOR EACH ROW EXECUTE FUNCTION public.assert_attendant_merchant_move();