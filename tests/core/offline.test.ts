import { describe, expect, it } from "vitest";
import { decideMode, LOCAL_TRANSPORT_PREFERENCE } from "@/lib/core/connectivity";
import { LocalCommunicationService } from "@/lib/core/communication/local/service";
import type { LocalTransport } from "@/lib/core/communication/local/types";
import {
  canonicalize,
  verifyOfflineLicense,
  offlineLicenseMessage,
  type OfflineLicensePayload,
} from "@/lib/core/offline/license";
import {
  checkPackBeforeInstall,
  sha256Hex,
  shouldUpdate,
  type OfflinePackManifest,
} from "@/lib/core/offline/packages";
import { SyncService, isSyncSafe, type SyncEvent } from "@/lib/core/offline/sync";
import { canUseOffline, type OfflineEntitlement } from "@/lib/core/entitlements";
import { buildUsageRecord } from "@/lib/core/usage";
import { TranslationService } from "@/lib/core/translation/service";
import type { OfflineTranslationProvider, TranslationProvider } from "@/lib/core/translation/types";

const NOW = new Date("2026-01-10T12:00:00.000Z");

function toBase64Url(bytes: ArrayBuffer) {
  const bin = String.fromCharCode(...new Uint8Array(bytes));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function signedLicense(overrides: Partial<OfflineLicensePayload> = {}) {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, [
    "sign",
    "verify",
  ]);
  const payload: OfflineLicensePayload = {
    licenseId: "lic_1",
    userId: "u1",
    organizationId: "org1",
    plan: "offline_30d",
    deviceId: "dev-1",
    languages: ["pt-BR", "en-US"],
    validFrom: "2026-01-01T00:00:00.000Z",
    validUntil: "2026-02-01T00:00:00.000Z",
    nonce: "n1",
    ...overrides,
  };
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    pair.privateKey,
    new TextEncoder().encode(canonicalize(payload)),
  );
  const publicKeyJwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
  return {
    license: { payload, signature: toBase64Url(signature), algorithm: "ECDSA_P256_SHA256" as const },
    publicKeyJwk,
  };
}

describe("connectivity", () => {
  it("prefere online quando há Internet", () => {
    expect(decideMode({ online: true }).mode).toBe("online");
    expect(decideMode({ online: false }).mode).toBe("local");
  });

  it("mantém a ordem Wi-Fi → Wi-Fi Direct → Bluetooth", () => {
    expect([...LOCAL_TRANSPORT_PREFERENCE]).toEqual(["wifi_local", "wifi_direct", "bluetooth"]);
  });
});

describe("LocalCommunicationService", () => {
  const fake = (id: LocalTransport["id"], available: boolean): LocalTransport => ({
    id,
    probe: async () => ({ available, runtimes: ["native"] }),
    connect: async () => ({ transport: id, send: () => {}, close: async () => {} }),
  });

  it("escolhe o melhor transporte disponível", async () => {
    const t = await LocalCommunicationService.selectTransport([
      fake("bluetooth", true),
      fake("wifi_direct", true),
    ]);
    expect(t?.id).toBe("wifi_direct");
  });

  it("não inventa transporte quando nada é suportado", async () => {
    const t = await LocalCommunicationService.selectTransport([fake("bluetooth", false)]);
    expect(t).toBeNull();
  });

  it("transportes reais do navegador declaram necessidade de app nativo", async () => {
    const reports = await LocalCommunicationService.capabilities();
    expect(reports.every((r) => !r.availability.available)).toBe(true);
  });
});

