/**
 * CORE / FeatureFlags — disponibilidade global de recursos que geram custo.
 *
 * Flag NÃO é autorização: ela só diz se o recurso está ligado na plataforma.
 * A decisão real de acesso continua sendo AUTH + OWNERSHIP + ENTITLEMENT +
 * CAPABILITY + FLAG + RATE LIMIT (ver core/authorization.server.ts).
 */
export type FeatureFlag =
  | "TRANSLATION_ENABLED"
  | "DEMO_ENABLED"
  | "OFFLINE_ENABLED"
  | "PAYMENTS_ENABLED"
  | "REAL_PAYMENTS_ENABLED"
  | "REFERRALS_ENABLED"
  | "JEV_REFERRAL_RISK_ENABLED"
  | "AUTO_MARGIN_ENABLED";

export const FEATURE_FLAGS: readonly FeatureFlag[] = [
  "TRANSLATION_ENABLED",
  "DEMO_ENABLED",
  "OFFLINE_ENABLED",
  "PAYMENTS_ENABLED",
  "REAL_PAYMENTS_ENABLED",
  "REFERRALS_ENABLED",
  "JEV_REFERRAL_RISK_ENABLED",
  "AUTO_MARGIN_ENABLED",
] as const;

/**
 * Estado inicial obrigatório: tradução desligada (nenhum custo Azure) e
 * pagamento real desligado (nenhuma cobrança em produção).
 */
export const FEATURE_FLAG_DEFAULTS: Record<FeatureFlag, boolean> = {
  TRANSLATION_ENABLED: false,
  DEMO_ENABLED: true,
  OFFLINE_ENABLED: false,
  PAYMENTS_ENABLED: false,
  REAL_PAYMENTS_ENABLED: false,
  REFERRALS_ENABLED: false,
  // Jev = sinal auxiliar de risco em indicações; nasce desligado.
  JEV_REFERRAL_RISK_ENABLED: false,
  // Recalcular preço é sempre permitido; PUBLICAR automaticamente não.
  AUTO_MARGIN_ENABLED: false,
};


export type FeatureFlagState = Record<FeatureFlag, boolean>;

export function isFeatureFlag(value: unknown): value is FeatureFlag {
  return typeof value === "string" && (FEATURE_FLAGS as readonly string[]).includes(value);
}

/** Normaliza o que está guardado em admin_settings, sem confiar no formato. */
export function resolveFlags(stored: unknown): FeatureFlagState {
  const raw = (stored ?? {}) as Record<string, unknown>;
  const out = { ...FEATURE_FLAG_DEFAULTS };
  for (const flag of FEATURE_FLAGS) {
    const value = raw[flag];
    if (typeof value === "boolean") out[flag] = value;
  }
  return out;
}

/**
 * Regra dura: a demonstração NUNCA supera a trava global.
 * DEMO_ENABLED=true com TRANSLATION_ENABLED=false continua bloqueado.
 */
export function translationAvailable(
  flags: FeatureFlagState,
  opts: { demo?: boolean } = {},
): boolean {
  if (!flags.TRANSLATION_ENABLED) return false;
  if (opts.demo && !flags.DEMO_ENABLED) return false;
  return true;
}
