/**
 * Camada de despacho de atendimentos (server-only).
 * Nenhuma regra de fila/roteamento pode viver no React.
 */
import { logEvent } from "./logging";

type AnyClient = { from: (t: string) => any };

export interface DispatchTimeouts {
  queueTimeoutSeconds: number;
  offerTimeoutSeconds: number;
  sessionTimeoutMinutes: number;
  idleTimeoutSeconds: number;
}

const DEFAULT_TIMEOUTS: DispatchTimeouts = {
  queueTimeoutSeconds: 180,
  offerTimeoutSeconds: 25,
  sessionTimeoutMinutes: 15,
  idleTimeoutSeconds: 90,
};

export async function getDispatchTimeouts(db: AnyClient): Promise<DispatchTimeouts> {
  const { data } = await db
    .from("admin_settings")
    .select("value")
    .eq("key", "dispatch_timeouts")
    .maybeSingle();
  const v = (data?.value ?? {}) as Record<string, unknown>;
  const num = (x: unknown, fallback: number) =>
    typeof x === "number" && Number.isFinite(x) && x > 0 ? x : fallback;
  return {
    queueTimeoutSeconds: num(v["queue_timeout_seconds"], DEFAULT_TIMEOUTS.queueTimeoutSeconds),
    offerTimeoutSeconds: num(v["offer_timeout_seconds"], DEFAULT_TIMEOUTS.offerTimeoutSeconds),
    sessionTimeoutMinutes: num(v["session_timeout_minutes"], DEFAULT_TIMEOUTS.sessionTimeoutMinutes),
    idleTimeoutSeconds: num(v["idle_timeout_seconds"], DEFAULT_TIMEOUTS.idleTimeoutSeconds),
  };
}

