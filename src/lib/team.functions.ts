import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { LANGUAGES } from "./languages";
import { logEvent } from "./logging";
import { parseInviteKey } from "./core/invites";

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

/** Hierarquia de funções: convidar só até o próprio nível (nunca acima). */
const ROLE_RANK: Record<MerchantRole, number> = { owner: 4, admin: 3, manager: 2, attendant: 1 };
function roleAtMost(actorRole: MerchantRole, targetRole: MerchantRole) {
  const actor = ROLE_RANK[actorRole] ?? 0;
  const target = ROLE_RANK[targetRole] ?? 0;
  if (!actor || !target) return false;
  // Gerente nunca cria admin; owner/admin podem criar até admin.
  return target <= actor && target < ROLE_RANK.owner;
}

/** Código curto legível do convite (TT-XXXXXX), sem caracteres ambíguos. */
function newInviteCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `TT-${Array.from(bytes)
    .map((b) => alphabet[b % alphabet.length])
    .join("")}`;
}

export const getMyMembership = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const ctx = await currentMerchant(context.supabase, context.userId);
    if (!ctx) return null;
    return { merchantId: ctx.merchant.id, merchantName: ctx.merchant.name, role: ctx.role };
  });

/* ---------- Pontos de atendimento (sockets do tenant) ---------- */

const LOCATION_COLUMNS = "id, name, kind, description, primary_language, capacity, active, created_at";

export const listLocations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const ctx = await currentMerchant(context.supabase, context.userId);
    if (!ctx) return [];
    const { data } = await context.supabase
      .from("locations")
      .select(LOCATION_COLUMNS)
      .eq("merchant_id", ctx.merchant.id)
      .order("created_at", { ascending: true });
    return data ?? [];
  });

function normalizeLocationInput(data: {
  name?: string;
  kind?: string;
  description?: string | null;
  primaryLanguage?: string;
  capacity?: number;
}) {
  const name = String(data?.name ?? "").trim().slice(0, 80);
  const primaryLanguage = LANGUAGES.some((l) => l.code === data?.primaryLanguage)
    ? String(data.primaryLanguage)
    : "pt-BR";
  const capacity = Math.min(50, Math.max(1, Number(data?.capacity ?? 1) || 1));
  return {
    name,
    kind: String(data?.kind ?? "general").slice(0, 40),
    description: data?.description ? String(data.description).slice(0, 240) : null,
    primary_language: primaryLanguage,
    capacity,
  };
}

export const createLocation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (data: { name: string; kind?: string; description?: string | null; primaryLanguage?: string; capacity?: number }) => {
      const normalized = normalizeLocationInput(data);
      if (normalized.name.length < 2) throw new Error("Informe o nome do ponto de atendimento.");
      return normalized;
    },
  )
  .handler(async ({ data, context }) => {
    const ctx = await currentMerchant(context.supabase, context.userId);
    if (!ctx) throw new Error("Acesso negado.");
    assertManager(ctx.role);
    const { data: created, error } = await context.supabase
      .from("locations")
      .insert({ merchant_id: ctx.merchant.id, ...data })
      .select(LOCATION_COLUMNS)
      .single();
    if (error) throw new Error("Não foi possível criar o ponto de atendimento.");
    return created;
  });

