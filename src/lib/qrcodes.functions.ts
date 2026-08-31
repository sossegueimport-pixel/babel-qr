import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const QR_COLUMNS = "id, public_code, label, location_id, headline, subline, active, created_at";

async function ownedMerchantId(supabase: any, userId: string) {
  const { resolveMerchantContext } = await import("./core/entitlement.server");
  const ctx = await resolveMerchantContext(supabase, userId);
  if (!ctx.merchantId) throw new Error("Crie seu ponto de tradução primeiro.");
  return ctx.merchantId;
}

async function audit(
  userId: string | null,
  merchantId: string,
  action: string,
  metadata: Record<string, string> = {},
) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.from("audit_logs").insert({
    actor_user_id: userId,
    merchant_id: merchantId,
    action,
    metadata,
  });
}

/**
 * QR Codes do estabelecimento — um por ponto de atendimento.
 * O QR nunca é vinculado a uma pessoa: representa "quero falar com alguém deste ponto".
 */
export const listQrCodes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { loadCapabilityContext } = await import("./core/entitlement.server");
    const { decideCapability, capabilityMessage } = await import("./core/capabilities");
    const { permissionsFor } = await import("./core/rbac");

    const ctx = await loadCapabilityContext(context.supabase, context.userId);
    if (!ctx.merchantId) return null;

    const decision = decideCapability("CAN_CREATE_QR", {
      permissions: permissionsFor({ orgRole: ctx.orgRole, organizationId: ctx.merchantId }),
      entitlement: ctx.entitlement,
    });

    const [{ data: qrs }, { data: locations }, { data: attendants }] = await Promise.all([
      context.supabase
        .from("merchant_qrcodes")
        .select(QR_COLUMNS)
        .eq("merchant_id", ctx.merchantId)
        .order("created_at", { ascending: true }),
      context.supabase
        .from("locations")
        .select("id, name, active, primary_language")
        .eq("merchant_id", ctx.merchantId)
        .order("created_at", { ascending: true }),
      context.supabase
        .from("attendant_profiles")
        .select("status, location_ids")
        .eq("merchant_id", ctx.merchantId),
    ]);

    const available = (attendants ?? []).filter((a: any) => a.status === "ONLINE_AVAILABLE");
    const teamFor = (locationId: string | null) =>
      locationId
        ? available.filter((a: any) => (a.location_ids ?? []).includes(locationId)).length
        : available.length;

    return {
      qrcodes: (qrs ?? []).map((qr: any) => ({
        ...qr,
        locationName: (locations ?? []).find((l: any) => l.id === qr.location_id)?.name ?? null,
        availableTeam: teamFor(qr.location_id),
      })),
      locations: locations ?? [],
      canCreate: decision.allowed,
      lockedReason: decision.allowed ? null : capabilityMessage(decision.reason),
      entitlement: ctx.entitlement,
    };
  });

/** Criação do QR de um ponto — exige direito comercial vigente (CAN_CREATE_QR). */
export const createQrCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    async (data: {
      locationId?: string | null;
      label?: string;
      headline?: string;
      subline?: string;
    }) => {
      const { sanitizeQrText } = await import("./core/qr");
      return {
        locationId: data?.locationId ? String(data.locationId).slice(0, 64) : null,
        label: sanitizeQrText(data?.label ?? "Atendimento", 60) || "Atendimento",
        headline: sanitizeQrText(data?.headline ?? "", 120),
        subline: sanitizeQrText(data?.subline ?? "", 120),
      };
    },
  )
  .handler(async ({ data, context }) => {
    const { assertCapability } = await import("./core/entitlement.server");
    const { generatePublicToken } = await import("./core/qr");
    const ctx = await assertCapability(context.supabase, context.userId, "CAN_CREATE_QR");

    // Isolamento de tenant: o ponto precisa pertencer ao próprio estabelecimento.
    if (data.locationId) {
      const { data: loc } = await context.supabase
        .from("locations")
        .select("id")
        .eq("id", data.locationId)
        .eq("merchant_id", ctx.merchantId)
        .maybeSingle();
      if (!loc) throw new Error("Ponto de atendimento inválido.");
    }

    const insert = {
      merchant_id: ctx.merchantId,
      public_code: generatePublicToken(),
      label: data.label,
      location_id: data.locationId,
      ...(data.headline ? { headline: data.headline } : {}),
      ...(data.subline ? { subline: data.subline } : {}),
    };

    const { data: created, error } = await context.supabase
      .from("merchant_qrcodes")
      .insert(insert)
      .select(QR_COLUMNS)
      .single();
    if (error) throw new Error("Não foi possível criar o QR Code.");

    await audit(context.userId, ctx.merchantId, "QR_CREATED", { qrId: created.id });
    return created;
  });

