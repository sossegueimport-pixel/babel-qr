-- Único administrador geral da plataforma: lnbduplo@hotmail.com
DELETE FROM public.user_roles WHERE role = 'admin'::app_role AND user_id <> 'eef1cf52-ec61-4318-b3e6-dce22033e06d';
INSERT INTO public.user_roles (user_id, role)
VALUES ('eef1cf52-ec61-4318-b3e6-dce22033e06d', 'admin'::app_role)
ON CONFLICT DO NOTHING;

-- Blindagem: no máximo UM admin pode existir.
CREATE UNIQUE INDEX IF NOT EXISTS user_roles_single_admin ON public.user_roles ((role)) WHERE role = 'admin'::app_role;

-- Blindagem: somente o usuário autorizado pode receber o papel admin.
CREATE OR REPLACE FUNCTION public.enforce_single_platform_admin()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.role = 'admin'::app_role AND NEW.user_id <> 'eef1cf52-ec61-4318-b3e6-dce22033e06d'::uuid THEN
    RAISE EXCEPTION 'Somente o administrador geral autorizado pode ter o papel admin.';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_enforce_single_platform_admin ON public.user_roles;
CREATE TRIGGER trg_enforce_single_platform_admin
BEFORE INSERT OR UPDATE ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.enforce_single_platform_admin();