export const updateLocation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (data: {
      id: string;
      name: string;
      description?: string | null;
      primaryLanguage?: string;
      capacity?: number;
    }) => {
      const normalized = normalizeLocationInput(data);
      if (normalized.name.length < 2) throw new Error("Informe o nome do ponto de atendimento.");
      return { id: String(data?.id ?? "").slice(0, 64), ...normalized };
    },
  )
  .handler(async ({ data, context }) => {
    const ctx = await currentMerchant(context.supabase, context.userId);
    if (!ctx) throw new Error("Acesso negado.");
    assertManager(ctx.role);
    const { id, kind: _kind, ...patch } = data;
    await context.supabase
      .from("locations")
      .update(patch)
      .eq("id", id)
      .eq("merchant_id", ctx.merchant.id);
    return { ok: true };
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
      .select("id, email, display_name, role, department, languages, status, expires_at, token, code, location_id")
      .eq("merchant_id", ctx.merchant.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    return { members: members ?? [], invites: invites ?? [] };
  });

/**
 * Convite de colaborador. O e-mail é opcional: o caminho principal é
 * link/QR/código curto, entregue pelo próprio comerciante.
 * Exige pacote pago ativo (CAN_CREATE_STAFF), decidido pela raiz única.
 */
export const inviteMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: {
    email?: string | null;
    displayName: string;
    role: MerchantRole;
    department?: string;
    languages?: string[];
    locationId?: string | null;
  }) => {
    const rawEmail = String(data?.email ?? "").trim().toLowerCase().slice(0, 160);
    if (rawEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(rawEmail)) throw new Error("E-mail inválido.");
    const displayName = String(data?.displayName ?? "").trim().slice(0, 80);
    if (displayName.length < 2) throw new Error("Informe o nome do atendente.");
    const role = String(data?.role ?? "attendant") as MerchantRole;
    if (!["admin", "manager", "attendant"].includes(role)) throw new Error("Função inválida.");
    const languages = (Array.isArray(data?.languages) ? data.languages : ["pt-BR"])
      .map(String)
      .filter((c) => LANGUAGES.some((l) => l.code === c));
    return {
      email: rawEmail || null,
      displayName,
      role,
      department: String(data?.department ?? "").slice(0, 60) || null,
      languages: languages.length ? languages : ["pt-BR"],
      locationId: data?.locationId ? String(data.locationId).slice(0, 64) : null,
    };
  })
  .handler(async ({ data, context }) => {
    const { assertCapability } = await import("./core/entitlement.server");
    const entitled = await assertCapability(context.supabase, context.userId, "CAN_CREATE_STAFF");

    // Escalonamento de privilégio: ninguém pode conceder função acima da sua.
    const actor = await currentMerchant(context.supabase, context.userId);
    if (!actor || actor.merchant.id !== entitled.merchantId) throw new Error("Acesso negado.");
    if (!roleAtMost(actor.role, data.role)) {
      logEvent("SECURITY_EVENT", {
        kind: "invite_role_escalation_denied",
        merchantId: entitled.merchantId,
        actorRole: actor.role,
        requestedRole: data.role,
      });
      throw new Error("Você não pode conceder uma função superior à sua.");
    }


    if (data.locationId) {
      const { data: loc } = await context.supabase
        .from("locations")
        .select("id")
        .eq("id", data.locationId)
        .eq("merchant_id", entitled.merchantId)
        .maybeSingle();
      if (!loc) throw new Error("Ponto de atendimento inválido.");
    }

    const token = Array.from(crypto.getRandomValues(new Uint8Array(18)))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    const { data: invite, error } = await context.supabase
      .from("member_invites")
      .insert({
        merchant_id: entitled.merchantId,
        email: data.email,
        display_name: data.displayName,
        role: data.role,
        department: data.department,
        languages: data.languages,
        location_id: data.locationId,
        code: newInviteCode(),
        token,
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      })
      .select("id, email, display_name, role, token, code, expires_at, location_id")
      .single();
    if (error) throw new Error("Não foi possível criar o convite.");

    logEvent("SECURITY_EVENT", { kind: "attendant.invited", merchantId: entitled.merchantId });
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

/**
 * Pré-visualização pública do convite (link, QR ou código curto).
 * Expõe apenas o mínimo necessário para o convidado reconhecer o convite.
 */
export const getInvitePreview = createServerFn({ method: "GET" })
  .inputValidator((data: { key: string }) => ({ key: parseInviteKey(data?.key) }))
  .handler(async ({ data }) => {
    if (!data.key) return null;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: invite } = await supabaseAdmin
      .from("member_invites")
      .select("id, merchant_id, display_name, role, department, status, expires_at, email, location_id")
      .eq(data.key.column, data.key.value)
      .maybeSingle();

    if (!invite) return null;
    const valid = invite.status === "pending" && new Date(invite.expires_at).getTime() > Date.now();

    const { data: merchant } = await supabaseAdmin
      .from("merchants")
      .select("name")
      .eq("id", invite.merchant_id)
      .maybeSingle();

    let locationName: string | null = null;
    if (invite.location_id) {
      const { data: loc } = await supabaseAdmin
        .from("locations")
        .select("name")
        .eq("id", invite.location_id)
        .maybeSingle();
      locationName = (loc?.name as string | null) ?? null;
    }

    return {
      valid,
      merchantName: (merchant?.name as string | null) ?? "Estabelecimento",
      displayName: invite.display_name as string,
      role: invite.role as MerchantRole,
      department: (invite.department as string | null) ?? null,
      locationName,
      requiresEmail: Boolean(invite.email),
    };
  });

/** Aceite de convite: o próprio convidado ativa seu perfil de atendente. */
export const acceptInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { token: string }) => {
    const token = parseInviteKey(data?.token);
    if (!token) throw new Error("Convite inválido ou expirado.");
    return { token };
  })
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: invite } = await supabaseAdmin
      .from("member_invites")
      .select("id, merchant_id, email, display_name, role, department, languages, status, expires_at, location_id")
      .eq(data.token.column, data.token.value)
      .maybeSingle();

    if (!invite || invite.status !== "pending" || new Date(invite.expires_at).getTime() < Date.now()) {
      throw new Error("Convite inválido ou expirado.");
    }
    // Convite nunca concede o papel de dono.
    if (!["admin", "manager", "attendant"].includes(String(invite.role))) {
      logEvent("SECURITY_EVENT", { kind: "invite_role_invalid" });
      throw new Error("Convite inválido ou expirado.");
    }

    const email = String((context.claims as Record<string, unknown>)["email"] ?? "").toLowerCase();
    if (invite.email && email && email !== invite.email) {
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
        location_ids: invite.location_id ? [invite.location_id] : [],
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
