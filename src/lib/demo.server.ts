import { logEvent } from "./logging";

type AnyClient = { from: (t: string) => any };

export interface DemoLimits {
  enabled: boolean;
  maxSessionMinutes: number;
  maxSessionsPerDevice: number;
  maxSessionsPerIp: number;
  maxMinutesPerDay: number;
  maxConcurrentSessions: number;
}

export const DEMO_DEFAULTS: DemoLimits = {
  enabled: true,
  maxSessionMinutes: 3,
  maxSessionsPerDevice: 2,
  maxSessionsPerIp: 4,
  maxMinutesPerDay: 15,
  maxConcurrentSessions: 4,
};

/** Limites da demonstração — configuráveis pelo admin, nunca hardcoded no frontend. */
export async function getDemoLimits(db: AnyClient): Promise<DemoLimits> {
  const { data } = await db
    .from("admin_settings")
    .select("value")
    .eq("key", "demo_limits")
    .maybeSingle();
  const v = (data?.value ?? {}) as Record<string, unknown>;
  const num = (k: string, fallback: number) => {
    const n = Number(v[k]);
    return Number.isFinite(n) && n > 0 ? n : fallback;
  };
  return {
    enabled: v["demo_enabled"] === undefined ? DEMO_DEFAULTS.enabled : Boolean(v["demo_enabled"]),
    maxSessionMinutes: num("demo_max_session_minutes", DEMO_DEFAULTS.maxSessionMinutes),
    maxSessionsPerDevice: num("demo_max_sessions_per_device", DEMO_DEFAULTS.maxSessionsPerDevice),
    maxSessionsPerIp: num("demo_max_sessions_per_ip", DEMO_DEFAULTS.maxSessionsPerIp),
    maxMinutesPerDay: num("demo_max_minutes_per_day", DEMO_DEFAULTS.maxMinutesPerDay),
    maxConcurrentSessions: num("demo_max_concurrent_sessions", DEMO_DEFAULTS.maxConcurrentSessions),
  };
}

export function demoLimitsToJson(l: DemoLimits) {
  return {
    demo_enabled: l.enabled,
    demo_max_session_minutes: l.maxSessionMinutes,
    demo_max_sessions_per_device: l.maxSessionsPerDevice,
    demo_max_sessions_per_ip: l.maxSessionsPerIp,
    demo_max_minutes_per_day: l.maxMinutesPerDay,
    demo_max_concurrent_sessions: l.maxConcurrentSessions,
  };
}

export const DEMO_LIMIT_MESSAGE =
  "Limite da demonstração atingido. Crie uma conta para continuar utilizando o serviço.";

export function newDemoCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return out;
}

export function newDemoToken() {
  return crypto.randomUUID().replace(/-/g, "");
}

export interface DemoRoomRow {
  id: string;
  code: string;
  host_token: string;
  guest_token: string;
  host_language: string;
  guest_language: string;
  sessions_used: number;
  expires_at: string;
  client_hash: string | null;
}

/** Busca a sala e devolve o papel correspondente ao token apresentado. */
export async function resolveDemoRoom(
  db: AnyClient,
  code: string,
  token: string,
): Promise<{ room: DemoRoomRow; role: "host" | "guest" } | null> {
  const { data } = await db.from("demo_rooms").select("*").eq("code", code).maybeSingle();
  const room = data as DemoRoomRow | null;
  if (!room) return null;
  if (new Date(room.expires_at).getTime() < Date.now()) return null;
  if (token && token === room.host_token) return { room, role: "host" };
  if (token && token === room.guest_token) return { room, role: "guest" };
  return null;
}

/**
 * Autoridade do backend sobre o consumo da demonstração.
 * Nenhuma sessão Azure é criada sem passar por aqui.
 */
export async function assertDemoAllowed(
  db: AnyClient,
  args: { clientHash: string; room: DemoRoomRow },
): Promise<DemoLimits> {
  const limits = await getDemoLimits(db);
  if (!limits.enabled) throw new Error("A demonstração está temporariamente indisponível.");

  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const { data: recent } = await db
    .from("translation_sessions")
    .select("id, duration_seconds, started_at, status, client_hash")
    .is("merchant_id", null)
    .gte("created_at", dayAgo);

  const rows = (recent ?? []) as Array<{
    duration_seconds: number;
    status: string;
    client_hash: string | null;
  }>;

  const mine = rows.filter((r) => r.client_hash === args.clientHash);
  const minutesToday = mine.reduce((a, r) => a + r.duration_seconds, 0) / 60;
  const concurrent = rows.filter((r) => r.status === "active").length;

  if (room_exhausted(args.room, limits)) throw new Error(DEMO_LIMIT_MESSAGE);
  if (mine.length >= limits.maxSessionsPerIp) throw new Error(DEMO_LIMIT_MESSAGE);
  if (minutesToday >= limits.maxMinutesPerDay) throw new Error(DEMO_LIMIT_MESSAGE);
  if (concurrent >= limits.maxConcurrentSessions) {
    throw new Error("A demonstração está com todas as vagas ocupadas. Tente novamente em instantes.");
  }

  logEvent("SESSION_CREATED", { demo: true });
  return limits;
}

function room_exhausted(room: DemoRoomRow, limits: DemoLimits) {
  return room.sessions_used >= limits.maxSessionsPerDevice * 2;
}
