import type { CheckoutRequest, CheckoutResult, PaymentProvider } from "./types";

/**
 * Stripe da PagCar. O comerciante estrangeiro nunca cria conta Stripe:
 * ele é apenas um Customer dentro da conta da PagCar.
 * Credenciais vivem exclusivamente em variáveis de ambiente do servidor.
 */
function secretKey(): string | undefined {
  // Prioridade: chave live (STRIPE_LIVE_API_KEY > STRIPE_SECRET_KEY) > chave de teste oficial
  // (STRIPE_TEST_API_KEY) > legado (Stripe_Chave_secreta).
  return (
    process.env["STRIPE_LIVE_API_KEY"] ??
    process.env["STRIPE_SECRET_KEY"] ??
    process.env["STRIPE_TEST_API_KEY"] ??
    process.env["Stripe_Chave_secreta"]
  );
}

/**
 * Configuração de métodos de pagamento definida no painel da Stripe.
 * Quando existe, a própria Stripe decide os métodos elegíveis (Pix, cartão,
 * carteiras) por país e moeda — sem lista fixa no código.
 */
function paymentMethodConfigurationId(): string | undefined {
  const id = process.env["STRIPE_PAYMENT_METHOD_CONFIGURATION_ID"];
  return id && id.startsWith("pmc_") ? id : undefined;
}

/** Test Mode é reconhecido pelo prefixo da chave; nunca por configuração do cliente. */
function stripeEnvironment(): "production" | "homologation" {
  const key = secretKey() ?? "";
  return /^(sk|rk)_test_/.test(key) ? "homologation" : "production";
}


async function stripeApi(path: string, body: URLSearchParams) {
  const key = secretKey();
  if (!key) throw new Error("stripe_not_configured");
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  const json = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    const err = (json["error"] ?? {}) as { message?: string };
    throw new Error(`stripe_error:${err.message ?? res.status}`);
  }
  return json;
}

async function hmacHex(secret: string, payload: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export const stripeProvider: PaymentProvider = {
  id: "stripe",

  isConfigured() {
    return Boolean(secretKey());
  },

  environment() {
    return stripeEnvironment();
  },

  async createCheckout(req: CheckoutRequest): Promise<CheckoutResult> {
    if (!secretKey()) {
      return {
        checkoutUrl: null,
        externalId: null,
        status: "requires_configuration",
        message: "A compra de minutos ainda não está habilitada nesta instalação.",
      };
    }

    const oneTime = req.planKind === "pass";
    const currency = req.currency.toLowerCase();
    const params = new URLSearchParams();
    params.set("mode", oneTime ? "payment" : "subscription");
    params.set("success_url", `${req.returnUrl}?checkout=processing`);
    params.set("cancel_url", `${req.returnUrl}?checkout=cancelled`);

    // Métodos de pagamento: sem lista fixa. A configuração padrão da conta
    // Stripe (painel → Métodos de pagamento) decide Pix, cartão e carteiras
    // por país e moeda. Um ID de configuração explícito só é usado se existir
    // na conta atual; se pertencer a outra conta (ex.: a antiga de teste),
    // a chamada é refeita sem ele em vez de bloquear a compra.
    const pmc = paymentMethodConfigurationId();
    if (pmc) params.set("payment_method_configuration", pmc);
    const setBrlMethods = () => {
      if (oneTime && currency === "brl") {
        params.set("payment_method_types[0]", "card");
        params.set("payment_method_types[1]", "pix");
      }
    };
    if (!pmc) setBrlMethods();



    // Identidade financeira canônica: a carteira é da conta autenticada.
    // merchant_id é contexto, nunca a identidade do saldo.
    const accountId = req.userId ?? req.merchantId;
    params.set("client_reference_id", accountId);
    params.set("metadata[user_id]", accountId);
    if (req.orderId) params.set("metadata[order_id]", req.orderId);
    if (req.merchantId && req.merchantId !== accountId)
      params.set("metadata[merchant_id]", req.merchantId);
    params.set("metadata[plan_code]", req.planCode);
    params.set("metadata[correlation_id]", req.correlationId);
    if (req.merchantEmail) params.set("customer_email", req.merchantEmail);

    if (req.externalPriceId) {
      params.set("line_items[0][price]", req.externalPriceId);
      params.set("line_items[0][quantity]", "1");
    } else {
      params.set("line_items[0][price_data][currency]", currency);
      params.set("line_items[0][price_data][unit_amount]", String(req.amountCents));
      if (!oneTime) params.set("line_items[0][price_data][recurring][interval]", "month");
      params.set("line_items[0][price_data][product_data][name]", `TouristTalk ${req.planName}`);
      params.set("line_items[0][quantity]", "1");
    }

    let session: Record<string, unknown>;
    try {
      session = await stripeApi("checkout/sessions", params);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "";
      if (!pmc || !msg.includes("payment_method_configuration")) throw error;
      params.delete("payment_method_configuration");
      setBrlMethods();
      session = await stripeApi("checkout/sessions", params);
    }
    return {
      checkoutUrl: (session["url"] as string) ?? null,
      externalId: (session["id"] as string) ?? null,
      status: "pending",
    };
  },

  async verifyWebhook(rawBody, headers) {
    const secret = process.env["STRIPE_WEBHOOK_SECRET"];
    const header = headers.get("stripe-signature") ?? "";
    if (!secret) return { ok: false, reason: "webhook_secret_missing" };

    const parts = Object.fromEntries(
      header.split(",").map((p) => {
        const [k, v] = p.split("=");
        return [k?.trim() ?? "", v ?? ""];
      }),
    );
    const timestamp = Number(parts["t"]);
    const signature = parts["v1"];
    if (!timestamp || !signature) return { ok: false, reason: "invalid_signature_header" };
    // Proteção contra replay: tolerância de 5 minutos.
    if (Math.abs(Date.now() / 1000 - timestamp) > 300)
      return { ok: false, reason: "timestamp_out_of_tolerance" };

    const expected = await hmacHex(secret, `${timestamp}.${rawBody}`);
    if (expected.length !== signature.length) return { ok: false, reason: "invalid_signature" };
    let diff = 0;
    for (let i = 0; i < expected.length; i += 1)
      diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
    if (diff !== 0) return { ok: false, reason: "invalid_signature" };

    const event = JSON.parse(rawBody) as {
      id: string;
      type: string;
      data?: { object?: Record<string, unknown> };
    };
    return { ok: true, eventId: event.id, eventType: event.type, data: event.data?.object ?? {} };
  },
};
