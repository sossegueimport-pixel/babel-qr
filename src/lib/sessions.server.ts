import { getRequestIP } from "@tanstack/react-start/server";
import { logEvent } from "./logging";
import { DEFAULT_MAX_SESSION_MINUTES } from "./languages";
import { buildUsageRecord } from "./core/usage";

export function maxSessionMinutes(): number {
  const raw = process.env["MAX_SESSION_MINUTES"];
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_MAX_SESSION_MINUTES;
}

/** IP da requisição — somente no servidor. */
export function readRequestIp(): string {
  try {
    return getRequestIP({ xForwardedFor: true }) ?? "unknown";
  } catch {
    return "unknown";
  }
}

/** Hash irreversível do IP — usado apenas para rate limit, não identifica o turista. */
export async function hashClient(ip: string): Promise<string> {
  const bytes = new TextEncoder().encode(`tur-mvp:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export const RATE_LIMIT_PER_HOUR = 20;

type AnyClient = {
  from: (t: string) => any;
};

export interface PlanLimits {
  monthlyMinutes: number;
  dailyMinutes: number;
  maxSessionMinutes: number;
  maxConcurrentSessions: number;
}

const TRIAL_LIMITS: PlanLimits = {
  monthlyMinutes: 60,
  dailyMinutes: 20,
  maxSessionMinutes: DEFAULT_MAX_SESSION_MINUTES,
  maxConcurrentSessions: 1,
};

/** Limites do plano ativo do estabelecimento; sem assinatura ativa, limites de teste. */
export async function planLimitsFor(db: AnyClient, merchantId: string): Promise<PlanLimits> {
  const { data: sub } = await db
    .from("merchant_subscriptions")
    .select("plan_id, status, current_period_end")
    .eq("merchant_id", merchantId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  // Passe diário expirado não concede limites de plano.
  if (sub?.current_period_end && new Date(sub.current_period_end).getTime() < Date.now()) {
    return TRIAL_LIMITS;
  }
  if (!sub?.plan_id) return TRIAL_LIMITS;


  const { data: plan } = await db
    .from("plans")
    .select("monthly_minutes, daily_minutes, max_session_minutes, max_concurrent_sessions")
    .eq("id", sub.plan_id)
    .maybeSingle();
  if (!plan) return TRIAL_LIMITS;

  return {
    monthlyMinutes: plan.monthly_minutes,
    dailyMinutes: plan.daily_minutes,
    maxSessionMinutes: plan.max_session_minutes,
    maxConcurrentSessions: plan.max_concurrent_sessions,
  };
}

/** Verifica cota mensal, diária e sessões simultâneas antes de abrir uma sessão. */
export async function assertWithinPlan(db: AnyClient, merchantId: string): Promise<PlanLimits> {
  const limits = await planLimitsFor(db, merchantId);

  const today = new Date().toISOString().slice(0, 10);
  const monthStart = `${today.slice(0, 7)}-01`;
  const { data: rows } = await db
    .from("usage_daily")
    .select("date, duration_seconds")
    .eq("merchant_id", merchantId)
    .gte("date", monthStart);

  const monthSeconds = (rows ?? []).reduce((a: number, r: any) => a + r.duration_seconds, 0);
  const todaySeconds = (rows ?? []).find((r: any) => r.date === today)?.duration_seconds ?? 0;

  if (monthSeconds / 60 >= limits.monthlyMinutes) {
    throw new Error("Este estabelecimento atingiu o limite mensal de tradução do plano.");
  }
  if (todaySeconds / 60 >= limits.dailyMinutes) {
    throw new Error("Este estabelecimento atingiu o limite diário de tradução do plano.");
  }

  // Concorrência = conversas REALMENTE em andamento (relógio faturável
  // iniciado). Presença, espera e chamada não ocupam vaga de atendimento.
  const { count } = await db
    .from("translation_sessions")
    .select("id", { count: "exact", head: true })
    .eq("merchant_id", merchantId)
    .eq("status", "active")
    .not("billable_started_at", "is", null);

  if ((count ?? 0) >= limits.maxConcurrentSessions) {
    throw new Error("Todos os atendimentos deste estabelecimento estão ocupados. Tente em instantes.");
  }

  return limits;
}

/** Encerra sessões abandonadas (sem heartbeat) ou que estouraram o limite. */
export async function reapSessions(db: AnyClient) {
  const limitMs = maxSessionMinutes() * 60 * 1000;
  const { data: actives } = await db
    .from("translation_sessions")
    .select("id, started_at, last_heartbeat_at, merchant_id")
    .eq("status", "active");

  const now = Date.now();
  for (const s of actives ?? []) {
    const started = new Date(s.started_at).getTime();
    const beat = new Date(s.last_heartbeat_at).getTime();
    const expired = now - started > limitMs;
    const abandoned = now - beat > 60_000;
    if (!expired && !abandoned) continue;
    const endAt = expired ? started + limitMs : beat;
    await closeSession(db, s.id, expired ? "timeout" : "ended", new Date(Math.min(endAt, now)));
    logEvent("SESSION_TIMEOUT", { sessionId: s.id, reason: expired ? "max_duration" : "abandoned" });
  }
}

/**
 * Marca o início do relógio faturável. Só a transição para ACTIVE chama isto,
 * e só uma vez por sessão: reconexão, refresh e remontagem não reiniciam a
 * cobrança. Antes de ACTIVE o consumo é sempre zero.
 */
export async function startBillableClock(db: AnyClient, sessionId: string, at: Date = new Date()) {
  const { data } = await db
    .from("translation_sessions")
    .select("id, billable_started_at, status")
    .eq("id", sessionId)
    .maybeSingle();
  if (!data || data.status !== "active" || data.billable_started_at) return;
  await db
    .from("translation_sessions")
    .update({ billable_started_at: at.toISOString() })
    .eq("id", sessionId);
}

export async function closeSession(
  db: AnyClient,
  sessionId: string,
  status: "ended" | "timeout" | "error",
  endedAt: Date = new Date(),
) {
  const { data: session } = await db
    .from("translation_sessions")
    .select(
      "id, merchant_id, user_id, started_at, status, source_language, target_language, support_request_id, billable_started_at",
    )
    .eq("id", sessionId)
    .maybeSingle();
  if (!session || session.status !== "active") return null;

  const duration = Math.max(
    0,
    Math.round((endedAt.getTime() - new Date(session.started_at).getTime()) / 1000),
  );

  // Faturável ≠ duração da tela: conta apenas o tempo em ACTIVE. Uma conversa
  // que nunca chegou a ACTIVE não gera consumo nenhum.
  const billableSeconds = session.billable_started_at
    ? Math.max(
        0,
        Math.round((endedAt.getTime() - new Date(session.billable_started_at).getTime()) / 1000),
      )
    : 0;

  await db
    .from("translation_sessions")
    .update({
      status,
      ended_at: endedAt.toISOString(),
      duration_seconds: duration,
      billable_seconds: billableSeconds,
    })
    .eq("id", sessionId);

  if (billableSeconds > 0 && (session.user_id || session.merchant_id)) {
    const { consumeSeconds } = await import("./core/credits/credits.server");
    await consumeSeconds(db, {
      userId: session.user_id ?? null,
      merchantId: session.merchant_id ?? null,
      seconds: billableSeconds,
      sessionId: session.id,
    });
  }

  // Retenção: o conteúdo da conversa não sobrevive à conversa.
  const { purgeUtterancesForSession } = await import("./core/conversation/utterances.server");
  await purgeUtterancesForSession(db, session.id);

  if (session.merchant_id) {
    const date = new Date().toISOString().slice(0, 10);
    const { data: row } = await db
      .from("usage_daily")
      .select("id, session_count, duration_seconds")
      .eq("merchant_id", session.merchant_id)
      .eq("date", date)
      .maybeSingle();
    // Cota e histórico contam o tempo FATURÁVEL (a partir de ACTIVE), nunca
    // o tempo de tela: esperar por atendimento não consome plano.
    if (row) {
      await db
        .from("usage_daily")
        .update({
          session_count: row.session_count + 1,
          duration_seconds: row.duration_seconds + billableSeconds,
        })
        .eq("id", row.id);
    } else {
      await db.from("usage_daily").insert({
        merchant_id: session.merchant_id,
        date,
        session_count: 1,
        duration_seconds: billableSeconds,
      });
    }
  }

  // Medição de uso por sessão — sem áudio e sem transcrição.
  const billableStart = session.billable_started_at ?? endedAt.toISOString();
  await db.from("usage_events").insert({
    merchant_id: session.merchant_id,
    session_id: session.id,
    started_at: billableStart,
    ended_at: endedAt.toISOString(),
    duration_seconds: billableSeconds,
    billable_units: Math.ceil(billableSeconds / 60),
    source_language: session.source_language,
    target_language: session.target_language,
    provider: "azure",
  });
  // Ledger imutável de consumo — fonte de verdade para cobrança e custo.
  await db.from("usage_ledger").insert({
    merchant_id: session.merchant_id,
    session_id: session.id,
    support_request_id: session.support_request_id ?? null,
    started_at: billableStart,
    ended_at: endedAt.toISOString(),
    duration_seconds: billableSeconds,
    // Custo estimado tem uma única fonte: core/usage.ts.
    estimated_cost_cents: buildUsageRecord({
      organizationId: session.merchant_id ?? null,
      sessionId: session.id,
      startedAt: new Date(billableStart),
      endedAt,
      sourceLanguage: session.source_language,
      targetLanguage: session.target_language,
      provider: "azure",
    }).estimatedCostCents,
    source_language: session.source_language,
    target_language: session.target_language,
    provider: "azure",
  });


  logEvent("SESSION_ENDED", { sessionId, status, durationSeconds: duration });
  return { durationSeconds: duration };
}
