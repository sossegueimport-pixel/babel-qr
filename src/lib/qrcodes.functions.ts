import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

function newPublicCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes)
    .map((b) => alphabet[b % alphabet.length])
    .join("");
}

async function ownedMerchant(supabase: any, userId: string) {
  const { data } = await supabase
    .from("merchants")
    .select("id, name")
    .eq("owner_user_id", userId)
    .maybeSingle();
  if (!data) throw new Error("Crie seu ponto de tradução primeiro.");
  return data as { id: string; name: string };
}

/**
 * Leitura do QR operacional. NÃO cria QR: criar exige pacote pago ativo
 * (ver createQrCode). Retorna também o estado comercial para a interface.
 */
export const getMyQrCode = createServerFn({ method: "GET" })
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

    const { data: qr } = await context.supabase
      .from("merchant_qrcodes")
      .select("id, public_code, headline, subline, active, created_at")
      .eq("merchant_id", ctx.merchantId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    return {
      qr: qr ?? null,
      canCreate: decision.allowed,
      lockedReason: decision.allowed ? null : capabilityMessage(decision.reason),
      entitlement: ctx.entitlement,
    };
  });

/** Criação do QR operacional — exige pagamento confirmado (CAN_CREATE_QR). */
export const createQrCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertCapability } = await import("./core/entitlement.server");
    const ctx = await assertCapability(context.supabase, context.userId, "CAN_CREATE_QR");

    const { data: created, error } = await context.supabase
      .from("merchant_qrcodes")
      .insert({ merchant_id: ctx.merchantId, public_code: newPublicCode() })
      .select("id, public_code, headline, subline, active, created_at")
      .single();
    if (error) throw new Error("Não foi possível criar o QR Code.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("audit_logs").insert({
      actor_user_id: context.userId,
      merchant_id: ctx.merchantId,
      action: "QR_CREATED",
      metadata: {},
    });
    return created;
  });

export const updateQrCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { qrId: string; headline?: string; subline?: string; active?: boolean }) => ({
    qrId: String(data?.qrId ?? ""),
    headline: data?.headline === undefined ? undefined : String(data.headline).slice(0, 80),
    subline: data?.subline === undefined ? undefined : String(data.subline).slice(0, 80),
    active: typeof data?.active === "boolean" ? data.active : undefined,
  }))
  .handler(async ({ data, context }) => {
    const { assertCapability } = await import("./core/entitlement.server");
    // Reativar/editar QR operacional exige pacote pago vigente.
    const merchant =
      data.active === false
        ? await ownedMerchant(context.supabase, context.userId)
        : await assertCapability(context.supabase, context.userId, "CAN_CREATE_QR").then((c) => ({
            id: c.merchantId,
            name: "",
          }));
    const patch: { headline?: string; subline?: string; active?: boolean } = {};
    if (data.headline !== undefined) patch.headline = data.headline;
    if (data.subline !== undefined) patch.subline = data.subline;
    if (data.active !== undefined) patch.active = data.active;

    const { data: updated, error } = await context.supabase
      .from("merchant_qrcodes")
      .update(patch)
      .eq("id", data.qrId)
      .eq("merchant_id", merchant.id)
      .select("id, public_code, headline, subline, active, created_at")
      .single();
    if (error) throw new Error("Não foi possível atualizar o QR Code.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("audit_logs").insert({
      actor_user_id: context.userId,
      merchant_id: merchant.id,
      action: data.active === false ? "QR_DISABLED" : "QR_UPDATED",
      metadata: {},
    });
    return updated;
  });

export const regenerateQrCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { qrId: string }) => ({ qrId: String(data?.qrId ?? "") }))
  .handler(async ({ data, context }) => {
    const { assertCapability } = await import("./core/entitlement.server");
    const merchant = await assertCapability(context.supabase, context.userId, "CAN_CREATE_QR").then((c) => ({
      id: c.merchantId,
    }));
    const { data: updated, error } = await context.supabase
      .from("merchant_qrcodes")
      .update({ public_code: newPublicCode(), active: true })
      .eq("id", data.qrId)
      .eq("merchant_id", merchant.id)
      .select("id, public_code, headline, subline, active, created_at")
      .single();
    if (error) throw new Error("Não foi possível regenerar o QR Code.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("audit_logs").insert({
      actor_user_id: context.userId,
      merchant_id: merchant.id,
      action: "QR_REGENERATED",
      metadata: {},
    });
    return updated;
  });

/** Consulta pública do QR permanente — não expõe dados sensíveis. */
export const getPublicQrTarget = createServerFn({ method: "GET" })
  .inputValidator((data: { code: string }) => ({
    code: String(data?.code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12),
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: qr } = await supabaseAdmin
      .from("merchant_qrcodes")
      .select("public_code, headline, subline, active, merchant_id")
      .eq("public_code", data.code)
      .maybeSingle();
    if (!qr || !qr.active) return null;

    const { data: merchant } = await supabaseAdmin
      .from("merchants")
      .select("id, name, slug, category, native_language, available_languages, active, is_available, last_seen_at")
      .eq("id", qr.merchant_id)
      .maybeSingle();
    if (!merchant || !merchant.active) return null;

    const fresh =
      merchant.is_available &&
      merchant.last_seen_at &&
      Date.now() - new Date(merchant.last_seen_at).getTime() < 120_000;

    return {
      headline: qr.headline,
      subline: qr.subline,
      merchant: {
        id: merchant.id,
        name: merchant.name,
        slug: merchant.slug,
        category: merchant.category,
        nativeLanguage: merchant.native_language,
        availableLanguages: merchant.available_languages,
      },
      online: Boolean(fresh),
    };
  });
