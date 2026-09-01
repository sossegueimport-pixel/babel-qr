import { afterEach, describe, expect, it, vi } from "vitest";
import { resolvePaymentProvider } from "@/lib/billing/provider-resolver";
import { efiProvider } from "@/lib/billing/providers/efi.server";
import { stripeProvider } from "@/lib/billing/providers/stripe.server";
import { buildUsageRecord, usageThresholdState } from "@/lib/core/usage";

const originalFetch = globalThis.fetch;
const originalEnv = { ...process.env };

afterEach(() => {
  globalThis.fetch = originalFetch;
  process.env = { ...originalEnv };
  vi.restoreAllMocks();
});

describe("BillingService — roteamento de provedor", () => {
  it("Brasil cobra via Efí/Pix", () => {
    const r = resolvePaymentProvider({ merchantCountry: "BR", planCode: "DAILY_PASS" });
    expect(r.provider).toBe("efi");
    expect(r.paymentMethod).toBe("pix");
    expect(r.currency).toBe("BRL");
  });

  it("fora do Brasil cobra via Stripe com cartão", () => {
    const us = resolvePaymentProvider({ merchantCountry: "US", planCode: "DAILY_PASS" });
    expect(us.provider).toBe("stripe");
    expect(us.paymentMethod).toBe("card");

    const pt = resolvePaymentProvider({ merchantCountry: "PT", planCode: "MONTHLY" });
    expect(pt.provider).toBe("stripe");
  });

  it("Efí nunca resolve para cartão mesmo se solicitado", () => {
    const r = resolvePaymentProvider({
      merchantCountry: "BR",
      planCode: "DAILY_PASS",
      paymentMethod: "card",
    });
    expect(r.provider).toBe("efi");
    expect(r.paymentMethod).toBe("pix");
  });

  it("Stripe não tenta Pix", () => {
    const r = resolvePaymentProvider({
      merchantCountry: "US",
      planCode: "DAILY_PASS",
      paymentMethod: "pix",
    });
    expect(r.paymentMethod).toBe("card");
  });

  it("país de cobrança sobrepõe o país do cadastro", () => {
    const r = resolvePaymentProvider({
      merchantCountry: "BR",
      billingCountry: "US",
      planCode: "MONTHLY",
    });
    expect(r.provider).toBe("stripe");
  });
});

describe("BillingService — contratos dos provedores", () => {
  it("gera Pix Efí pelo endpoint oficial de forma de pagamento", async () => {
    // Sem cofre no banco: o provedor cai no fallback de ambiente.
    delete process.env["SUPABASE_SERVICE_ROLE_KEY"];
    process.env["EFI_CLIENT_ID"] = "client-test";
    process.env["EFI_CLIENT_SECRET"] = "secret-test";
    process.env["EFI_PIX_KEY"] = "pix@example.com";
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ access_token: "token-test" }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: 200, data: { charge_id: 123 } }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ code: 200, data: { pix: { pix_copia_e_cola: "000201-test" } } }),
          { status: 200 },
        ),
      );
    globalThis.fetch = fetchMock;

    const result = await efiProvider.createCheckout({
      merchantId: "merchant-1",
      merchantName: "Hotel Teste",
      merchantEmail: "merchant@example.com",
      planCode: "daily_pass",
      planName: "Passe diário",
      planKind: "pass",
      currency: "BRL",
      amountCents: 500,
      correlationId: "correlation-1",
      returnUrl: "https://example.com/painel",
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "https://cobrancas.api.efipay.com.br/v1/charge/123/pay",
      expect.objectContaining({ method: "POST" }),
    );
    const pixRequest = fetchMock.mock.calls[2]?.[1];
    expect(JSON.parse(String(pixRequest?.body))).toEqual({
      payment: { pix: {} },
    });
    expect(result.details?.["pixCopiaECola"]).toBe("000201-test");
  });

  it("aceita callback oficial Efí e mantém a confirmação na consulta autenticada", async () => {
    const verified = await efiProvider.verifyWebhook(
      "notification=09027955-5e06-4ff0-a9c7-46b47b8f1b27",
      new Headers({ "content-type": "application/x-www-form-urlencoded" }),
    );

    expect(verified).toEqual({
      ok: true,
      eventId: "09027955-5e06-4ff0-a9c7-46b47b8f1b27",
      eventType: "charge.paid",
      data: { notificationToken: "09027955-5e06-4ff0-a9c7-46b47b8f1b27" },
    });
  });

  it("abre Stripe Checkout internacional com preço dinâmico", async () => {
    process.env["Stripe_Chave_secreta"] = "sk_test_example";
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(JSON.stringify({ id: "cs_test_1", url: "https://checkout.stripe.com/test" }), {
        status: 200,
      }),
    );
    globalThis.fetch = fetchMock;

    const result = await stripeProvider.createCheckout({
      merchantId: "merchant-2",
      merchantName: "Hotel Global",
      merchantEmail: "merchant@example.com",
      planCode: "basic",
      planName: "Basic",
      planKind: "monthly",
      currency: "USD",
      amountCents: 299,
      externalPriceId: null,
      correlationId: "correlation-2",
      returnUrl: "https://example.com/painel",
    });

    const stripeRequest = fetchMock.mock.calls[0]?.[1];
    const body = new URLSearchParams(String(stripeRequest?.body));
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.stripe.com/v1/checkout/sessions",
      expect.objectContaining({ method: "POST" }),
    );
    expect(body.get("mode")).toBe("subscription");
    expect(body.get("line_items[0][price_data][currency]")).toBe("usd");
    expect(body.get("line_items[0][price_data][unit_amount]")).toBe("299");
    expect(result.checkoutUrl).toBe("https://checkout.stripe.com/test");
  });
});

describe("UsageService — medição", () => {
  it("mede duração e unidades sem armazenar conteúdo da conversa", () => {
    const rec = buildUsageRecord({
      organizationId: "org-a",
      sessionId: "s1",
      startedAt: new Date("2026-01-01T10:00:00Z"),
      endedAt: new Date("2026-01-01T10:03:30Z"),
      sourceLanguage: "pt-BR",
      targetLanguage: "en-US",
      provider: "azure",
    });
    expect(rec.durationSeconds).toBe(210);
    expect(rec.billableUnits).toBe(4);
    expect(rec.estimatedCostCents).toBeGreaterThan(0);
    expect(Object.keys(rec)).not.toContain("transcript");
  });

  it("nunca gera duração negativa", () => {
    const rec = buildUsageRecord({
      organizationId: null,
      sessionId: "s2",
      startedAt: new Date("2026-01-01T10:05:00Z"),
      endedAt: new Date("2026-01-01T10:00:00Z"),
      sourceLanguage: "pt-BR",
      targetLanguage: "es-ES",
      provider: "azure",
    });
    expect(rec.durationSeconds).toBe(0);
  });

  it("alerta em 80% e bloqueia em 100% do limite", () => {
    expect(usageThresholdState(10, 100)).toBe("ok");
    expect(usageThresholdState(85, 100)).toBe("warning");
    expect(usageThresholdState(100, 100)).toBe("blocked");
  });
});
