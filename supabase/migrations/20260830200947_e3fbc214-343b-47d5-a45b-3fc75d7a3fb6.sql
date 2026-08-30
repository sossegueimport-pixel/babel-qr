-- 1) Remove public/anon read of all merchant columns (incl. billing identifiers)
DROP POLICY IF EXISTS "public reads active merchants" ON public.merchants;
REVOKE ALL ON public.merchants FROM anon;

-- 2) Harden SECURITY DEFINER role-check functions: only answer about the caller
CREATE OR REPLACE FUNCTION public.has_merchant_role(_user_id uuid, _merchant_id uuid, _roles merchant_role[])
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT CASE
    WHEN _user_id IS DISTINCT FROM auth.uid() THEN false
    ELSE EXISTS (
      SELECT 1 FROM public.merchant_members mm
      WHERE mm.user_id = _user_id AND mm.merchant_id = _merchant_id AND mm.role = ANY(_roles)
    ) OR EXISTS (
      SELECT 1 FROM public.merchants m
      WHERE m.id = _merchant_id AND m.owner_user_id = _user_id
    )
  END
$function$;

CREATE OR REPLACE FUNCTION public.is_merchant_member(_user_id uuid, _merchant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT public.has_merchant_role(_user_id, _merchant_id, ARRAY['owner','admin','manager','attendant']::public.merchant_role[])
$function$;

CREATE OR REPLACE FUNCTION public.is_platform_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT CASE
    WHEN _user_id IS DISTINCT FROM auth.uid() THEN false
    ELSE EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = _user_id AND ur.role = 'admin'::app_role)
  END
$function$;

REVOKE ALL ON FUNCTION public.has_merchant_role(uuid, uuid, merchant_role[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_merchant_member(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_platform_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_merchant_role(uuid, uuid, merchant_role[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_merchant_member(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_platform_admin(uuid) TO authenticated, service_role;