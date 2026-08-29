REVOKE EXECUTE ON FUNCTION public.is_platform_admin(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_merchant_role(uuid, uuid, public.merchant_role[]) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_merchant_member(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_platform_admin(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_merchant_role(uuid, uuid, public.merchant_role[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_merchant_member(uuid, uuid) TO authenticated, service_role;
