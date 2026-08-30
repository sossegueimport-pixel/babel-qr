import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Papéis do usuário logado: administrador da plataforma, comerciante e/ou atendente. */
export const getMyAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;

    const [{ data: adminRow }, { data: merchant }, { data: attendant }, { data: membership }] =
      await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle(),
        supabase.from("merchants").select("id").eq("owner_user_id", userId).maybeSingle(),
        supabase.from("attendant_profiles").select("id").eq("user_id", userId).maybeSingle(),
        supabase.from("merchant_members").select("role").eq("user_id", userId).maybeSingle(),
      ]);

    const memberRole = membership?.role ?? null;
    const manages = Boolean(merchant) || memberRole === "owner" || memberRole === "admin" || memberRole === "manager";

    return {
      admin: Boolean(adminRow),
      merchant: manages,
      attendant: Boolean(attendant) || memberRole === "attendant",
      memberRole,
    };
  });
