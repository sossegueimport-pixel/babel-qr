import { afterEach, describe, expect, it, vi } from "vitest";
import { EFI_ROUTING_ENABLED, resolvePaymentProvider } from "@/lib/billing/provider-resolver";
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
  it("Efí permanece preservada, porém fora do roteamento no MVP", () => {
    expect(EFI_ROUTING_ENABLED).toBe(false);
    expect(typeof efiProvider.createCheckout).toBe("function");
  });

  it("Brasil cobra via Stripe com Pix", () => {
    const r = resolvePaymentProvider({ merchantCountry: "BR", planCode: "PACK_100" });
    expect(r.provider).toBe("stripe");
    expect(r.paymentMethod).toBe("pix");
    expect(r.currency).toBe("BRL");
  });

  it("Brasil aceita cartão quando o cliente escolhe", () => {
    const r = resolvePaymentProvider({
      merchantCountry: "BR",
      planCode: "PACK_100",
      paymentMethod: "card",
    });
    expect(r.provider).toBe("stripe");
    expect(r.paymentMethod).toBe("card");
  });

  it("fora do Brasil cobra via Stripe com cartão", () => {
    const us = resolvePaymentProvider({ merchantCountry: "US", planCode: "PACK_100" });
    expect(us.provider).toBe("stripe");
    expect(us.paymentMethod).toBe("card");

    const pt = resolvePaymentProvider({ merchantCountry: "PT", planCode: "PACK_100" });
    expect(pt.provider).toBe("stripe");
  });

  it("Pix não é oferecido fora do Brasil", () => {
    const r = resolvePaymentProvider({
      merchantCountry: "US",
      planCode: "PACK_100",
      paymentMethod: "pix",
    });
    expect(r.paymentMethod).toBe("card");
  });

  it("país de cobrança sobrepõe o país do cadastro", () => {
    const r = resolvePaymentProvider({
      merchantCountry: "BR",
      billingCountry: "US",
      planCode: "PACK_100",
    });
    expect(r.provider).toBe("stripe");
    expect(r.paymentMethod).toBe("card");
  });
});

