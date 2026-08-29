import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { LANGUAGES } from "./languages";
import { logEvent } from "./logging";

const MANAGER_ROLES = ["owner", "admin", "manager"] as const;
export type MerchantRole = "owner" | "admin" | "manager" | "attendant";

async function currentMerchant(supabase: any, userId: string) {
  const { data: owned } = await supabase
    .from("merchants")
    .select("id, name, native_language")
    .eq("owner_user_id", userId)
    .maybeSingle();
  if (owned) return { merchant: owned, role: "owner" as MerchantRole };

  const { data: member } = await supabase
    .from("merchant_members")
    .select("merchant_id, role")
    .eq("user_id", userId)
    .maybeSingle();
  if (!member) return null;

  const { data: merchant } = await supabase
    .from("merchants")
    .select("id, name, native_language")
    .eq("id", member.merchant_id)
    .maybeSingle();
  if (!merchant) return null;
  return { merchant, role: member.role as MerchantRole };
}

function assertManager(role: MerchantRole) {
  if (!MANAGER_ROLES.includes(role as (typeof MANAGER_ROLES)[number])) {
    logEvent("SECURITY_EVENT", { kind: "rbac_denied", role });
    throw new Error("Acesso negado.");
  }
}

export const getMyMembership = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const ctx = await currentMerchant(context.supabase, context.userId);
    if (!ctx) return null;
    return { merchantId: ctx.merchant.id, merchantName: ctx.merchant.name, role: ctx.role };
  });

/* ---------- Pontos de atendimento ---------- */

export const listLocations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const ctx = await currentMerchant(context.supabase, context.userId);
    if (!ctx) return [];
    const { data } = await context.supabase
      .from("locations")
      .select("id, name, kind, active, created_at")
      .eq("merchant_id", ctx.merchant.id)
      .order("created_at", { ascending: true });
    return data ?? [];
  });

export const createLocation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { name: string; kind?: string }) => {
    const name = String(data?.name ?? "").trim().slice(0, 80);
    if (name.length < 2) throw new Error("Informe o nome do ponto de atendimento.");
    return { name, kind: String(data?.kind ?? "general").slice(0, 40) };
  })
  .handler(async ({ data, context }) => {
    const ctx = await currentMerchant(context.supabase, context.userId);
    if (!ctx) throw new Error("Acesso negado.");
    assertManager(ctx.role);
    const { data: created, error } = await context.supabase
      .from("locations")
      .insert({ merchant_id: ctx.merchant.id, name: data.name, kind: data.kind })
      .select("id, name, kind, active, created_at")
      .single();
    if (error) throw new Error("Não foi possível criar o ponto de atendimento.");
    return created;
  });

export const setLocationActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { id: string; active: boolean }) => ({
    id: String(data?.id ?? "").slice(0, 64),
    active: Boolean(data?.active),
  }))
  .handler(async ({ data, context }) => {
    const ctx = await currentMerchant(context.supabase, context.userId);
    if (!ctx) throw new Error("Acesso negado.");
    assertManager(ctx.role);
    await context.supabase
      .from("locations")
      .update({ active: data.active })
      .eq("id", data.id)
      .eq("merchant_id", ctx.merchant.id);
    return { ok: true };
  });

/* ---------- Equipe ---------- */

export const listTeam = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const ctx = await currentMerchant(context.supabase, context.userId);
    if (!ctx) return { members: [], invites: [] };

    const { data: members } = await context.supabase
      .from("attendant_profiles")
      .select("id, user_id, display_name, department, languages, location_ids, status, active_sessions")
      .eq("merchant_id", ctx.merchant.id)
      .order("display_name", { ascending: true });

    const { data: invites } = await context.supabase
      .from("member_invites")
      .select("id, email, display_name, role, department, languages, status, expires_at, token")
      .eq("merchant_id", ctx.merchant.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    return { members: members ?? [], invites: invites ?? [] };
  });

export const inviteMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: {
    email: string;
    displayName: string;
    role: MerchantRole;
    department?: string;
    languages?: string[];
  }) => {
    const email = String(data?.email ?? "").trim().toLowerCase().slice(0, 160);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("E-mail inválido.");
    const displayName = String(data?.displayName ?? "").trim().slice(0, 80);
    if (displayName.length < 2) throw new Error("Informe o nome do atendente.");
    const role = String(data?.role ?? "attendant") as MerchantRole;
    if (!["owner", "admin", "manager", "attendant"].includes(role)) throw new Error("Função inválida.");
    const languages = (Array.isArray(data?.languages) ? data.languages : ["pt-BR"])
      .map(String)
      .filter((c) => LANGUAGES.some((l) => l.code === c));
    return {
      email,
      displayName,
      role,
      department: String(data?.department ?? "").slice(0, 60) || null,
      languages: languages.length ? languages : ["pt-BR"],
    };
  })
  .handler(async ({ data, context }) => {
    const ctx = await currentMerchant(context.supabase, context.userId);
    if (!ctx) throw new Error("Acesso negado.");
    assertManager(ctx.role);
    if (data.role === "owner") throw new Error("Não é possível convidar outro proprietário.");

    const token = Array.from(crypto.getRandomValues(new Uint8Array(18)))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    const { data: invite, error } = await context.supabase
      .from("member_invites")
      .insert({
        merchant_id: ctx.merchant.id,
        email: data.email,
        display_name: data.displayName,
        role: data.role,
        department: data.department,
        languages: data.languages,
        token,
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      })
      .select("id, email, display_name, role, token, expires_at")
      .single();
    if (error) throw new Error("Não foi possível criar o convite.");

    logEvent("SECURITY_EVENT", { kind: "attendant.invited", merchantId: ctx.merchant.id });
    return invite;
  });