export const updateQrCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    async (data: {
      qrId: string;
      label?: string;
      locationId?: string | null;
      headline?: string;
      subline?: string;
      active?: boolean;
    }) => {
      const { sanitizeQrText } = await import("./core/qr");
      return {
        qrId: String(data?.qrId ?? "").slice(0, 64),
        label: data?.label === undefined ? undefined : sanitizeQrText(data.label, 60),
        locationId:
          data?.locationId === undefined
            ? undefined
            : data.locationId
              ? String(data.locationId).slice(0, 64)
              : null,
        headline: data?.headline === undefined ? undefined : sanitizeQrText(data.headline, 120),
        subline: data?.subline === undefined ? undefined : sanitizeQrText(data.subline, 120),
        active: typeof data?.active === "boolean" ? data.active : undefined,
      };
    },
  )
  .handler(async ({ data, context }) => {
    const { assertCapability } = await import("./core/entitlement.server");
    // Desativar é sempre permitido ao dono; editar/reativar exige pacote vigente.
    const merchantId =
      data.active === false
        ? await ownedMerchantId(context.supabase, context.userId)
        : (await assertCapability(context.supabase, context.userId, "CAN_CREATE_QR")).merchantId;

    if (data.locationId) {
      const { data: loc } = await context.supabase
        .from("locations")
        .select("id")
        .eq("id", data.locationId)
        .eq("merchant_id", merchantId)
        .maybeSingle();
      if (!loc) throw new Error("Ponto de atendimento inválido.");
    }

    const patch = {
      ...(data.label !== undefined ? { label: data.label } : {}),
      ...(data.locationId !== undefined ? { location_id: data.locationId } : {}),
      ...(data.headline !== undefined ? { headline: data.headline } : {}),
      ...(data.subline !== undefined ? { subline: data.subline } : {}),
      ...(data.active !== undefined ? { active: data.active } : {}),
    };

    const { data: updated, error } = await context.supabase
      .from("merchant_qrcodes")
      .update(patch)
      .eq("id", data.qrId)
      .eq("merchant_id", merchantId)
      .select(QR_COLUMNS)
      .single();
    if (error) throw new Error("Não foi possível atualizar o QR Code.");

    await audit(context.userId, merchantId, data.active === false ? "QR_DISABLED" : "QR_UPDATED", {
      qrId: data.qrId,
    });
    return updated;
  });

export const regenerateQrCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { qrId: string }) => ({ qrId: String(data?.qrId ?? "").slice(0, 64) }))
  .handler(async ({ data, context }) => {
    const { assertCapability } = await import("./core/entitlement.server");
    const { generatePublicToken } = await import("./core/qr");
    const { merchantId } = await assertCapability(
      context.supabase,
      context.userId,
      "CAN_CREATE_QR",
    );

    const { data: updated, error } = await context.supabase
      .from("merchant_qrcodes")
      .update({ public_code: generatePublicToken(), active: true })
      .eq("id", data.qrId)
      .eq("merchant_id", merchantId)
      .select(QR_COLUMNS)
      .single();
    if (error) throw new Error("Não foi possível regenerar o QR Code.");

    await audit(context.userId, merchantId, "QR_REGENERATED", { qrId: data.qrId });
    return updated;
  });

/**
 * Leitura pública do QR do ponto — não revela nada privado do estabelecimento
 * nem a composição da equipe. QR inativo ou direito comercial vencido
 * devolvem sempre a mesma resposta genérica (null).
 */
export const getPublicQrTarget = createServerFn({ method: "GET" })
  .inputValidator((data: { code: string }) => ({
    code: String(data?.code ?? "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 24),
  }))
  .handler(async ({ data }) => {
    if (!data.code) return null;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { resolveEntitlementState } = await import("./core/entitlement.server");

    const { data: qr } = await supabaseAdmin
      .from("merchant_qrcodes")
      .select("id, public_code, label, headline, subline, active, merchant_id, location_id")
      .eq("public_code", data.code)
      .maybeSingle();
    if (!qr || !qr.active) return null;

    const { data: merchant } = await supabaseAdmin
      .from("merchants")
      .select("id, name, slug, category, native_language, available_languages, active")
      .eq("id", qr.merchant_id)
      .maybeSingle();
    if (!merchant || !merchant.active) return null;

    // Regra 19: plano vencido → indisponível, sem revelar motivo financeiro.
    const entitlement = await resolveEntitlementState(supabaseAdmin, merchant.id);
    if (!entitlement.active) return null;

    let point: string | null = qr.label ?? null;
    if (qr.location_id) {
      const { data: loc } = await supabaseAdmin
        .from("locations")
        .select("name, active")
        .eq("id", qr.location_id)
        .maybeSingle();
      if (loc && loc.active === false) return null;
      point = loc?.name ?? point;
    }

    return {
      headline: qr.headline,
      subline: qr.subline,
      point,
      merchant: {
        id: merchant.id,
        name: merchant.name,
        slug: merchant.slug,
        category: merchant.category,
        nativeLanguage: merchant.native_language,
        availableLanguages: merchant.available_languages,
      },
    };
  });
