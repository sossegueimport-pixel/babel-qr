import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  loadConfig: vi.fn(),
  verify: vi.fn(),
  confirm: vi.fn(),
}));
vi.mock("../../src/lib/billing/providers/efi-credentials.server", () => ({ loadEfiConfig: mocks.loadConfig }));
vi.mock("../../src/lib/billing/providers/efi.server", () => ({ efiProvider: { verifyWebhook: mocks.verify } }));
vi.mock("../../src/lib/billing/providers/stripe.server", () => ({ stripeProvider: {} }));
vi.mock("../../src/lib/billing/billing.server", () => ({
  newCorrelationId: () => "test-correlation",
  BillingService: { confirmPayment: mocks.confirm },
}));
vi.mock("../../src/lib/logging", () => ({ logEvent: vi.fn() }));
import { handleProviderWebhook } from "../../src/lib/billing/webhooks.server";

describe("Efí webhook authentication before payment processing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.loadConfig.mockResolvedValue({ webhookHmacSecret: null, enforceIpAllowlist: false });
    mocks.verify.mockResolvedValue({ ok: false, reason: "unsupported_payload" });
  });

  it.each([false, true])("rejects missing secret even with IP enforcement=%s", async (enforceIpAllowlist) => {
    mocks.loadConfig.mockResolvedValue({ webhookHmacSecret: null, enforceIpAllowlist });
    const response = await handleProviderWebhook("efi", new Request("https://example.test/api/public/webhooks/efi/pix", {
      method: "POST", body: '{"pix":[{"txid":"fake"}]}', headers: { "cf-connecting-ip": "34.193.116.226" },
    }));
    expect(response.status).toBe(401);
    expect(mocks.verify).not.toHaveBeenCalled();
    expect(mocks.confirm).not.toHaveBeenCalled();
  });

  it.each(["", "?hmac=wrong"])("rejects missing or incorrect proof: %s", async (query) => {
    mocks.loadConfig.mockResolvedValue({ webhookHmacSecret: "test-only-secret", enforceIpAllowlist: false });
    const response = await handleProviderWebhook("efi", new Request(`https://example.test/api/public/webhooks/efi${query}`, { method: "POST", body: "{}" }));
    expect(response.status).toBe(401);
    expect(mocks.verify).not.toHaveBeenCalled();
    expect(mocks.confirm).not.toHaveBeenCalled();
  });

  it("valid proof reaches payload validation, not payment confirmation for invalid payload", async () => {
    mocks.loadConfig.mockResolvedValue({ webhookHmacSecret: "test-only-secret", enforceIpAllowlist: false });
    const response = await handleProviderWebhook("efi", new Request("https://example.test/api/public/webhooks/efi/pix?hmac=test-only-secret", { method: "POST", body: "{}" }));
    expect(mocks.verify).toHaveBeenCalledOnce();
    expect(response.status).toBe(401);
    expect(mocks.confirm).not.toHaveBeenCalled();
  });
});