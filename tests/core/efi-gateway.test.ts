import { afterEach, describe, expect, it, vi } from "vitest";
import {
  parseCreateCharge,
  signRequest,
  verifyRequest,
  SIGNATURE_WINDOW_MS,
} from "@/lib/billing/providers/efi-gateway-protocol";
import { efiProvider } from "@/lib/billing/providers/efi.server";

const SECRET = "s".repeat(40);
const TXID = "a".repeat(32);

function headersOf(h: Record<string, string>) {
  return new Headers(h);
}
function nonceStore() {
  const s = new Set<string>();
  return (id: string) => (s.has(id) ? true : (s.add(id), false));
}

describe("Gateway Efí — autenticação HMAC anti-replay", () => {
  it("aceita assinatura válida", async () => {
    const h = await signRequest(SECRET, { method: "POST", path: "/v1/pix/charges", body: "{}" });
    const r = await verifyRequest(SECRET, {
      method: "POST", path: "/v1/pix/charges", body: "{}", headers: headersOf(h), seen: nonceStore(),
    });
    expect(r.ok).toBe(true);
  });

  it("rejeita body, path ou método adulterado", async () => {
    const h = await signRequest(SECRET, { method: "POST", path: "/v1/pix/charges", body: "{}" });
    for (const p of [
      { method: "POST", path: "/v1/pix/charges", body: '{"x":1}' },
      { method: "GET", path: "/v1/pix/charges", body: "{}" },
      { method: "POST", path: "/v1/health", body: "{}" },
    ]) {
      const r = await verifyRequest(SECRET, { ...p, headers: headersOf(h), seen: nonceStore() });
      expect(r).toEqual({ ok: false, reason: "bad_signature" });
    }
  });

  it("rejeita segredo errado, timestamp fora da janela e replay", async () => {
    const h = await signRequest("x".repeat(40), { method: "GET", path: "/v1/health", body: "" });
    expect((await verifyRequest(SECRET, { method: "GET", path: "/v1/health", body: "", headers: headersOf(h), seen: nonceStore() })).ok).toBe(false);

    const old = await signRequest(SECRET, { method: "GET", path: "/v1/health", body: "", now: Date.now() - SIGNATURE_WINDOW_MS - 1000 });
    expect(await verifyRequest(SECRET, { method: "GET", path: "/v1/health", body: "", headers: headersOf(old), seen: nonceStore() }))
      .toEqual({ ok: false, reason: "stale_timestamp" });

    const seen = nonceStore();
    const once = await signRequest(SECRET, { method: "GET", path: "/v1/health", body: "" });
    expect((await verifyRequest(SECRET, { method: "GET", path: "/v1/health", body: "", headers: headersOf(once), seen })).ok).toBe(true);
    expect(await verifyRequest(SECRET, { method: "GET", path: "/v1/health", body: "", headers: headersOf(once), seen }))
      .toEqual({ ok: false, reason: "replay" });
  });

  it("rejeita cabeçalhos ausentes", async () => {
    expect(await verifyRequest(SECRET, { method: "GET", path: "/v1/health", body: "", headers: new Headers(), seen: nonceStore() }))
      .toEqual({ ok: false, reason: "missing_headers" });
  });
});

describe("Gateway Efí — schema fechado da cobrança", () => {
  it("aceita somente txid + amountCents + pixKey", () => {
    expect(parseCreateCharge({ txid: TXID, amountCents: 500, pixKey: "pix@example.com" })).not.toBeNull();
    expect(parseCreateCharge({ txid: TXID, amountCents: 500, pixKey: "k@x.com", planName: "x" })).toBeNull();
    expect(parseCreateCharge({ txid: TXID, amountCents: 500, pixKey: "k@x.com", url: "https://evil" })).toBeNull();
    expect(parseCreateCharge({ txid: "curto", amountCents: 500, pixKey: "k@x.com" })).toBeNull();
    expect(parseCreateCharge({ txid: TXID, amountCents: 5.5, pixKey: "k@x.com" })).toBeNull();
    expect(parseCreateCharge({ txid: TXID, amountCents: 0, pixKey: "k@x.com" })).toBeNull();
    expect(parseCreateCharge([TXID])).toBeNull();
  });
});

describe("App → Gateway", () => {
  const originalFetch = globalThis.fetch;
  const originalEnv = { ...process.env };
  afterEach(() => {
    globalThis.fetch = originalFetch;
    process.env = { ...originalEnv };
  });

  it("fica desabilitado sem gateway configurado", async () => {
    delete process.env["SUPABASE_SERVICE_ROLE_KEY"];
    process.env["EFI_PIX_KEY"] = "pix@example.com";
    delete process.env["EFI_PIX_PROXY_URL"];
    delete process.env["EFI_PIX_PROXY_TOKEN"];
    expect(await efiProvider.isConfigured()).toBe(false);
  });

  it("assina as chamadas, não envia planName e nunca envia credenciais Efí", async () => {
    delete process.env["SUPABASE_SERVICE_ROLE_KEY"];
    process.env["EFI_PIX_KEY"] = "pix@example.com";
    process.env["EFI_PIX_PROXY_URL"] = "https://gw.example.com";
    process.env["EFI_PIX_PROXY_TOKEN"] = SECRET;
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify({ txid: TXID, status: "ATIVA", createdAt: null, expiresInSeconds: 1800, location: "loc" }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ qrcode: "000201", imagemQrcode: null }), { status: 200 }));
    globalThis.fetch = fetchMock;

    const result = await efiProvider.createCheckout({
      merchantId: "m", merchantName: "Hotel", merchantEmail: "m@x.com", planCode: "pkg_100",
      planName: "Pacote 100", planKind: "pass", currency: "BRL", amountCents: 3000,
      correlationId: "c", returnUrl: "https://x", existingExternalId: TXID,
    });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://gw.example.com/v1/pix/charges");
    const body = String(init?.body);
    expect(JSON.parse(body)).toEqual({ txid: TXID, amountCents: 3000, pixKey: "pix@example.com" });
    const h = new Headers(init?.headers);
    const v = await verifyRequest(SECRET, { method: "POST", path: "/v1/pix/charges", body, headers: h, seen: nonceStore() });
    expect(v.ok).toBe(true);
    expect(h.get("authorization")).toBeNull();
    expect(fetchMock.mock.calls[1]![0]).toBe(`https://gw.example.com/v1/pix/charges/${TXID}/qrcode`);
    expect(result.details?.["pixCopiaECola"]).toBe("000201");
  });
});
