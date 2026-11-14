import { AppError } from "./errors";
import { decideCapability, capabilityMessage } from "./capabilities";
import type { CapabilityDecision } from "./capabilities";
import { permissionsFor } from "./rbac";
import { loadCapabilityContext, resolveMerchantContext } from "./entitlement.server";
import { getWallet } from "./credits/credits.server";
import { rateLimiter } from "./rate-limit";
import { hashClient } from "../sessions.server";
import { logEvent } from "../logging";

type AnyClient = { from: (table: string) => any };

export type TranslationDenyReason =
  | "unauthenticated"
  | "ownership"
  | "entitlement"
  | "capability"
  | "feature_disabled"
  | "credits"
  | "rate_limited";

export type TranslationAccessDecision =
  | { allowed: true }
  | { allowed: false; reason: TranslationDenyReason };

/** Única ordem de decisão para qualquer operação que possa gerar custo Azure. */
export function decideTranslationAccess(input: {
  authenticated: boolean;
  ownsSession: boolean;
  capability: CapabilityDecision;
  featureEnabled: boolean;
  walletActive: boolean;
  rateAllowed: boolean;
}): TranslationAccessDecision {
  if (!input.authenticated) return { allowed: false, reason: "unauthenticated" };
  if (!input.ownsSession) return { allowed: false, reason: "ownership" };
  if (!input.capability.allowed) {
    return {
      allowed: false,
      reason: input.capability.reason === "forbidden" ? "capability" : "entitlement",
    };
  }
  if (!input.featureEnabled) return { allowed: false, reason: "feature_disabled" };
  if (!input.walletActive) return { allowed: false, reason: "credits" };
  if (!input.rateAllowed) return { allowed: false, reason: "rate_limited" };
  return { allowed: true };
}

function deny(reason: TranslationDenyReason, metadata: Record<string, unknown>): never {
  const event =
    reason === "ownership"
      ? "OWNERSHIP_DENIED"
      : reason === "entitlement"
        ? "ENTITLEMENT_DENIED"
        : reason === "feature_disabled"
          ? "FEATURE_DISABLED"
          : reason === "rate_limited"
            ? "RATE_LIMIT_DENIED"
            : reason === "unauthenticated"
              ? "TRANSLATION_ACCESS_DENIED"
              : "TRANSLATION_ACCESS_DENIED";
  logEvent(event, metadata);
  if (reason === "rate_limited") throw new AppError("rate_limited");
  if (reason === "entitlement" || reason === "credits") throw new AppError("forbidden");
  throw new AppError("forbidden");
}

/** Flags são disponibilidade global; leitura única em core/flags.server.ts. */
export async function getFeatureFlags(db: AnyClient) {
  const { readFeatureFlags } = await import("./flags.server");
  return readFeatureFlags(db);
}

async function sessionOwner(db: AnyClient, session: any, userId: string): Promise<boolean> {
  // A historical attendant assignment is not a current team authorization.
  if (session.attendant_user_id === userId) {
    if (!session.merchant_id) return false;
    const { data: member, error } = await db
      .from("merchant_members")
      .select("id")
      .eq("merchant_id", session.merchant_id)
      .eq("user_id", userId)
      .maybeSingle();
    return !error && Boolean(member);
  }
  if (session.user_id === userId) return true;
  if (!session.merchant_id) return false;
  const context = await resolveMerchantContext(db, userId);
  return context.merchantId === session.merchant_id;
}

async function rateAllowed(userId: string, action: "translation.token" | "translation.session") {
  const scope = await hashClient(`${userId}:${action}`);
  return rateLimiter.check(action, scope).allowed;
}

/**
 * Gate server-side do token. Nenhum provider é chamado antes desta função
 * concluir AUTH + OWNERSHIP + ENTITLEMENT + CAPABILITY + FLAG + WALLET + RATE.
 */
export async function assertTranslationAccess(db: AnyClient, userId: string, sessionId: string) {
  const { data: session } = await db
    .from("translation_sessions")
    .select("id, status, merchant_id, attendant_user_id, user_id")
    .eq("id", sessionId)
    .maybeSingle();

  const owns = Boolean(session) && (await sessionOwner(db, session, userId));
  if (!session || session.status !== "active") deny("ownership", { sessionId });
  if (!owns) deny("ownership", { sessionId, userId });

  const context = await loadCapabilityContext(db, userId);
  const capability = decideCapability("CAN_USE_TRANSLATION", {
    permissions: permissionsFor({ orgRole: context.orgRole, organizationId: context.merchantId }),
    entitlement: context.entitlement,
  });
  const flags = await getFeatureFlags(db);
  const wallet = await getWallet(db, { userId, merchantId: session.merchant_id });
  const decision = decideTranslationAccess({
    authenticated: true,
    ownsSession: true,
    capability,
    featureEnabled: flags.TRANSLATION_ENABLED,
    walletActive: wallet.active,
    rateAllowed: await rateAllowed(userId, "translation.token"),
  });
  if (!decision.allowed) deny(decision.reason, { sessionId, merchantId: session.merchant_id, userId });
  return { session, merchantId: session.merchant_id as string };
}

/**
 * Caminho de DEMONSTRAÇÃO — mesma raiz de decisão, prova de posse diferente:
 * não há usuário autenticado, então a posse é provada pelo par
 * (código da sala + token do papel) e pela sessão anônima correspondente.
 * A trava global TRANSLATION_ENABLED continua soberana e DEMO_ENABLED é exigida.
 */
