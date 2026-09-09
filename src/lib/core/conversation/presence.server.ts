/**
 * CORE / Presence (servidor) — quem está conectado a cada ponto.
 *
 * Presence responde SOMENTE "quem está conectado?". Não é mecanismo de
 * chamada, não é disponibilidade e não cria sessão nem consumo. Entrar pelo
 * QR Code gera presença no ponto e nada mais.
 *
 * A escrita usa supabaseAdmin (point_presence é service-role apenas): a
 * presença precisa ser autoritativa, jamais declarada pelo navegador.
 */
import {
  eligibleCounterparts,
  electCallee,
  pointReadiness,
  toLiveParticipants,
  type AvailabilityState,
  type LiveParticipant,
  type Participant,
  type PointReadiness,
} from "./eligibility";

type AnyClient = { from: (table: string) => any };

const LIVE_STATES = ["DESTINATION_FOUND", "RINGING", "ACKNOWLEDGED", "ACCEPTED", "ACTIVE", "DISCONNECTED"];

export interface PresenceInput {
  roomKey: string;
  identity: string;
  role: "host" | "guest";
  party: "tourist" | "merchant";
  displayName?: string | null;
  /** Disponibilidade declarada pela ponta; o servidor pode rebaixá-la. */
  availability?: AvailabilityState;
}

function mapRow(row: any): Participant {
  return {
    identity: String(row.identity),
    role: row.role === "host" ? "host" : "guest",
    party: row.party === "merchant" ? "merchant" : "tourist",
    displayName: row.display_name ?? null,
    availability: (row.availability as AvailabilityState) ?? "AVAILABLE",
    lastSeenAt: String(row.last_seen_at),
  };
}

/**
 * Disponibilidade real. ONLINE nunca vira AVAILABLE automaticamente:
 * - atendente com perfil PAUSED/BUSY/OFFLINE não recebe chamada;
 * - quem já está em conversa viva em OUTRO ponto está ocupado.
 */
export async function resolveAvailability(
  db: AnyClient,
  input: { identity: string; roomKey: string; reported?: AvailabilityState | undefined },
): Promise<AvailabilityState> {
  if (input.reported === "AWAY" || input.reported === "BUSY") return input.reported;

  const userId = input.identity.startsWith("user:") ? input.identity.slice(5) : null;
  if (userId) {
    const { data: profile } = await db
      .from("attendant_profiles")
      .select("status")
      .eq("user_id", userId)
      .maybeSingle();
    if (profile?.status === "PAUSED" || profile?.status === "OFFLINE") return "AWAY";
    if (profile?.status === "BUSY") return "BUSY";
  }

  const { data: busyRooms } = await db
    .from("conversation_rooms")
    .select("room_key, state, caller_identity, callee_identity")
    .in("state", LIVE_STATES)
    .or(`caller_identity.eq.${input.identity},callee_identity.eq.${input.identity}`);

  const engagedElsewhere = (busyRooms ?? []).some((r: any) => r.room_key !== input.roomKey);
  return engagedElsewhere ? "BUSY" : "AVAILABLE";
}

/** Sinal de vida no ponto. Chamado a cada leitura de estado (2–3s). */
export async function touchPresence(db: AnyClient, input: PresenceInput): Promise<void> {
  const availability = await resolveAvailability(db, {
    identity: input.identity,
    roomKey: input.roomKey,
    reported: input.availability,
  });

  await db.from("point_presence").upsert(
    {
      room_key: input.roomKey,
      identity: input.identity,
      role: input.role,
      party: input.party,
      display_name: input.displayName ?? null,
      connection: "ONLINE",
      availability,
      last_seen_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "room_key,identity" },
  );
}

/** Sai do ponto explicitamente (fechar a tela, encerrar a demonstração). */
export async function releasePresence(db: AnyClient, roomKey: string, identity: string): Promise<void> {
  await db
    .from("point_presence")
    .update({ connection: "OFFLINE", last_seen_at: new Date(0).toISOString() })
    .eq("room_key", roomKey)
    .eq("identity", identity);
}

export async function listPresence(db: AnyClient, roomKey: string): Promise<Participant[]> {
  const { data } = await db
    .from("point_presence")
    .select("identity, role, party, display_name, availability, last_seen_at")
    .eq("room_key", roomKey);
  return (data ?? []).map(mapRow);
}

export interface PointSnapshot extends PointReadiness {
  participants: LiveParticipant[];
}

/** Leitura completa do ponto do ponto de vista de `identity`. */
export async function getPointSnapshot(
  db: AnyClient,
  roomKey: string,
  identity: string,
  now: Date = new Date(),
): Promise<PointSnapshot> {
  const rows = await listPresence(db, roomKey);
  return {
    ...pointReadiness(rows, identity, now),
    participants: toLiveParticipants(rows, now),
  };
}

/**
 * Elege o destinatário reaproveitando `rankAttendants` (dispatch.server.ts)
 * quando o ponto pertence a um estabelecimento. Nunca elege quem está
 * offline, desconectado do ponto, indisponível, ocupado ou inelegível.
 */
export async function electDestination(
  db: AnyClient,
  args: {
    roomKey: string;
    identity: string;
    merchantId?: string | null;
    locationId?: string | null;
    language?: string | null;
  },
  now: Date = new Date(),
): Promise<LiveParticipant | null> {
  const rows = await listPresence(db, args.roomKey);
  const candidates = eligibleCounterparts(rows, args.identity, now);
  if (candidates.length === 0) return null;

  let preferred: string[] = [];
  if (args.merchantId) {
    const { listAvailableAttendants, rankAttendants } = await import("../../dispatch.server");
    const attendants = await listAvailableAttendants(db, args.merchantId);
    preferred = rankAttendants(attendants, {
      locationId: args.locationId ?? null,
      language: args.language ?? "pt-BR",
      exclude: [],
    }).map((a) => `user:${a.user_id}`);
  }

  return electCallee(rows, args.identity, preferred, now);
}
