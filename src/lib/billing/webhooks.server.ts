import { logEvent } from "../logging";
import { BillingService, newCorrelationId } from "./billing.server";
import { efiProvider } from "./providers/efi.server";
import { stripeProvider } from "./providers/stripe.server";
import type { PaymentProvider } from "./providers/types";

const PROVIDERS: Record<string, PaymentProvider> = { efi: efiProvider, stripe: stripeProvider };

const PAID_EVENTS = new Set([
  "checkout.session.completed",
  "invoice.paid",
  "invoice.payment_succeeded",
  "pix.received",
  "charge.paid",
]);
const FAILED_EVENTS = new Set([
  "invoice.payment_failed",
  "customer.subscription.deleted",
  "checkout.session.expired",
]);

async function sha256Hex(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Fonte confiável de confirmação de pagamento.
 * Assinatura validada + idempotência + registro antes de qualquer efeito.
 */
export async function handleProviderWebhook(providerId: "stripe" | "efi", request: Request) {
  const correlationId = newCorrelationId();
  const provider = PROVIDERS[providerId]!;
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
    let externalId = providerId === "stripe" ? (data["id"] ?? null) : (data["txid"] ?? null);

    // API de Cobranças Efí: webhook traz token de notificação; resolvemos
    // o charge_id pago consultando a própria Efí (server-side).
    if (providerId === "efi" && data["notificationToken"] && provider.resolveNotification) {
      externalId = await provider.resolveNotification(data["notificationToken"]);
      if (!externalId) {
        await supabaseAdmin
          .from("webhook_events")
          .update({ status: "processed", processed_at: new Date().toISOString() })
          .eq("provider", providerId)
          .eq("external_event_id", verified.eventId);
        return new Response("ok", { status: 200 });
      }
    }

    if (PAID_EVENTS.has(verified.eventType)) {
      await BillingService.confirmPayment(supabaseAdmin, {
        provider: providerId,
        externalId,
        correlationId,
      });
    } else if (FAILED_EVENTS.has(verified.eventType)) {
      await BillingService.markFailure(supabaseAdmin, {
        provider: providerId,
        externalId,
        correlationId,
        status: verified.eventType.includes("deleted") ? "cancelled" : "failed",
      });
    }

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
