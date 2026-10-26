import { grantCredits } from "../credits/credits.server";
import { decideReward, eventQualifies, parseReferralRules } from "./rewards";
import { assessReferralRisk, type AbuseFacts } from "./abuse";
import {
  combineWithAuxiliary,
  decisionAuditMetadata,
  noAuxiliaryProvider,
  parseAuxiliaryRisk,
  type AuxiliaryRiskProvider,
} from "../decisions/decision";

/** Jev só entra com JEV_REFERRAL_RISK_ENABLED (flag canônica); padrão: nenhum. */
async function resolveAuxiliaryProvider(db: AnyClient): Promise<AuxiliaryRiskProvider> {
  try {
    const { readFeatureFlags } = await import("../flags.server");
    if (!(await readFeatureFlags(db)).JEV_REFERRAL_RISK_ENABLED) return noAuxiliaryProvider;
    const { jevReferralRiskProvider } = await import("../decisions/jev.server");
    return jevReferralRiskProvider;
  } catch {
    return noAuxiliaryProvider;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClient = any;

export async function loadReferralRules(db: AnyClient) {
  const { data } = await db.from("admin_settings").select("value").eq("key", "referral_rules").maybeSingle();
  return parseReferralRules(data?.value);
}

async function audit(db: AnyClient, action: string, metadata: Record<string, unknown>) {
  await db.from("audit_logs").insert({ action, metadata });
}

/**
 * Servidor avalia fatos oficiais (pedidos PAID, sessões faturáveis) e, se a
 * regra for satisfeita, move PENDING → QUALIFIED e tenta recompensar.
 */
export async function evaluateReferral(db: AnyClient, referredUserId: string) {
  const { data: ref } = await db
    .from("referrals").select("id, status, referrer_user_id")
    .eq("referred_user_id", referredUserId).maybeSingle();
  if (!ref) return { outcome: "no_referral" as const };
  const rules = await loadReferralRules(db);
  if (!rules) return { outcome: "no_rules" as const };

  if (ref.status === "PENDING") {
    const { data: orders } = await db
      .from("orders").select("amount_cents").eq("user_id", referredUserId).eq("status", "PAID");
    const { count } = await db
      .from("translation_sessions").select("id", { count: "exact", head: true })
      .eq("user_id", referredUserId).not("billable_started_at", "is", null);
    const paid = (orders ?? []) as { amount_cents: number }[];
    const ok = eventQualifies(rules.qualifyingEvent, {
      paidOrders: paid.length,
      paidCents: paid.reduce((s, o) => s + (o.amount_cents ?? 0), 0),
      activeSessions: count ?? 0,
    });
    if (!ok) return { outcome: "not_qualified" as const };
    const { data: moved } = await db
      .from("referrals").update({ status: "QUALIFIED", qualified_at: new Date().toISOString() })
      .eq("id", ref.id).eq("status", "PENDING").select("id");
    if (moved?.length) await audit(db, "REFERRAL_QUALIFIED", { referral_id: ref.id });
  }
  await grantReferralOfflineDays(db, ref.id as string);
  return rewardReferral(db, ref.id as string);
}

/** +10 dias offline a quem indicou e +3 ao convidado (custo zero, idempotente). */
async function grantReferralOfflineDays(db: AnyClient, referralId: string) {
  try {
    const { data: ref } = await db
      .from("referrals")
      .select("id, status, referrer_user_id, referred_user_id, created_at, qualified_at")
      .eq("id", referralId).maybeSingle();
    if (!ref || (ref.status !== "QUALIFIED" && ref.status !== "REWARDED")) return;
    const risk = assessReferralRisk(referralId, await loadAbuseFacts(db, ref));
    if (risk.gate !== "GRANT") return;
    const { REFERRER_OFFLINE_DAYS, REFERRED_OFFLINE_DAYS } = await import("../offline/coverage");
    const { grantOfflineDays } = await import("../offline/coverage.server");
    await grantOfflineDays(db, {
      userId: ref.referrer_user_id, days: REFERRER_OFFLINE_DAYS,
      source: "referral", reference: `referral:${referralId}:referrer`,
    });
    await grantOfflineDays(db, {
      userId: ref.referred_user_id, days: REFERRED_OFFLINE_DAYS,
      source: "referral_welcome", reference: `referral:${referralId}:referred`,
    });
  } catch { /* nunca interrompe a avaliação da indicação */ }
}

/** Fatos oficiais mínimos para o antiabuso (sem dados pessoais). */
async function loadAbuseFacts(
  db: AnyClient,
  ref: { referrer_user_id: string; referred_user_id: string; created_at?: string; qualified_at?: string | null },
): Promise<AbuseFacts> {
  const hashes = async (userId: string) => {
    const { data } = await db.from("translation_sessions").select("client_hash").eq("user_id", userId);
    return new Set(((data ?? []) as { client_hash: string | null }[]).map((r) => r.client_hash).filter(Boolean));
  };
  const [a, b] = await Promise.all([hashes(ref.referrer_user_id), hashes(ref.referred_user_id)]);
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count: recent } = await db
    .from("referrals").select("id", { count: "exact", head: true })
    .eq("referrer_user_id", ref.referrer_user_id).gte("created_at", since);
  const { data: all } = await db.from("referrals").select("status").eq("referrer_user_id", ref.referrer_user_id);
  const rows = (all ?? []) as { status: string }[];
  const created = ref.created_at ? new Date(ref.created_at).getTime() : 0;
  const qualified = ref.qualified_at ? new Date(ref.qualified_at).getTime() : Date.now();
  return {
    sharedClientHash: [...a].some((h) => b.has(h)),
    referrerReferralsLast24h: recent ?? 0,
    minutesFromAttributionToQualification: created ? (qualified - created) / 60_000 : Infinity,
    referrerRejected: rows.filter((r) => r.status === "REJECTED").length,
    referrerTotal: rows.length,
  };
}

/** Idempotente: a troca QUALIFIED → REWARDED é o trinco; só quem vence concede. */
export async function rewardReferral(
  db: AnyClient,
  referralId: string,
  auxiliaryOverride?: AuxiliaryRiskProvider,
) {
  let auxiliary: AuxiliaryRiskProvider = auxiliaryOverride ?? noAuxiliaryProvider;
  const { data: ref } = await db
    .from("referrals")
    .select("id, status, referrer_user_id, referred_user_id, created_at, qualified_at")
    .eq("id", referralId).maybeSingle();
  if (!ref) return { outcome: "no_referral" as const };
  const rules = await loadReferralRules(db);
  const { count } = await db
    .from("referrals").select("id", { count: "exact", head: true })
    .eq("referrer_user_id", ref.referrer_user_id).eq("status", "REWARDED");
  let firstOrder: { minutes?: number } | null = null;
  try {
    const r = await db
      .from("orders").select("minutes").eq("user_id", ref.referred_user_id).eq("status", "PAID")
      .order("paid_at", { ascending: true }).limit(1).maybeSingle();
    firstOrder = r?.data ?? null;
  } catch { firstOrder = null; /* sem pedido legível: usa a regra do admin */ }
  const decision = decideReward({
    status: ref.status, rules, referrerRewardedCount: count ?? 0,
    firstPackageMinutes: firstOrder?.minutes ?? null,
  });
  if (decision.decision !== "GRANT") return { outcome: decision.decision, reason: decision.reason };

  // Etapa 11/12: antiabuso determinístico + sinal auxiliar que só pode escalar.
  // Idempotência: evento repetido não reexecuta análise (nem chama Jev de novo).
  const { data: prior } = await db
    .from("audit_logs").select("id").eq("action", "REFERRAL_RISK_ASSESSED")
    .eq("metadata->>input_reference", referralId).limit(1);
  if (prior?.length) return { outcome: "REVIEW" as const, reason: "already_assessed" as const };

  const facts = await loadAbuseFacts(db, ref);
  const risk = assessReferralRisk(referralId, facts);
  if (!auxiliaryOverride) auxiliary = await resolveAuxiliaryProvider(db);
  let aux = null;
  try {
    aux = parseAuxiliaryRisk(await auxiliary.assess({
      inputReference: referralId,
      signals: risk.signals,
      facts: {
        shared_device: facts.sharedClientHash,
        referrer_referrals_last_24h: facts.referrerReferralsLast24h,
        minutes_to_qualification: Number.isFinite(facts.minutesFromAttributionToQualification)
          ? Math.round(facts.minutesFromAttributionToQualification) : -1,
        referrer_rejected: facts.referrerRejected,
        referrer_total: facts.referrerTotal,
      },
    }));
  } catch { aux = null; }
  const gate = combineWithAuxiliary(risk.gate, aux, { required: auxiliary.required === true });
  await audit(db, "REFERRAL_RISK_ASSESSED", {
    ...decisionAuditMetadata(risk.record),
    gate,
    policy_version: "referral-risk-policy-v1",
    auxiliary_model: aux?.modelVersion ?? (auxiliary.required ? `${auxiliary.modelVersion}:unavailable` : "none"),
    auxiliary_decision: aux?.decision ?? null,
    auxiliary_confidence: aux?.confidence ?? null,
  });
  if (gate !== "GRANT") return { outcome: "REVIEW" as const, reason: risk.record.reasonCode };

  const { data: claimed } = await db
    .from("referrals").update({ status: "REWARDED", rewarded_at: new Date().toISOString() })
    .eq("id", referralId).eq("status", "QUALIFIED").select("id");
  if (!claimed?.length) return { outcome: "DENY" as const, reason: "already_rewarded" as const };

  const reference = { referenceType: "referral" as const, referenceId: referralId };
  const grant = (userId: string, minutes: number) =>
    grantCredits(db, {
      userId, merchantId: null, orderId: null, minutes,
      validityHours: rules!.validityHours, offlineAllowed: false,
      source: "referral", transactionType: "REFERRAL_BONUS",
      reference: { ...reference, referenceId: `${referralId}:${userId}` },
    });
  if (decision.referrerMinutes > 0) await grant(ref.referrer_user_id, decision.referrerMinutes);
  if (decision.referredMinutes > 0) await grant(ref.referred_user_id, decision.referredMinutes);
  await audit(db, "REFERRAL_REWARDED", {
    referral_id: referralId,
    referrer_minutes: decision.referrerMinutes,
    referred_minutes: decision.referredMinutes,
  });
  return { outcome: "GRANT" as const, ...decision };
}
