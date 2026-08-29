import { logEvent } from "./logging";
import { DEFAULT_MAX_SESSION_MINUTES } from "./languages";

export function maxSessionMinutes(): number {
  const raw = process.env["MAX_SESSION_MINUTES"];
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_MAX_SESSION_MINUTES;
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

export async function closeSession(
  db: AnyClient,
  sessionId: string,
  status: "ended" | "timeout" | "error",
  endedAt: Date = new Date(),
) {
  const { data: session } = await db
    .from("translation_sessions")
    .select("id, merchant_id, started_at, status, source_language, target_language")
    .eq("id", sessionId)
    .maybeSingle();
  if (!session || session.status !== "active") return null;

  const duration = Math.max(
    0,
    Math.round((endedAt.getTime() - new Date(session.started_at).getTime()) / 1000),
  );

  await db
    .from("translation_sessions")
    .update({ status, ended_at: endedAt.toISOString(), duration_seconds: duration })
    .eq("id", sessionId);

  if (session.merchant_id) {
    const date = new Date().toISOString().slice(0, 10);
    const { data: row } = await db
      .from("usage_daily")
      .select("id, session_count, duration_seconds")
      .eq("merchant_id", session.merchant_id)
      .eq("date", date)
      .maybeSingle();
    if (row) {
      await db
        .from("usage_daily")
        .update({
          session_count: row.session_count + 1,
          duration_seconds: row.duration_seconds + duration,
        })
        .eq("id", row.id);
    } else {
      await db.from("usage_daily").insert({
        merchant_id: session.merchant_id,
        date,
        session_count: 1,
        duration_seconds: duration,
      });
    }
  }

  // Medição de uso por sessão — sem áudio e sem transcrição.
  await db.from("usage_events").insert({
    merchant_id: session.merchant_id,
    session_id: session.id,
    started_at: session.started_at,
    ended_at: endedAt.toISOString(),
    duration_seconds: duration,
    billable_units: Math.ceil(duration / 60),
    source_language: session.source_language,
    target_language: session.target_language,
    provider: "azure",
  });

  logEvent("SESSION_ENDED", { sessionId, status, durationSeconds: duration });
  return { durationSeconds: duration };
}