export const revokeInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { id: string }) => ({ id: String(data?.id ?? "").slice(0, 64) }))
  .handler(async ({ data, context }) => {
    const ctx = await currentMerchant(context.supabase, context.userId);
    if (!ctx) throw new Error("Acesso negado.");
    assertManager(ctx.role);
    await context.supabase
      .from("member_invites")
      .update({ status: "revoked" })
      .eq("id", data.id)
      .eq("merchant_id", ctx.merchant.id);
    return { ok: true };
  });

export const removeMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { userId: string }) => ({ userId: String(data?.userId ?? "").slice(0, 64) }))
  .handler(async ({ data, context }) => {
    const ctx = await currentMerchant(context.supabase, context.userId);
    if (!ctx) throw new Error("Acesso negado.");
    assertManager(ctx.role);
    await context.supabase
      .from("attendant_profiles")
      .delete()
      .eq("merchant_id", ctx.merchant.id)
      .eq("user_id", data.userId);
    await context.supabase
      .from("merchant_members")
      .delete()
      .eq("merchant_id", ctx.merchant.id)
      .eq("user_id", data.userId);
    logEvent("SECURITY_EVENT", { kind: "attendant.removed", merchantId: ctx.merchant.id });
    return { ok: true };
  });

export const updateAttendant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: {
    userId: string;
    department?: string | null;
    languages?: string[];
    locationIds?: string[];
  }) => ({
    userId: String(data?.userId ?? "").slice(0, 64),
    department: data?.department ? String(data.department).slice(0, 60) : null,
    languages: (Array.isArray(data?.languages) ? data.languages : [])
      .map(String)
      .filter((c) => LANGUAGES.some((l) => l.code === c)),
    locationIds: (Array.isArray(data?.locationIds) ? data.locationIds : []).map((v) => String(v).slice(0, 64)),
  }))
  .handler(async ({ data, context }) => {
    const ctx = await currentMerchant(context.supabase, context.userId);
    if (!ctx) throw new Error("Acesso negado.");
    assertManager(ctx.role);
    await context.supabase
      .from("attendant_profiles")
      .update({
        department: data.department,
        languages: data.languages.length ? data.languages : ["pt-BR"],
        location_ids: data.locationIds,
      })
      .eq("merchant_id", ctx.merchant.id)
      .eq("user_id", data.userId);
    return { ok: true };
  });

/** Aceite de convite: o próprio convidado cria a credencial e entra na equipe. */
export const acceptInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { token: string }) => ({ token: String(data?.token ?? "").slice(0, 64) }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: invite } = await supabaseAdmin
      .from("member_invites")
      .select("id, merchant_id, email, display_name, role, department, languages, status, expires_at")
      .eq("token", data.token)
      .maybeSingle();

    if (!invite || invite.status !== "pending" || new Date(invite.expires_at).getTime() < Date.now()) {
      throw new Error("Convite inválido ou expirado.");
    }

    const email = String((context.claims as Record<string, unknown>)["email"] ?? "").toLowerCase();
    if (email && invite.email && email !== invite.email) {
      logEvent("SECURITY_EVENT", { kind: "invite_email_mismatch" });
      throw new Error("Este convite foi enviado para outro e-mail.");
    }

    await supabaseAdmin.from("merchant_members").upsert(
      {
        merchant_id: invite.merchant_id,
        user_id: context.userId,
        role: invite.role,
        display_name: invite.display_name,
      },
      { onConflict: "merchant_id,user_id" },
    );

    await supabaseAdmin.from("attendant_profiles").upsert(
      {
        merchant_id: invite.merchant_id,
        user_id: context.userId,
        display_name: invite.display_name,
        department: invite.department,
        languages: invite.languages,
        status: "OFFLINE",
      },
      { onConflict: "merchant_id,user_id" },
    );

    await supabaseAdmin
      .from("member_invites")
      .update({ status: "accepted", accepted_at: new Date().toISOString() })
      .eq("id", invite.id);

    return { merchantId: invite.merchant_id, role: invite.role };
  });