export async function assertDemoTranslationAccess(
  db: AnyClient,
  input: { sessionId: string; demoCode: string; demoToken: string; clientHash: string },
) {
  const { assertDemoAllowed } = await import("../demo.server");
  const { session, resolved } = await assertDemoSessionOwnership(db, input);

  const flags = await getFeatureFlags(db);
  if (!flags.TRANSLATION_ENABLED || !flags.DEMO_ENABLED) {
    deny("feature_disabled", { sessionId: input.sessionId, demo: true });
  }

  const scope = await hashClient(`demo:${input.demoCode}:${input.demoToken}`);
  if (!rateLimiter.check("translation.token", scope).allowed) {
    deny("rate_limited", { sessionId: input.sessionId, demo: true });
  }

  // Orçamento da demonstração (mesma autoridade usada na criação da sessão).
  try {
    await assertDemoAllowed(db, { clientHash: input.clientHash, room: resolved.room });
  } catch {
    deny("credits", { sessionId: input.sessionId, demo: true });
  }

  return { session, merchantId: null as string | null };
}

/** Posse de sessão demo: sala+token válidos e vínculo ao mesmo aparelho/papel. */
export async function assertDemoSessionOwnership(
  db: AnyClient,
  input: { sessionId: string; demoCode: string; demoToken: string; clientHash: string },
) {
  const { resolveDemoRoom } = await import("../demo.server");
  const resolved = await resolveDemoRoom(db, input.demoCode, input.demoToken);
  if (!resolved) deny("ownership", { sessionId: input.sessionId, demo: true });

  const { data: session } = await db
    .from("translation_sessions")
    .select(
      "id, status, merchant_id, attendant_user_id, user_id, client_hash, started_at, source_language, target_language, location_id, support_request_id",
    )
    .eq("id", input.sessionId)
    .maybeSingle();

  const anonymousDemo =
    Boolean(session) && !session.merchant_id && !session.user_id && !session.attendant_user_id;
  if (
    !session ||
    session.status !== "active" ||
    !anonymousDemo ||
    session.client_hash !== input.clientHash
  ) {
    deny("ownership", { sessionId: input.sessionId, demo: true });
  }

  return { session, resolved };
}

/** Gate de criação/aceite de sessão, antes de inserir uma sessão ativa. */
export async function assertCanStartTranslation(db: AnyClient, userId: string, merchantId: string) {
  const context = await loadCapabilityContext(db, userId);
  const ownsAccount = context.merchantId === merchantId;
  if (!ownsAccount) deny("ownership", { merchantId, userId });

  const capability = decideCapability("CAN_USE_TRANSLATION", {
    permissions: permissionsFor({ orgRole: context.orgRole, organizationId: merchantId }),
    entitlement: context.entitlement,
  });
  const flags = await getFeatureFlags(db);
  const wallet = await getWallet(db, { userId, merchantId });
  const decision = decideTranslationAccess({
    authenticated: true,
    ownsSession: true,
    capability,
    featureEnabled: flags.TRANSLATION_ENABLED,
    walletActive: wallet.active,
    rateAllowed: await rateAllowed(userId, "translation.session"),
  });
  if (!decision.allowed) deny(decision.reason, { merchantId, userId });
  return context;
}

/**
 * Dono da sessão: identidade autenticada OU, para sessões anônimas de QR/demo,
 * o mesmo dispositivo que a criou. O sessionId nunca é prova de posse.
 */
export async function assertSessionOwnership(
  db: AnyClient,
  sessionId: string,
  actor: { userId: string | null; clientHash: string | null },
) {
  const { data: session } = await db
    .from("translation_sessions")
    .select(
      "id, status, merchant_id, attendant_user_id, user_id, client_hash, started_at, source_language, target_language, location_id, support_request_id",
    )
    .eq("id", sessionId)
    .maybeSingle();

  if (!session) deny("ownership", { sessionId });

  const anonymous = !session.user_id && !session.attendant_user_id;
  const owns = actor.userId
    ? await sessionOwner(db, session, actor.userId)
    : anonymous && Boolean(actor.clientHash) && session.client_hash === actor.clientHash;

  if (!owns) deny("ownership", { sessionId, userId: actor.userId });
  return session;
}

/** Pré-validação do estabelecimento para criar uma solicitação de atendimento. */
export async function assertMerchantCanServe(db: AnyClient, merchantId: string) {
  const { data: merchant } = await db
    .from("merchants")
    .select("owner_user_id")
    .eq("id", merchantId)
    .maybeSingle();
  const ownerId = (merchant?.owner_user_id as string | null) ?? null;
  const ownerContext = ownerId
    ? await loadCapabilityContext(db, ownerId)
    : { merchantId: null, orgRole: null, entitlement: { paid: false, active: false, kind: "none" as const, validUntil: null } };
  const capability = decideCapability("CAN_RECEIVE_CALL", {
    permissions: permissionsFor({ orgRole: "owner", organizationId: merchantId }),
    entitlement: ownerContext.entitlement,
  });
  const flags = await getFeatureFlags(db);
  const wallet = await getWallet(db, { userId: null, merchantId });
  const decision = decideTranslationAccess({
    authenticated: Boolean(ownerId),
    ownsSession: ownerContext.merchantId === merchantId,
    capability,
    featureEnabled: flags.TRANSLATION_ENABLED,
    walletActive: wallet.active,
    rateAllowed: true,
  });
  if (!decision.allowed) deny(decision.reason, { merchantId });
  return ownerContext;
}

export function capabilityErrorMessage(decision: CapabilityDecision) {
  return decision.allowed ? null : capabilityMessage(decision.reason);
}