export function newToken(bytes = 24) {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export interface AttendantRow {
  id: string;
  user_id: string;
  merchant_id: string;
  display_name: string;
  department: string | null;
  languages: string[];
  location_ids: string[];
  status: string;
  available_since: string | null;
  active_sessions: number;
  last_seen_at: string;
}

/**
 * Ranking do MVP:
 * 1) disponibilidade  2) local/departamento  3) idioma
 * 4) menor carga      5) disponível há mais tempo
 * O idioma NUNCA bloqueia: sem atendente do idioma, o Azure traduz.
 */
export function rankAttendants(
  attendants: AttendantRow[],
  opts: { locationId: string | null; language: string; exclude: string[] },
): AttendantRow[] {
  const short = opts.language.slice(0, 2).toLowerCase();
  return attendants
    .filter((a) => a.status === "ONLINE_AVAILABLE")
    .filter((a) => !opts.exclude.includes(a.user_id))
    .map((a) => {
      const locationMatch = opts.locationId ? (a.location_ids ?? []).includes(opts.locationId) : false;
      const languageMatch = (a.languages ?? []).some((l) => l.slice(0, 2).toLowerCase() === short);
      return { a, locationMatch, languageMatch };
    })
    .sort((x, y) => {
      if (x.locationMatch !== y.locationMatch) return x.locationMatch ? -1 : 1;
      if (x.languageMatch !== y.languageMatch) return x.languageMatch ? -1 : 1;
      if (x.a.active_sessions !== y.a.active_sessions) return x.a.active_sessions - y.a.active_sessions;
      const xs = x.a.available_since ? new Date(x.a.available_since).getTime() : Number.MAX_SAFE_INTEGER;
      const ys = y.a.available_since ? new Date(y.a.available_since).getTime() : Number.MAX_SAFE_INTEGER;
      return xs - ys;
    })
    .map((r) => r.a);
}

export async function listAvailableAttendants(
  db: AnyClient,
  merchantId: string,
): Promise<AttendantRow[]> {
  const { data } = await db
    .from("attendant_profiles")
    .select(
      "id, user_id, merchant_id, display_name, department, languages, location_ids, status, available_since, active_sessions, last_seen_at",
    )
    .eq("merchant_id", merchantId);
  return (data ?? []) as AttendantRow[];
}

/** Oferece a solicitação ao melhor atendente disponível. Retorna o pedido atualizado. */
export async function offerToNextAttendant(db: AnyClient, requestId: string) {
  const { data: req } = await db
    .from("support_requests")
    .select(
      "id, merchant_id, location_id, visitor_language, status, declined_attendants, offered_attendant_id",
    )
    .eq("id", requestId)
    .maybeSingle();
  if (!req || (req.status !== "WAITING" && req.status !== "OFFERED")) return req ?? null;

  const timeouts = await getDispatchTimeouts(db);
  const attendants = await listAvailableAttendants(db, req.merchant_id);
  const ranked = rankAttendants(attendants, {
    locationId: req.location_id,
    language: req.visitor_language,
    exclude: req.declined_attendants ?? [],
  });

  const next = ranked[0];
  if (!next) {
    if (req.status !== "WAITING") {
      await db
        .from("support_requests")
        .update({ status: "WAITING", offered_attendant_id: null, offered_at: null, offer_expires_at: null })
        .eq("id", requestId);
    }
    return { ...req, status: "WAITING", offered_attendant_id: null };
  }

  const expires = new Date(Date.now() + timeouts.offerTimeoutSeconds * 1000).toISOString();
  await db
    .from("support_requests")
    .update({
      status: "OFFERED",
      offered_attendant_id: next.user_id,
      offered_at: new Date().toISOString(),
      offer_expires_at: expires,
    })
    .eq("id", requestId)
    .in("status", ["WAITING", "OFFERED"]);

  logEvent("SUPPORT_OFFERED", { requestId, merchantId: req.merchant_id });
  return { ...req, status: "OFFERED", offered_attendant_id: next.user_id };
}

/**
 * Expira ofertas e pedidos vencidos e redistribui. Idempotente, chamada
 * a cada polling — não há estado em memória (workers stateless).
 */
export async function reapSupportRequests(db: AnyClient, merchantId?: string) {
  const timeouts = await getDispatchTimeouts(db);
  const now = Date.now();

  let q = db
    .from("support_requests")
    .select("id, merchant_id, status, created_at, offer_expires_at, offered_attendant_id, declined_attendants")
    .in("status", ["WAITING", "OFFERED"]);
  if (merchantId) q = q.eq("merchant_id", merchantId);
  const { data: rows } = await q;

  for (const r of rows ?? []) {
    const age = (now - new Date(r.created_at).getTime()) / 1000;
    if (age > timeouts.queueTimeoutSeconds) {
      await db
        .from("support_requests")
        .update({ status: "EXPIRED", ended_at: new Date().toISOString() })
        .eq("id", r.id)
        .in("status", ["WAITING", "OFFERED"]);
      logEvent("SUPPORT_EXPIRED", { requestId: r.id });
      continue;
    }
    if (r.status === "OFFERED" && r.offer_expires_at && new Date(r.offer_expires_at).getTime() < now) {
      const declined = [...(r.declined_attendants ?? [])];
      if (r.offered_attendant_id && !declined.includes(r.offered_attendant_id)) {
        declined.push(r.offered_attendant_id);
      }
      await db
        .from("support_requests")
        .update({
          status: "WAITING",
          declined_attendants: declined,
          offered_attendant_id: null,
          offered_at: null,
          offer_expires_at: null,
        })
        .eq("id", r.id)
        .eq("status", "OFFERED");
      await offerToNextAttendant(db, r.id);
    } else if (r.status === "WAITING") {
      await offerToNextAttendant(db, r.id);
    }
  }
}

/** Posição aproximada na fila (1 = próximo). Nunca prometemos tempo exato. */
export async function queuePosition(db: AnyClient, merchantId: string, createdAt: string) {
  const { count } = await db
    .from("support_requests")
    .select("id", { count: "exact", head: true })
    .eq("merchant_id", merchantId)
    .in("status", ["WAITING", "OFFERED"])
    .lt("created_at", createdAt);
  return (count ?? 0) + 1;
}

/** Regra de ouro: nada de Azure antes de validar merchant, plano, uso e limites. */
export async function assertMerchantCanServe(db: AnyClient, merchantId: string) {
  const { assertWithinPlan } = await import("./sessions.server");
  return assertWithinPlan(db, merchantId);
}

export async function bumpAttendantSessions(db: AnyClient, merchantId: string, userId: string, delta: number) {
  const { data } = await db
    .from("attendant_profiles")
    .select("id, active_sessions, status")
    .eq("merchant_id", merchantId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!data) return;
  const next = Math.max(0, (data.active_sessions ?? 0) + delta);
  const status = next > 0 ? "BUSY" : data.status === "BUSY" ? "ONLINE_AVAILABLE" : data.status;
  await db
    .from("attendant_profiles")
    .update({
      active_sessions: next,
      status,
      available_since: next === 0 ? new Date().toISOString() : null,
    })
    .eq("id", data.id);
}
