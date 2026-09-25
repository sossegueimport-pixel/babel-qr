/**
 * Configuração Efí do TouristTalk (app principal).
 *
 * Separação de domínios (Fase 03):
 * - Segredos de infraestrutura (Client ID, Client Secret, certificado, chave
 *   privada, access token) vivem SOMENTE no secret store do Efí mTLS Gateway.
 *   O app não os lê, não os grava e o painel nunca os exibe.
 * - O app guarda só configuração comercial/operacional (chave Pix, ambiente,
 *   URL pública, HMAC do webhook, allowlist) e o necessário para chamar o
 *   gateway (EFI_PIX_PROXY_URL + EFI_PIX_PROXY_TOKEN, no ambiente do servidor).
 */

export interface EfiConfig {
  environment: "production" | "homologation";
  pixKey: string | null;
  webhookHmacSecret: string | null;
  appUrl: string;
  /** Endpoint do gateway mTLS. */
  pixProxyUrl: string | null;
  /** Segredo HMAC compartilhado app ↔ gateway (nunca vai ao cliente). */
  pixProxyToken: string | null;
  webhookUrl: string;
  enforceIpAllowlist: boolean;
}

export interface EfiSettingsInput {
  environment: "production" | "homologation";
  pixKey: string | null;
  webhookHmacSecret: string | null;
  appUrl: string | null;
  enforceIpAllowlist: boolean;
}

type Stored = Partial<Record<keyof EfiSettingsInput, unknown>>;

/** Campos que nunca podem permanecer no banco do app. */
export const FORBIDDEN_STORED_KEYS = [
  "productionClientId",
  "productionClientSecret",
  "productionCertificate",
  "homologationClientId",
  "homologationClientSecret",
  "homologationCertificate",
  "pixProxyToken",
] as const;

const CACHE_MS = 30_000;
let cache: { at: number; value: Stored } | null = null;

export function invalidateEfiConfigCache() {
  cache = null;
}

async function readStored(): Promise<Stored> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.value;
  if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]) return {};
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("provider_credentials")
      .select("config")
      .eq("provider", "efi")
      .maybeSingle();
    const value = (data?.config ?? {}) as Stored;
    cache = { at: Date.now(), value };
    return value;
  } catch {
    return {};
  }
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function buildWebhookUrl(appUrl: string, hmacSecret: string | null) {
  const base = `${appUrl.replace(/\/+$/, "")}/api/public/webhooks/efi`;
  // "ignorar" evita que o sufixo /pix acrescentado pela Efí quebre a query string.
  return hmacSecret
    ? `${base}?hmac=${encodeURIComponent(hmacSecret)}&ignorar=`
    : `${base}?ignorar=`;
}

export async function loadEfiConfig(): Promise<EfiConfig> {
  const stored = await readStored();
  const envStored = str(stored.environment);
  const environment: EfiConfig["environment"] =
    envStored === "homologation" || envStored === "production"
      ? envStored
      : process.env["EFI_ENVIRONMENT"] === "production"
        ? "production"
        : "homologation";
  const webhookHmacSecret =
    str(stored.webhookHmacSecret) ??
    str(process.env["EFI_WEBHOOK_SECRET"]) ??
    str(process.env["HMAC_SECRET"]);
  const appUrl =
    str(stored.appUrl) ?? str(process.env["NEXT_PUBLIC_APP_URL"]) ?? "https://touristtalk.com.br";
  return {
    environment,
    pixKey: str(stored.pixKey) ?? str(process.env["EFI_PIX_KEY"]),
    webhookHmacSecret,
    appUrl,
    pixProxyUrl: str(process.env["EFI_PIX_PROXY_URL"]),
    pixProxyToken: str(process.env["EFI_PIX_PROXY_TOKEN"]),
    webhookUrl:
      str(process.env["EFI_NOTIFICATION_URL"]) ?? buildWebhookUrl(appUrl, webhookHmacSecret),
    enforceIpAllowlist:
      stored.enforceIpAllowlist === undefined
        ? process.env["EFI_ENFORCE_IP_ALLOWLIST"] === "true"
        : Boolean(stored.enforceIpAllowlist),
  };
}

