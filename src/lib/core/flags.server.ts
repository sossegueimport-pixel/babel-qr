/**
 * CORE / FeatureFlags (servidor) — única porta de leitura e escrita das flags.
 *
 * Fonte única: admin_settings.key = 'feature_flags'.
 * Não existe outra tabela, cache paralelo ou configuração alternativa.
 *
 * Flag NÃO concede acesso: a cadeia Auth → Ownership → Capability →
 * Entitlement → Flag → Credit → Rate Limit continua valendo integralmente.
 */
import { AppError } from "./errors";
import { FEATURE_FLAGS, isFeatureFlag, resolveFlags } from "./flags";
import type { FeatureFlag, FeatureFlagState } from "./flags";
import { logEvent } from "../logging";

type AnyClient = { from: (table: string) => any };

export const FLAGS_SETTINGS_KEY = "feature_flags";

/** Autorização administrativa é sempre resolvida no servidor, nunca pelo cliente. */
export async function isPlatformAdminUser(db: AnyClient, userId: string | null | undefined) {
  if (!userId) return false;
  const { data } = await db
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  return Boolean(data);
}

export async function readFeatureFlags(db: AnyClient): Promise<FeatureFlagState> {
  const { data } = await db
    .from("admin_settings")
    .select("value")
    .eq("key", FLAGS_SETTINGS_KEY)
    .maybeSingle();
  return resolveFlags(data?.value);
}

/** Consulta administrativa: exige administrador autenticado. */
export async function listFeatureFlags(db: AnyClient, userId: string | null | undefined) {
  if (!userId) throw new AppError("unauthorized");
  if (!(await isPlatformAdminUser(db, userId))) throw new AppError("forbidden");
  const flags = await readFeatureFlags(db);
  return { flags, available: [...FEATURE_FLAGS] as FeatureFlag[] };
}

/**
 * Alteração de UMA flag por vez (sem mass assignment).
 * A escrita mescla sobre o estado lido no mesmo instante, mantendo as demais
 * flags intactas mesmo que o cliente esteja com uma tela desatualizada.
 */
export async function setFeatureFlag(
  db: AnyClient,
  input: { userId: string | null | undefined; flag: unknown; value: unknown },
): Promise<{ flags: FeatureFlagState; flag: FeatureFlag; previous: boolean; next: boolean }> {
  if (!input.userId) throw new AppError("unauthorized");
  if (!(await isPlatformAdminUser(db, input.userId))) throw new AppError("forbidden");
  if (!isFeatureFlag(input.flag)) throw new AppError("invalid_input");
  if (typeof input.value !== "boolean") throw new AppError("invalid_input");

  const flag = input.flag;
  const next = input.value;
  const current = await readFeatureFlags(db);
  const previous = current[flag];
  const flags: FeatureFlagState = { ...current, [flag]: next };

  await db.from("admin_settings").upsert({
    key: FLAGS_SETTINGS_KEY,
    value: flags,
    updated_at: new Date().toISOString(),
  });

  await db.from("audit_logs").insert({
    actor_user_id: input.userId,
    action: "FEATURE_FLAG_CHANGED",
    metadata: { flag, previous, next },
  });

  logEvent("FEATURE_FLAG_CHANGED", { flag, previous, next });

  return { flags, flag, previous, next };
}
