-- Endurecimento dos auxiliares criados para as políticas de equipe:
-- são usados dentro das políticas (executam como o usuário autenticado), mas
-- nenhum cliente deve chamá-los diretamente. Sem EXECUTE para anon.

REVOKE ALL ON FUNCTION public.actor_merchant_rank(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.actor_merchant_rank(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.actor_merchant_rank(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.merchant_role_weight(public.merchant_role) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.merchant_role_weight(public.merchant_role) FROM anon;
GRANT EXECUTE ON FUNCTION public.merchant_role_weight(public.merchant_role) TO authenticated, service_role;