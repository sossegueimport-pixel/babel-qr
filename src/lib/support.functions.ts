import { createServerFn } from "@tanstack/react-start";
import { getRequestIP } from "@tanstack/react-start/server";
import { LANGUAGES } from "./languages";
import { logEvent } from "./logging";

/** Visitante nunca precisa de conta: identificamos o pedido por token temporário. */
export const requestSupport = createServerFn({ method: "POST" })
  .inputValidator((data: { code: string; language: string }) => {
    const code = String(data?.code ?? "").slice(0, 24).toUpperCase();
    const language = String(data?.language ?? "");
    if (!code) throw new Error("QR Code inválido.");
    if (!LANGUAGES.some((l) => l.code === language && l.enabled)) {
      throw new Error("Idioma não suportado.");
    }
    return { code, language };
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { hashClient, RATE_LIMIT_PER_HOUR } = await import("./sessions.server");
    const { assertMerchantCanServe, offerToNextAttendant, queuePosition, newToken, reapSupportRequests } =
      await import("./dispatch.server");

    let ip = "unknown";
    try {
      ip = getRequestIP({ xForwardedFor: true }) ?? "unknown";
    } catch {
      ip = "unknown";
    }
    const clientHash = await hashClient(ip);

    const { data: qr } = await supabaseAdmin
      .from("merchant_qrcodes")
      .select("id, merchant_id, location_id, active")
      .eq("public_code", data.code)
      .maybeSingle();

    if (!qr || !qr.active) {
      logEvent("SECURITY_EVENT", { kind: "qr_invalid_or_revoked" });
      throw new Error("Este QR Code não está mais ativo.");
    }

    const { data: merchant } = await supabaseAdmin
      .from("merchants")
      .select("id, name, active, native_language")
      .eq("id", qr.merchant_id)
      .maybeSingle();

    if (!merchant || !merchant.active) {
      throw new Error("Este estabelecimento está temporariamente indisponível para atendimento.");
    }

    // Antiabuso: limite por dispositivo/IP.
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count: recent } = await supabaseAdmin
      .from("support_requests")
      .select("id", { count: "exact", head: true })
      .eq("client_hash", clientHash)
      .gte("created_at", since);
    if ((recent ?? 0) >= RATE_LIMIT_PER_HOUR) {
      logEvent("SECURITY_EVENT", { kind: "support_rate_limited" });
      throw new Error("Muitas solicitações. Aguarde alguns minutos e tente novamente.");
    }

    // Regra de ouro: plano/uso/concorrência antes de qualquer coisa cara.
    await assertMerchantCanServe(supabaseAdmin, merchant.id);

    await reapSupportRequests(supabaseAdmin, merchant.id);

    const visitorToken = newToken(16);
    const { data: request, error } = await supabaseAdmin
      .from("support_requests")
      .insert({
        merchant_id: merchant.id,
        location_id: qr.location_id,
        qrcode_id: qr.id,
        visitor_token: visitorToken,
        visitor_language: data.language,
        merchant_language: merchant.native_language,
        client_hash: clientHash,
        status: "WAITING",
      })
      .select("id, created_at")
      .single();

    if (error || !request) {
      throw new Error("Não foi possível solicitar atendimento agora. Tente novamente.");
    }

    const { recordAuditEvent } = await import("./core/audit.server");
    await recordAuditEvent({
      action: "SESSION_CREATED",
      merchantId: merchant.id,
      metadata: { requestId: request.id, locationId: qr.location_id },
    });

    await offerToNextAttendant(supabaseAdmin, request.id);
    const position = await queuePosition(supabaseAdmin, merchant.id, request.created_at);

    logEvent("SUPPORT_REQUESTED", { requestId: request.id, merchantId: merchant.id });

    return {
      requestId: request.id,
      visitorToken,
      merchantName: merchant.name,
      merchantLanguage: merchant.native_language,
      position,
    };
  });

export const pollSupportRequest = createServerFn({ method: "POST" })
  .inputValidator((data: { requestId: string; visitorToken: string }) => ({
    requestId: String(data?.requestId ?? "").slice(0, 64),
    visitorToken: String(data?.visitorToken ?? "").slice(0, 64),
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { reapSupportRequests, queuePosition } = await import("./dispatch.server");

    const { data: req } = await supabaseAdmin
      .from("support_requests")
      .select(
        "id, merchant_id, status, created_at, visitor_token, visitor_language, merchant_language, session_id, guest_token",
      )
      .eq("id", data.requestId)
      .maybeSingle();

    if (!req || req.visitor_token !== data.visitorToken) {
      throw new Error("Solicitação não encontrada.");
    }

    if (req.status === "WAITING" || req.status === "OFFERED") {
      await reapSupportRequests(supabaseAdmin, req.merchant_id);
    }

    const { data: fresh } = await supabaseAdmin
      .from("support_requests")
      .select("status, session_id, guest_token, visitor_language, merchant_language, created_at")
      .eq("id", data.requestId)
      .maybeSingle();

    const status = fresh?.status ?? req.status;
    const waiting = status === "WAITING" || status === "OFFERED";

    return {
      status,
      position: waiting ? await queuePosition(supabaseAdmin, req.merchant_id, req.created_at) : 0,
      sessionId: status === "ACCEPTED" || status === "IN_SESSION" ? fresh?.session_id ?? null : null,
      guestToken: status === "ACCEPTED" || status === "IN_SESSION" ? fresh?.guest_token ?? null : null,
      visitorLanguage: req.visitor_language,
      merchantLanguage: req.merchant_language,
    };
  });

export const cancelSupportRequest = createServerFn({ method: "POST" })
  .inputValidator((data: { requestId: string; visitorToken: string }) => ({
    requestId: String(data?.requestId ?? "").slice(0, 64),
    visitorToken: String(data?.visitorToken ?? "").slice(0, 64),
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: req } = await supabaseAdmin
      .from("support_requests")
      .select("id, visitor_token, status")
      .eq("id", data.requestId)
      .maybeSingle();
    if (!req || req.visitor_token !== data.visitorToken) return { cancelled: false };

    await supabaseAdmin
      .from("support_requests")
      .update({ status: "CANCELLED", ended_at: new Date().toISOString() })
      .eq("id", data.requestId)
      .in("status", ["WAITING", "OFFERED"]);

    logEvent("SUPPORT_CANCELLED", { requestId: data.requestId });
    return { cancelled: true };
  });
