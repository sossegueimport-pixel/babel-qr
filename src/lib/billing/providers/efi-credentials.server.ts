/**
 * Fonte única de verdade das credenciais da Efí.
 *
 * Ordem de precedência: registro no banco (`provider_credentials`, gerenciado
 * pelo painel Admin) → variáveis de ambiente do servidor. Os valores nunca
 * saem do servidor: o painel só recebe máscaras e o status de configuração.
 */

export interface EfiConfig {
  environment: "production" | "homologation";
  clientId: string | null;
  clientSecret: string | null;
  pixKey: string | null;
  /** Certificado mTLS (PEM contendo certificado + chave privada), exigido pela API Pix. */
  certificatePem: string | null;
  webhookHmacSecret: string | null;
  baseUrl: string;
  appUrl: string;
  /** Endpoint server-side que termina mTLS antes de falar com a API Pix. */
  pixProxyUrl: string | null;
  /** Token interno opcional entre o app e o proxy; nunca é exposto ao cliente. */
  pixProxyToken: string | null;
  /** URL de notificação enviada à Efí em cada cobrança (registro automático). */
  webhookUrl: string;
  enforceIpAllowlist: boolean;
  source: "database" | "environment";

}

export interface EfiCredentialInput {
  environment: "production" | "homologation";
  productionClientId: string | null;
  productionClientSecret: string | null;
  productionCertificate: string | null;
  homologationClientId: string | null;
  homologationClientSecret: string | null;
  homologationCertificate: string | null;
  pixKey: string | null;
  webhookHmacSecret: string | null;
  appUrl: string | null;
  enforceIpAllowlist: boolean;
}

type StoredEfi = Partial<Record<keyof EfiCredentialInput, unknown>> & {
  pixProxyUrl?: unknown;
  pixProxyToken?: unknown;
};

/**
 * API Pix da Efí — único caminho de cobrança brasileiro do TouristTalk.
 * A API de Cobranças (cobrancas.api.efipay.com.br) NÃO deve ser usada aqui.
 */
const PRODUCTION_BASE = "https://pix.api.efipay.com.br";
const HOMOLOGATION_BASE = "https://pix-h.api.efipay.com.br";
const CACHE_MS = 30_000;

let cache: { at: number; value: StoredEfi } | null = null;


/** Invalida o cache após uma gravação no painel. */
export function invalidateEfiConfigCache() {
  cache = null;
}

async function readStored(): Promise<StoredEfi> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.value;
  // Sem chave de serviço não há cofre no banco: usa apenas o ambiente.
  if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]) return {};
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("provider_credentials")
      .select("config")
      .eq("provider", "efi")
      .maybeSingle();
    const value = (data?.config ?? {}) as StoredEfi;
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
  // O parâmetro "ignorar" é exigido pela Efí para que o sufixo /pix não
  // quebre a query string quando ela concatena o caminho na notificação.
  return hmacSecret
    ? `${base}?hmac=${encodeURIComponent(hmacSecret)}&ignorar=`
    : `${base}?ignorar=`;
}