function mask(value: string | null) {
  if (!value) return null;
  if (value.length <= 8) return `${value.slice(0, 2)}••••`;
  return `${value.slice(0, 4)}••••${value.slice(-4)}`;
}

type Status = "CONFIGURED" | "NOT CONFIGURED" | "UNKNOWN";

/**
 * Visão do painel: somente status. Os estados de credencial/certificado vêm
 * do próprio gateway (health assinado); o app nunca os conhece.
 */
export async function getEfiConfigStatus() {
  const config = await loadEfiConfig();
  const gatewayConfigured = Boolean(config.pixProxyUrl && config.pixProxyToken);
  let gateway: {
    reachable: boolean;
    environment: string | null;
    sandbox: Status;
    production: Status;
    certificate: Status;
    error: string | null;
  } = {
    reachable: false,
    environment: null,
    sandbox: "UNKNOWN",
    production: "UNKNOWN",
    certificate: "UNKNOWN",
    error: gatewayConfigured ? null : "gateway_not_configured",
  };
  if (gatewayConfigured) {
    try {
      const { getGatewayHealth } = await import("./efi.server");
      const h = await getGatewayHealth();
      const creds: Status = h.credentialsConfigured ? "CONFIGURED" : "NOT CONFIGURED";
      gateway = {
        reachable: true,
        environment: h.environment,
        sandbox: h.environment === "homologation" ? creds : "NOT CONFIGURED",
        production: h.environment === "production" ? creds : "NOT CONFIGURED",
        certificate: h.certificateLoaded ? "CONFIGURED" : "NOT CONFIGURED",
        error: null,
      };
    } catch (e) {
      gateway.error = (e as { code?: string }).code ?? "gateway_unreachable";
    }
  }
  return {
    environment: config.environment,
    appUrl: config.appUrl,
    webhookUrl: config.webhookUrl.replace(/hmac=[^&]*/, "hmac=••••"),
    enforceIpAllowlist: config.enforceIpAllowlist,
    pixKey: mask(config.pixKey),
    hasWebhookHmacSecret: Boolean(config.webhookHmacSecret),
    gatewayConfigured,
    gateway,
    environmentMatches: gateway.environment === null || gateway.environment === config.environment,
    ready: Boolean(
      config.pixKey && gatewayConfigured && gateway.reachable && gateway.certificate === "CONFIGURED",
    ),
  };
}

/** Grava só configuração comercial. Campos vazios preservam o valor anterior. */
export async function saveEfiConfig(input: EfiSettingsInput, actorUserId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const previous = await readStored();
  const keep = (next: string | null, key: keyof EfiSettingsInput) => next ?? str(previous[key]);
  const config: Stored = {
    environment: input.environment,
    pixKey: keep(input.pixKey, "pixKey"),
    webhookHmacSecret: keep(input.webhookHmacSecret, "webhookHmacSecret"),
    appUrl: keep(input.appUrl, "appUrl"),
    enforceIpAllowlist: input.enforceIpAllowlist,
  };
  const { error } = await supabaseAdmin.from("provider_credentials").upsert(
    {
      provider: "efi",
      config: config as never,
      updated_at: new Date().toISOString(),
      updated_by: actorUserId,
    },
    { onConflict: "provider" },
  );
  if (error) throw new Error("Não foi possível salvar a configuração.");
  invalidateEfiConfigCache();
  await supabaseAdmin.from("audit_logs").insert({
    actor_user_id: actorUserId,
    action: "PROVIDER_SETTINGS_UPDATED",
    metadata: { provider: "efi", environment: input.environment },
  });
  return getEfiConfigStatus();
}