describe("BillingService — contratos dos provedores", () => {
  it("aceita o webhook oficial Pix com txid e valor", async () => {
    const verified = await efiProvider.verifyWebhook(
      JSON.stringify({
        pix: [
          {
            endToEndId: "E123",
            txid: "txid-test",
            valor: "5.00",
            horario: "2026-09-01T17:30:00Z",
          },
        ],
      }),
      new Headers({ "content-type": "application/json" }),
    );

    expect(verified).toEqual({
      ok: true,
      eventId: "E123",
      eventType: "pix.received",
      data: { txid: "txid-test", endToEndId: "E123", amountCents: "500", currency: "BRL" },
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

  it("recarga em BRL habilita Pix e cartão e usa metadados canônicos", async () => {
    process.env["Stripe_Chave_secreta"] = "sk_test_example";
    delete process.env["STRIPE_PAYMENT_METHOD_CONFIGURATION_ID"];

    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(JSON.stringify({ id: "cs_test_2", url: "https://checkout.stripe.com/pix" }), {
        status: 200,
      }),
    );
    globalThis.fetch = fetchMock;

    await stripeProvider.createCheckout({
      merchantId: "merchant-3",
      merchantName: "Pousada Bahia",
      merchantEmail: null,
      planCode: "PACK_100",
      planName: "100 minutos",
      planKind: "pass",
      currency: "BRL",
      amountCents: 3000,
      externalPriceId: null,
      correlationId: "correlation-3",
      returnUrl: "https://example.com/painel",
      userId: "user-9",
      orderId: "order-9",
      billingCountry: "BR",
    });

    const body = new URLSearchParams(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.get("mode")).toBe("payment");
    expect(body.getAll("payment_method_types[0]")).toContain("card");
    expect(body.get("payment_method_types[1]")).toBe("pix");
    expect(body.get("client_reference_id")).toBe("user-9");
    expect(body.get("metadata[user_id]")).toBe("user-9");
    expect(body.get("metadata[order_id]")).toBe("order-9");
    expect(body.get("metadata[plan_code]")).toBe("PACK_100");
    expect(body.get("metadata[correlation_id]")).toBe("correlation-3");
    expect(body.get("line_items[0][price_data][recurring][interval]")).toBeNull();
  });

  it("com configuração de métodos da Stripe, a conta é a autoridade dos métodos", async () => {
    process.env["Stripe_Chave_secreta"] = "sk_test_example";
    process.env["STRIPE_PAYMENT_METHOD_CONFIGURATION_ID"] = "pmc_teste";
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(JSON.stringify({ id: "cs_test_pmc", url: "https://checkout.stripe.com/pmc" }), {
        status: 200,
      }),
    );
    globalThis.fetch = fetchMock;

    await stripeProvider.createCheckout({
      merchantId: "merchant-5",
      merchantName: "Pousada Bahia",
      merchantEmail: null,
      planCode: "PACK_100",
      planName: "100 minutos",
      planKind: "pass",
      currency: "BRL",
      amountCents: 3000,
      externalPriceId: null,
      correlationId: "correlation-5",
      returnUrl: "https://example.com/app",
      userId: "user-5",
      orderId: "order-5",
      billingCountry: "BR",
    });

    const body = new URLSearchParams(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.get("payment_method_configuration")).toBe("pmc_teste");
    expect(body.get("payment_method_types[0]")).toBeNull();
    delete process.env["STRIPE_PAYMENT_METHOD_CONFIGURATION_ID"];
  });

  it("configuração de métodos inexistente na conta não bloqueia a recarga: refaz com Pix e cartão", async () => {
    process.env["Stripe_Chave_secreta"] = "sk_test_example";
    process.env["STRIPE_PAYMENT_METHOD_CONFIGURATION_ID"] = "pmc_de_outra_conta";
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: { message: "No such payment_method_configuration: pmc_de_outra_conta" } }),
          { status: 400 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: "cs_retry", url: "https://checkout.stripe.com/retry" }), {
          status: 200,
        }),
      );
    globalThis.fetch = fetchMock;

    const result = await stripeProvider.createCheckout({
      merchantId: "merchant-6",
      merchantName: "Pousada Bahia",
      merchantEmail: null,
      planCode: "pkg_100",
      planName: "100 minutos",
      planKind: "pass",
      currency: "BRL",
      amountCents: 3000,
      externalPriceId: null,
      correlationId: "correlation-6",
      returnUrl: "https://example.com/app",
      userId: "user-6",
      orderId: "order-6",
      billingCountry: "BR",
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const retry = new URLSearchParams(String(fetchMock.mock.calls[1]?.[1]?.body));
    expect(retry.get("payment_method_configuration")).toBeNull();
    expect(retry.get("payment_method_types[0]")).toBe("card");
    expect(retry.get("payment_method_types[1]")).toBe("pix");
    expect(retry.get("line_items[0][price_data][unit_amount]")).toBe("3000");
    expect(result.checkoutUrl).toBe("https://checkout.stripe.com/retry");
    delete process.env["STRIPE_PAYMENT_METHOD_CONFIGURATION_ID"];
  });

  it("chave de testes mantém o ambiente de homologação", () => {
    delete process.env["STRIPE_SECRET_KEY"];
    delete process.env["STRIPE_LIVE_API_KEY"];
    delete process.env["STRIPE_TEST_API_KEY"];
    process.env["Stripe_Chave_secreta"] = "sk_test_example";
    expect(stripeProvider.environment?.()).toBe("homologation");
    process.env["Stripe_Chave_secreta"] = "sk_live_example";
    expect(stripeProvider.environment?.()).toBe("production");
    process.env["Stripe_Chave_secreta"] = "sk_test_example";
  });

  it("chave de teste oficial tem prioridade sobre a legada", () => {
    delete process.env["STRIPE_SECRET_KEY"];
    delete process.env["STRIPE_LIVE_API_KEY"];
    process.env["STRIPE_TEST_API_KEY"] = "sk_test_oficial";
    process.env["Stripe_Chave_secreta"] = "sk_live_legado";
    expect(stripeProvider.environment?.()).toBe("homologation");
    process.env["STRIPE_SECRET_KEY"] = "sk_live_oficial";
    expect(stripeProvider.environment?.()).toBe("production");
    delete process.env["STRIPE_SECRET_KEY"];
    delete process.env["STRIPE_LIVE_API_KEY"];
    delete process.env["STRIPE_TEST_API_KEY"];
  });



  it("não força Pix fora do Brasil", async () => {
    process.env["Stripe_Chave_secreta"] = "sk_test_example";
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(JSON.stringify({ id: "cs_test_3", url: "https://checkout.stripe.com/usd" }), {
        status: 200,
      }),
    );
    globalThis.fetch = fetchMock;

    await stripeProvider.createCheckout({
      merchantId: "merchant-4",
      merchantName: "Global Inn",
      merchantEmail: null,
      planCode: "PACK_100",
      planName: "100 minutes",
      planKind: "pass",
      currency: "USD",
      amountCents: 1000,
      externalPriceId: null,
      correlationId: "correlation-4",
      returnUrl: "https://example.com/painel",
      userId: "user-10",
      orderId: "order-10",
      billingCountry: "US",
    });

    const body = new URLSearchParams(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.get("payment_method_types[1]")).toBeNull();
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