/** Carrega a configuração efetiva (banco com fallback para ambiente). */
export async function loadEfiConfig(): Promise<EfiConfig> {
  const stored = await readStored();
  const envName =
    str(stored.environment) === "homologation" || str(stored.environment) === "production"
      ? (str(stored.environment) as "production" | "homologation")
      : process.env["EFI_ENVIRONMENT"] === "homologation"
        ? "homologation"
        : "production";

  const fromDb =
    envName === "production"
      ? {
          clientId: str(stored.productionClientId),
          clientSecret: str(stored.productionClientSecret),
          certificate: str(stored.productionCertificate),
        }
      : {
          clientId: str(stored.homologationClientId),
          clientSecret: str(stored.homologationClientSecret),
          certificate: str(stored.homologationCertificate),
        };

  const clientId = fromDb.clientId ?? str(process.env["EFI_CLIENT_ID"]);
  const clientSecret = fromDb.clientSecret ?? str(process.env["EFI_CLIENT_SECRET"]);
  const certificatePem =
    fromDb.certificate ??
    str(
      envName === "production"
        ? process.env["EFI_CERTIFICATE_PROD"]
        : process.env["EFI_CERTIFICATE_HML"],
    ) ??
    str(process.env["EFI_CERTIFICATE"]);
  const pixKey = str(stored.pixKey) ?? str(process.env["EFI_PIX_KEY"]);
  const webhookHmacSecret =
    str(stored.webhookHmacSecret) ??
    str(process.env["EFI_WEBHOOK_SECRET"]) ??
    str(process.env["HMAC_SECRET"]);
  const appUrl =
    str(stored.appUrl) ?? str(process.env["NEXT_PUBLIC_APP_URL"]) ?? "https://touristtalk.com.br";
  const baseUrl =
    str(process.env["EFI_BASE_URL"]) ??
    (envName === "production" ? PRODUCTION_BASE : HOMOLOGATION_BASE);
  // O certificado mTLS fica no proxy dedicado; o Worker só conhece seu endpoint.
  const pixProxyUrl = str(stored.pixProxyUrl) ?? str(process.env["EFI_PIX_PROXY_URL"]);
  const pixProxyToken = str(process.env["EFI_PIX_PROXY_TOKEN"]);

  return {
    environment: envName,
    clientId,
    clientSecret,
    pixKey,
    certificatePem,
    webhookHmacSecret,
    baseUrl,
    appUrl,
    pixProxyUrl,
    pixProxyToken,
    webhookUrl:
      str(process.env["EFI_NOTIFICATION_URL"]) ?? buildWebhookUrl(appUrl, webhookHmacSecret),
    enforceIpAllowlist:
      stored.enforceIpAllowlist === undefined
        ? process.env["EFI_ENFORCE_IP_ALLOWLIST"] === "true"
        : Boolean(stored.enforceIpAllowlist),
    source: fromDb.clientId ? "database" : "environment",
  };
}


function mask(value: string | null) {
  if (!value) return null;
  if (value.length <= 8) return `${value.slice(0, 2)}••••`;
  return `${value.slice(0, 4)}••••${value.slice(-4)}`;
}

/** Visão segura para o painel Admin: nunca devolve segredos completos. */
export async function getEfiConfigStatus() {
  const stored = await readStored();
  const config = await loadEfiConfig();
  return {
    environment: config.environment,
    appUrl: config.appUrl,
    baseUrl: config.baseUrl,
    webhookUrl: config.webhookUrl.replace(/hmac=[^&]*/, "hmac=••••"),
    enforceIpAllowlist: config.enforceIpAllowlist,
    source: config.source,
    productionClientId: mask(str(stored.productionClientId) ?? str(process.env["EFI_CLIENT_ID"])),
    hasProductionClientSecret: Boolean(
      str(stored.productionClientSecret) ?? str(process.env["EFI_CLIENT_SECRET"]),
    ),
    homologationClientId: mask(str(stored.homologationClientId)),
    hasHomologationClientSecret: Boolean(str(stored.homologationClientSecret)),
    pixKey: mask(config.pixKey),
    hasWebhookHmacSecret: Boolean(config.webhookHmacSecret),
    ready: Boolean(config.clientId && config.clientSecret),
  };
}

/**
 * Grava as credenciais. Campos vazios preservam o valor anterior — assim o
 * admin pode alterar só a chave Pix sem redigitar os segredos.
 */
export async function saveEfiConfig(input: EfiCredentialInput, actorUserId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const previous = await readStored();
  const keep = (next: string | null, key: keyof EfiCredentialInput) => next ?? str(previous[key]);

  const config: StoredEfi = {
    environment: input.environment,
    productionClientId: keep(input.productionClientId, "productionClientId"),
    productionClientSecret: keep(input.productionClientSecret, "productionClientSecret"),
    homologationClientId: keep(input.homologationClientId, "homologationClientId"),
    homologationClientSecret: keep(input.homologationClientSecret, "homologationClientSecret"),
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
  if (error) throw new Error("Não foi possível salvar as credenciais.");

  invalidateEfiConfigCache();
  await supabaseAdmin.from("audit_logs").insert({
    actor_user_id: actorUserId,
    action: "PROVIDER_CREDENTIALS_UPDATED",
    metadata: { provider: "efi", environment: input.environment },
  });
  return getEfiConfigStatus();
}
