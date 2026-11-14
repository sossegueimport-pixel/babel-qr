import { logEvent } from "../logging";
import { BillingService, newCorrelationId } from "./billing.server";
import { efiProvider } from "./providers/efi.server";
import { stripeProvider } from "./providers/stripe.server";
import type { PaymentProvider } from "./providers/types";

const PROVIDERS: Record<string, PaymentProvider> = { efi: efiProvider, stripe: stripeProvider };

const PAID_EVENTS = new Set([
  "checkout.session.completed",
  // Pix e demais métodos assíncronos do Stripe só confirmam aqui.
  "checkout.session.async_payment_succeeded",
  "invoice.paid",
  "invoice.payment_succeeded",
  "pix.received",
  "charge.paid",
]);
const FAILED_EVENTS = new Set([
  "invoice.payment_failed",
  "customer.subscription.deleted",
  "checkout.session.expired",
  "checkout.session.async_payment_failed",
]);

async function sha256Hex(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** IP público usado pela Efí nas notificações (camada extra de segurança). */
const EFI_NOTIFICATION_IPS = new Set(["34.193.116.226"]);

function timingSafeEqualStr(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Camadas adicionais recomendadas pela Efí quando não há mTLS de borda:
 * HMAC na query string da URL cadastrada + allowlist de IP de origem.
 * O segredo é obrigatório: sem autenticação configurada, falha fechada.
 * Allowlist de IP é apenas uma camada extra, nunca substitui o segredo.
 */
async function checkEfiRequestOrigin(
  request: Request,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const { loadEfiConfig } = await import("./providers/efi-credentials.server");
  const config = await loadEfiConfig();
  const secret = config.webhookHmacSecret;
  if (!secret) return { ok: false, reason: "webhook_secret_missing" };
  const provided = new URL(request.url).searchParams.get("hmac") ?? "";
  if (!provided || !timingSafeEqualStr(secret, provided)) {
    return { ok: false, reason: "invalid_hmac" };
  }
  if (config.enforceIpAllowlist) {
    const ip = (
      request.headers.get("cf-connecting-ip") ??
      request.headers.get("x-forwarded-for") ??
      ""
    )
      .split(",")[0]!
      .trim();
    if (!EFI_NOTIFICATION_IPS.has(ip)) return { ok: false, reason: "ip_not_allowed" };
  }
  return { ok: true };
}

/**
 * Fonte confiável de confirmação de pagamento.
 * Assinatura validada + idempotência + registro antes de qualquer efeito.
 */
export async function handleProviderWebhook(providerId: "stripe" | "efi", request: Request) {
  const correlationId = newCorrelationId();
  const provider = PROVIDERS[providerId]!;

  if (providerId === "efi") {
    const origin = await checkEfiRequestOrigin(request);
    if (!origin.ok) {
      logEvent("BILLING_ERROR", { correlationId, service: providerId, reason: origin.reason });
      return new Response(`invalid:${origin.reason}`, { status: 401 });
    }
  }

  const rawBody = await request.text();

  const verified = await provider.verifyWebhook(rawBody, request.headers);
  if (!verified.ok) {
    logEvent("BILLING_ERROR", { correlationId, service: providerId, reason: verified.reason });
    return new Response(`invalid:${verified.reason}`, { status: 401 });
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const payloadHash = await sha256Hex(rawBody);

  const { error: insertError } = await supabaseAdmin.from("webhook_events").insert({
    provider: providerId,
    external_event_id: verified.eventId,
    event_type: verified.eventType,
    payload_hash: payloadHash,
    correlation_id: correlationId,
    status: "received",
  });

  // Violação de unicidade = evento já processado (idempotência).
  if (insertError) return new Response("duplicate", { status: 200 });

  try {
    const data = verified.data as Record<string, string | undefined>;
    const externalId = providerId === "stripe" ? (data["id"] ?? null) : (data["txid"] ?? null);
    const eventAmount =
      providerId === "stripe" ? Number(data["amount_total"]) : Number(data["amountCents"]);

    // Trilha granular por pagamento: um evento do provedor por linha.
    const { data: paymentRow } = externalId
      ? await supabaseAdmin
          .from("payments")
          .select("id, amount_cents, currency, correlation_id")
          .eq("provider", providerId)
          .eq("external_payment_id", externalId)
          .maybeSingle()
      : { data: null };

    await supabaseAdmin.from("payment_events").insert({
      payment_id: paymentRow?.id ?? null,
      provider: providerId,
      external_event_id: verified.eventId,
      event_type: verified.eventType,
      external_transaction_id: data["endToEndId"] ?? externalId,
      amount_cents: Number.isFinite(eventAmount) ? eventAmount : null,
      currency: data["currency"] ?? null,
      payload_hash: payloadHash,
      correlation_id: paymentRow?.correlation_id ?? correlationId,
      status: "received",
    });

    // O valor pago precisa bater com a cobrança; nunca creditar por evento divergente.
    const amountMatches =
      !paymentRow ||
      !Number.isFinite(eventAmount) ||
      eventAmount === (paymentRow.amount_cents as number);

    // Stripe: sessão concluída não é sessão paga. Pix e outros métodos
    // assíncronos só liberam crédito quando payment_status = "paid".
    const stripeSettled =
      providerId !== "stripe" ||
      verified.eventType !== "checkout.session.completed" ||
      data["payment_status"] === "paid";

    if (PAID_EVENTS.has(verified.eventType) && amountMatches && stripeSettled) {
      await BillingService.confirmPayment(supabaseAdmin, {
        provider: providerId,
        externalId,
        // Preserva o correlation id da tentativa original quando existir.
        correlationId: paymentRow?.correlation_id ?? correlationId,
      });
    } else if (PAID_EVENTS.has(verified.eventType)) {
      logEvent("BILLING_ERROR", {
        correlationId,
        service: providerId,
        reason: stripeSettled ? "amount_mismatch" : "awaiting_async_payment",
        chargeId: externalId ?? "",
      });
    } else if (FAILED_EVENTS.has(verified.eventType)) {
      await BillingService.markFailure(supabaseAdmin, {
        provider: providerId,
        externalId,
        correlationId: paymentRow?.correlation_id ?? correlationId,
        status: verified.eventType.includes("deleted") ? "cancelled" : "failed",
      });
    }

    await supabaseAdmin
      .from("payment_events")
      .update({
        status: amountMatches ? "processed" : "rejected",
        processed_at: new Date().toISOString(),
      })
      .eq("provider", providerId)
      .eq("external_event_id", verified.eventId);

    await supabaseAdmin
      .from("webhook_events")
      .update({ status: "processed", processed_at: new Date().toISOString() })
      .eq("provider", providerId)
      .eq("external_event_id", verified.eventId);

    return new Response("ok", { status: 200 });
  } catch (error) {
    await supabaseAdmin
      .from("webhook_events")
      .update({ status: "error", error_message: String(error).slice(0, 200) })
      .eq("provider", providerId)
      .eq("external_event_id", verified.eventId);
    logEvent("BILLING_ERROR", {
      correlationId,
      service: providerId,
      reason: "webhook_processing_failed",
    });
    return new Response("error", { status: 500 });
  }
}