describe("licença offline", () => {
  it("aceita licença assinada e válida", async () => {
    const { license, publicKeyJwk } = await signedLicense();
    const res = await verifyOfflineLicense(license, {
      publicKeyJwk,
      deviceId: "dev-1",
      languagePair: "pt-BR:en-US",
      now: NOW,
    });
    expect(res.valid).toBe(true);
  });

  it("rejeita assinatura adulterada", async () => {
    const { license, publicKeyJwk } = await signedLicense();
    const tampered = {
      ...license,
      payload: { ...license.payload, validUntil: "2030-01-01T00:00:00.000Z" },
    };
    const res = await verifyOfflineLicense(tampered, {
      publicKeyJwk,
      deviceId: "dev-1",
      now: NOW,
    });
    expect(res).toEqual({ valid: false, reason: "bad_signature" });
  });

  it("rejeita outro aparelho, expirada e revogada", async () => {
    const { license, publicKeyJwk } = await signedLicense();
    expect(
      await verifyOfflineLicense(license, { publicKeyJwk, deviceId: "dev-2", now: NOW }),
    ).toEqual({ valid: false, reason: "device_mismatch" });
    expect(
      await verifyOfflineLicense(license, {
        publicKeyJwk,
        deviceId: "dev-1",
        now: new Date("2026-03-01T00:00:00.000Z"),
      }),
    ).toEqual({ valid: false, reason: "expired" });
    expect(
      await verifyOfflineLicense(license, {
        publicKeyJwk,
        deviceId: "dev-1",
        now: NOW,
        revokedLicenseIds: ["lic_1"],
      }),
    ).toEqual({ valid: false, reason: "revoked" });
  });

  it("explica a expiração de forma amigável", () => {
    expect(offlineLicenseMessage("expired")).toContain("expirou");
  });
});

describe("pacotes offline", () => {
  const bytes = new TextEncoder().encode("modelo-falso").buffer as ArrayBuffer;

  async function manifest(over: Partial<OfflinePackManifest> = {}): Promise<OfflinePackManifest> {
    return {
      languagePair: "pt-BR:en-US",
      version: "2.1.0",
      provider: "tbd",
      platform: "android",
      architecture: "arm64",
      sizeBytes: 12,
      minimumAppVersion: "1.0.0",
      components: ["stt", "translation", "tts"],
      checksum: await sha256Hex(bytes),
      signature: "sig",
      downloadUrl: "https://cdn.example/pack.bin",
      releaseDate: "2026-01-01",
      status: "active",
      ...over,
    };
  }

  const ctx = {
    platform: "android" as const,
    appVersion: "1.2.0",
    verifySignature: async () => true,
  };

  it("instala apenas pacote íntegro, assinado e compatível", async () => {
    expect(await checkPackBeforeInstall(await manifest(), bytes, ctx)).toEqual({ ok: true });
  });

  it("bloqueia checksum, assinatura, revogação e plataforma", async () => {
    const bad = (await sha256Hex(bytes)).replace(/.$/, "0");
    expect(await checkPackBeforeInstall(await manifest({ checksum: bad }), bytes, ctx)).toEqual({
      ok: false,
      reason: "checksum_mismatch",
    });
    expect(
      await checkPackBeforeInstall(await manifest(), bytes, {
        ...ctx,
        verifySignature: async () => false,
      }),
    ).toEqual({ ok: false, reason: "bad_signature" });
    expect(
      await checkPackBeforeInstall(await manifest({ status: "revoked" }), bytes, ctx),
    ).toEqual({ ok: false, reason: "revoked" });
    expect(await checkPackBeforeInstall(await manifest({ platform: "ios" }), bytes, ctx)).toEqual({
      ok: false,
      reason: "incompatible_platform",
    });
  });

  it("nunca troca versão válida por versão pior ou revogada", async () => {
    expect(shouldUpdate("2.1.0", await manifest({ version: "2.0.9" }))).toBe(false);
    expect(shouldUpdate("2.1.0", await manifest({ version: "2.2.0" }))).toBe(true);
    expect(shouldUpdate(null, await manifest({ status: "revoked" }))).toBe(false);
  });
});

