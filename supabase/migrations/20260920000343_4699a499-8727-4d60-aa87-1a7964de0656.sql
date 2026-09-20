-- Correção do finding PRIVILEGE_ESCALATION / merchant_members_role_escalation.
-- Antes: as políticas de INSERT/UPDATE de merchant_members só conferiam se o ator era
-- owner/admin/manager do estabelecimento, sem limitar o valor de "role" escrito.
-- Um gerente podia, pela API, criar ou editar linhas com role='owner'/'admin'.
-- Depois: hierarquia de hierarquia de cargos aplicada no banco (mesma regra já usada
-- nos convites em src/lib/team.functions.ts): ninguém atribui cargo acima do próprio,
-- ninguém cria um novo owner, e ninguém edita linha de quem está acima de si.

CREATE OR REPLACE FUNCTION public.actor_merchant_rank(_merchant_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN public.is_platform_admin(auth.uid()) THEN 4
    WHEN EXISTS (SELECT 1 FROM merchants m WHERE m.id = _merchant_id AND m.owner_user_id = auth.uid()) THEN 4
    ELSE COALESCE((
      SELECT CASE mm.role
        WHEN 'owner' THEN 4
        WHEN 'admin' THEN 3
        WHEN 'manager' THEN 2
        WHEN 'attendant' THEN 1
      END
      FROM merchant_members mm
      WHERE mm.user_id = auth.uid() AND mm.merchant_id = _merchant_id
    ), 0)
  END
$$;

CREATE OR REPLACE FUNCTION public.merchant_role_weight(_role public.merchant_role)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE _role
    WHEN 'owner' THEN 4
    WHEN 'admin' THEN 3
    WHEN 'manager' THEN 2
    WHEN 'attendant' THEN 1
    ELSE 0
  END
$$;

DROP POLICY IF EXISTS "managers insert team" ON public.merchant_members;
CREATE POLICY "managers insert team" ON public.merchant_members
  FOR INSERT TO authenticated
  WITH CHECK (
    (
      public.is_platform_admin(auth.uid())
      OR public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[])
    )
    AND public.merchant_role_weight(role) <= public.actor_merchant_rank(merchant_id)
    AND role <> 'owner'::public.merchant_role
  );

DROP POLICY IF EXISTS "managers update team" ON public.merchant_members;
CREATE POLICY "managers update team" ON public.merchant_members
  FOR UPDATE TO authenticated
  USING (
    public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[])
    OR public.is_platform_admin(auth.uid())
  )
  WITH CHECK (
    (
      public.is_platform_admin(auth.uid())
      OR public.has_merchant_role(auth.uid(), merchant_id, ARRAY['owner','admin','manager']::public.merchant_role[])
    )
    AND public.merchant_role_weight(role) <= public.actor_merchant_rank(merchant_id)
    AND (
      role <> 'owner'::public.merchant_role
      OR (SELECT mm.role FROM public.merchant_members mm WHERE mm.id = merchant_members.id) = 'owner'::public.merchant_role
    )
    AND public.merchant_role_weight((SELECT mm.role FROM public.merchant_members mm WHERE mm.id = merchant_members.id)) <= public.actor_merchant_rank(merchant_id)
  );