describe("sincronização", () => {
  const base: SyncEvent = {
    eventId: "e1",
    type: "usage",
    deviceId: "dev-1",
    sessionId: "s1",
    occurredAt: "2026-01-10T10:00:00.000Z",
    payload: { durationSeconds: 90, mode: "offline" },
  };

  it("rejeita conteúdo de conversa e segredo", () => {
    expect(isSyncSafe(base)).toBe(true);
    expect(isSyncSafe({ ...base, payload: { transcript: "oi" } })).toBe(false);
    expect(isSyncSafe({ ...base, payload: { azure_key: "x" } })).toBe(false);
  });

  it("é idempotente por eventId", async () => {
    const res = await SyncService.flush([base, { ...base }], {
      push: async (events) => ({ acceptedIds: events.map((e) => e.eventId) }),
    });
    expect(res.sent).toBe(1);
    expect(res.pending).toHaveLength(0);
  });

  it("mantém pendências quando o envio falha", async () => {
    const res = await SyncService.flush([base], {
      push: async () => {
        throw new Error("offline");
      },
    });
    expect(res.pending).toHaveLength(1);
  });
});

describe("entitlement e custo offline", () => {
  const ent: OfflineEntitlement = {
    userId: "u1",
    organizationId: "org1",
    planCode: "offline_30d",
    deviceId: "dev-1",
    languages: ["pt-BR", "en-US"],
    validFrom: "2026-01-01T00:00:00.000Z",
    validUntil: "2026-02-01T00:00:00.000Z",
    status: "active",
    maxDevices: 2,
  };

  it("autoriza por período, não por frase", () => {
    expect(canUseOffline(ent, { deviceCount: 1, languagePair: "pt-BR:en-US" }, NOW).allowed).toBe(
      true,
    );
    expect(canUseOffline(ent, { deviceCount: 3 }, NOW)).toEqual({
      allowed: false,
      reason: "device_limit",
    });
    expect(canUseOffline(ent, { deviceCount: 1 }, new Date("2026-03-01T00:00:00.000Z"))).toEqual({
      allowed: false,
      reason: "expired",
    });
  });

  it("não cria custo de Azure no uso offline", () => {
    const rec = buildUsageRecord({
      organizationId: "org1",
      sessionId: "s1",
      startedAt: new Date("2026-01-10T10:00:00.000Z"),
      endedAt: new Date("2026-01-10T10:03:00.000Z"),
      sourceLanguage: "pt-BR",
      targetLanguage: "en-US",
      provider: "offline",
      mode: "offline",
    });
    expect(rec.billableUnits).toBe(3);
    expect(rec.estimatedCostCents).toBe(0);
  });
});

describe("TranslationService", () => {
  const online: TranslationProvider = {
    id: "azure",
    mode: "online",
    capabilities: {
      speechToText: true,
      textTranslation: true,
      textToSpeech: true,
      streaming: true,
      requiresInternet: true,
    },
    supportedPairs: async () => ["*"],
    isReady: async () => true,
    translate: async (r) => ({ ...r, translated: "ok", mode: "online", providerId: "azure" }),
  };
  const offline: OfflineTranslationProvider = {
    id: "offline-tbd",
    mode: "offline",
    capabilities: {
      speechToText: true,
      textTranslation: true,
      textToSpeech: true,
      streaming: false,
      requiresInternet: false,
    },
    supportedPairs: async () => ["pt-BR:en-US"],
    isReady: async () => true,
    translate: async (r) => ({ ...r, translated: "ok", mode: "offline", providerId: "offline-tbd" }),
    installedPacks: async () => ["pt-BR:en-US"],
    installPack: async () => {},
    removePack: async () => {},
  };

  it("usa o Azure quando há Internet", async () => {
    const p = await TranslationService.resolveProvider(
      { online, offline },
      { connectivity: { online: true }, offlineLicenseValid: true },
    );
    expect(p.id).toBe("azure");
  });

  it("cai para offline apenas com licença válida", async () => {
    const p = await TranslationService.resolveProvider(
      { online, offline },
      { connectivity: { online: false }, offlineLicenseValid: true },
    );
    expect(p.mode).toBe("offline");
    await expect(
      TranslationService.resolveProvider(
        { online, offline },
        { connectivity: { online: false }, offlineLicenseValid: false },
      ),
    ).rejects.toThrow();
  });
});
