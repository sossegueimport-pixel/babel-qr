/**
 * Conversation functions — porta de entrada da máquina de conversa.
 *
 * Autorização: o chamador precisa provar participação na sala —
 * ownership da sessão (mesma raiz de authorization.server) ou prova de
 * demo (demoCode + demoToken). A sala é derivada no servidor; o cliente
 * nunca envia room_key, papel de ator nem destinatário.
 *
 * Regra de ouro: sem duas pontas conectadas e disponíveis não existe
 * ligação. Quem decide isso é este servidor, a partir de point_presence —
 * nunca a interface.
 */
import { createServerFn } from "@tanstack/react-start";
import { AppError } from "./core/errors";
import type { ConversationAction } from "./core/conversation/machine";
import type { ConversationNotice, SignalResult } from "./core/conversation/state.server";
import type { LiveParticipant } from "./core/conversation/eligibility";

type Db = { from: (t: string) => any };

interface ParticipantInfo {
  identity: string;
  role: "host" | "guest";
  party: "tourist" | "merchant";
  displayName: string | null;
  youAre: "tourist" | "merchant";
  merchantName: string | null;
  attendantName: string | null;
  merchantId: string | null;
  /** Canal (ponto de atendimento) da conversa; null na demonstração. */
  locationId: string | null;
  language: string | null;
  roomKey: string;
  isDemo: boolean;
  sessionId: string | null;
  userId: string | null;
}

/** Ações que a interface pode originar. Eleição, ring e no_destination não entram. */
const VALID_ACTIONS = new Set<ConversationAction>([
  "call",
  "ack",
  "accept",
  "reject",
  "cancel",
  "activate",
  "end",
  "timeout",
  "disconnect",
  "activity",
]);

function parseSignalInput(data: any) {
  const action = String(data?.action ?? "") as ConversationAction;
  const availability = String(data?.availability ?? "AVAILABLE");
  return {
    action: VALID_ACTIONS.has(action) ? action : null,
    eventId: String(data?.eventId ?? "").slice(0, 64),
    sessionId: data?.sessionId ? String(data.sessionId).slice(0, 64) : null,
    demoCode: data?.demoCode ? String(data.demoCode).slice(0, 16).toUpperCase() : null,
    demoToken: data?.demoToken ? String(data.demoToken).slice(0, 64) : null,
    availability: availability === "AWAY" ? ("AWAY" as const) : ("AVAILABLE" as const),
  };
}

function parseReadInput(data: any) {
  const availability = String(data?.availability ?? "AVAILABLE");
  return {
    sessionId: data?.sessionId ? String(data.sessionId).slice(0, 64) : null,
    demoCode: data?.demoCode ? String(data.demoCode).slice(0, 16).toUpperCase() : null,
    demoToken: data?.demoToken ? String(data.demoToken).slice(0, 64) : null,
    availability: availability === "AWAY" ? ("AWAY" as const) : ("AVAILABLE" as const),
  };
}

async function authorizeParticipant(db: Db, input: {
  sessionId: string | null;
  demoCode: string | null;
  demoToken: string | null;
}): Promise<ParticipantInfo> {
  // Sala de demonstração: prova por demoCode + demoToken (cada aparelho tem o seu).
  if (input.demoCode && input.demoToken) {
    const { resolveDemoRoom } = await import("./demo.server");
    const resolved = await resolveDemoRoom(db, input.demoCode, input.demoToken);
    if (!resolved) {
      const { logEvent } = await import("./logging");
      logEvent("OWNERSHIP_DENIED", { room: input.demoCode, context: "conversation" });
      throw new AppError("forbidden");
    }
    const party = resolved.role === "host" ? ("merchant" as const) : ("tourist" as const);
    return {
      identity: `demo:${input.demoCode}:${resolved.role}`,
      role: resolved.role === "host" ? "host" : "guest",
      party,
      displayName: null,
      youAre: party,
      merchantName: null,
      attendantName: null,
      merchantId: null,
      locationId: null,
      language: null,
      roomKey: `demo:${input.demoCode}`,
      isDemo: true,
      sessionId: null,
      userId: null,
    };
  }

  // Sala por sessão: ownership da sessão (IDOR/BOLA bloqueado na raiz).
  if (!input.sessionId) throw new AppError("invalid_input");
  const { resolveOwnedSession } = await import("./sessions.functions");
  const session = await resolveOwnedSession(db, input.sessionId, {
    demoCode: input.demoCode,
    demoToken: input.demoToken,
  });

  const { resolveOptionalUserId } = await import("./core/identity.server");
  const userId = await resolveOptionalUserId();
  const identity = userId ? `user:${userId}` : `anon:${session.client_hash ?? session.id}`;

  let merchantName: string | null = null;
  let attendantName: string | null = null;
  let displayName: string | null = null;
  let youAre: "tourist" | "merchant" = "tourist";

  if (session.merchant_id) {
    const { data: merchant } = await db
      .from("merchants")
      .select("name")
      .eq("id", session.merchant_id)
      .maybeSingle();
    merchantName = merchant?.name ?? null;

    if (userId) {
      const { data: member } = await db
        .from("merchant_members")
        .select("display_name, user_id")
        .eq("merchant_id", session.merchant_id)
        .eq("user_id", userId)
        .maybeSingle();
      if (member) {
        youAre = "merchant";
        displayName = member.display_name ?? null;
      }
    }
  }

  if (session.attendant_user_id && session.merchant_id) {
    const { data: attendant } = await db
      .from("merchant_members")
      .select("display_name")
      .eq("merchant_id", session.merchant_id)
      .eq("user_id", session.attendant_user_id)
      .maybeSingle();
    attendantName = attendant?.display_name ?? null;
  }

  return {
    identity,
    role: youAre === "merchant" ? "host" : "guest",
    party: youAre,
    displayName,
    youAre,
    merchantName,
    attendantName,
    merchantId: session.merchant_id ?? null,
    locationId: session.location_id ?? null,
    language: session.source_language ?? null,
    roomKey: deriveRoomKey(session),
    isDemo: false,
    sessionId: session.id,
    userId,
  };
}

/**
 * Sala da conversa — Establishment → Point → Canal → atendimento.
 *
 * O QR identifica o PONTO, nunca a pessoa nem o aparelho. Dentro do ponto, o
 * CANAL (ponto de atendimento cadastrado) é a camada de roteamento: é nele
 * que as duas pontas se encontram antes de existir conversa.
 *
 * Quando o despacho já vinculou turista e atendente (support_request), a sala
 * passa a ser a DAQUELE atendimento: vários turistas no mesmo Point/Canal
 * nunca compartilham chamada, participantes nem falas.
 */
export function deriveRoomKey(session: {
  id: string;
  merchant_id?: string | null;
  location_id?: string | null;
  support_request_id?: string | null;
}): string {
  if (!session.merchant_id) return `session:${session.id}`;
  const channel = session.location_id ? `:ch:${session.location_id}` : ":ch:default";
  if (session.support_request_id) {
    return `point:merchant:${session.merchant_id}${channel}:att:${session.support_request_id}`;
  }
  return `point:merchant:${session.merchant_id}${channel}`;
}

/**
 * Antes de ACTIVE: plano do estabelecimento ou saldo pré-pago. Falhar aqui
 * bloqueia o início do relógio faturável, mas nunca desconecta do ponto.
 */
function activationGuard(db: Db, participant: ParticipantInfo) {
  if (participant.isDemo) return undefined;
  return async () => {
    if (participant.merchantId) {
      const { assertMerchantCanServe } = await import("./dispatch.server");
      await assertMerchantCanServe(db, participant.merchantId);
      return;
    }
    if (participant.userId) {
      const { getWallet } = await import("./core/credits/credits.server");
      const wallet = await getWallet(db, { userId: participant.userId, merchantId: null });
      if (!wallet.active) throw new AppError("quota_exceeded");
    }
  };
}

export interface PointStatus {
  counterpartPresent: boolean;
  counterpartAvailable: boolean;
  canStartCall: boolean;
  waiting: "no_counterpart" | "no_availability" | "none";
  participants: Array<{
    identity: string;
    party: "tourist" | "merchant";
    displayName: string | null;
    connection: "ONLINE" | "RECONNECTING" | "OFFLINE";
    availability: "AVAILABLE" | "BUSY" | "AWAY";
    isYou: boolean;
  }>;
}

function toPointStatus(
  snapshot: { counterpartPresent: boolean; counterpartAvailable: boolean; canStartCall: boolean; waiting: any; participants: LiveParticipant[] },
  identity: string,
): PointStatus {
  return {
    counterpartPresent: snapshot.counterpartPresent,
    counterpartAvailable: snapshot.counterpartAvailable,
    canStartCall: snapshot.canStartCall,
    waiting: snapshot.waiting,
    participants: snapshot.participants
      .filter((p) => p.connection !== "OFFLINE")
      .map((p) => ({
        identity: p.identity,
        party: p.party,
        displayName: p.displayName,
        connection: p.connection,
        availability: p.availability,
        isYou: p.identity === identity,
      })),
  };
}

export interface ConversationStateResponse extends SignalResult {
  youAre: "tourist" | "merchant";
  merchantName: string | null;
  attendantName: string | null;
  point: PointStatus;
  timeouts: {
    inactivityTimeoutSeconds: number;
    warningBeforeTimeoutSeconds: number;
    ringTimeoutSeconds: number;
    ackTimeoutSeconds: number;
  };
}

export const signalConversation = createServerFn({ method: "POST" })
  .inputValidator(parseSignalInput)
  .handler(async ({ data }) => {
    if (!data.action) throw new AppError("invalid_input");
    if (!data.eventId) throw new AppError("invalid_input");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { applyRoomSignal } = await import("./core/conversation/state.server");
    const { touchPresence, getPointSnapshot, electDestination } = await import(
      "./core/conversation/presence.server"
    );

    const participant = await authorizeParticipant(supabaseAdmin, data);

    // Presença primeiro: a decisão de chamar depende do estado real do ponto.
    await touchPresence(supabaseAdmin, {
      roomKey: participant.roomKey,
      identity: participant.identity,
      role: participant.role,
      party: participant.party,
      displayName: participant.displayName,
      availability: data.availability,
    });

    let waitingReason: ConversationNotice = null;
    if (data.action === "call") {
      const snapshot = await getPointSnapshot(supabaseAdmin, participant.roomKey, participant.identity);
      waitingReason = snapshot.canStartCall
        ? null
        : snapshot.counterpartPresent
          ? "no_availability"
          : "no_counterpart";
    }

    const result = await applyRoomSignal(supabaseAdmin, {
      roomKey: participant.roomKey,
      action: data.action,
      identity: participant.identity,
      eventId: data.eventId,
      waitingReason,
      elect:
        data.action === "call"
          ? () =>
              electDestination(supabaseAdmin, {
                roomKey: participant.roomKey,
                identity: participant.identity,
                merchantId: participant.merchantId,
                locationId: participant.locationId,
                language: participant.language,
              })
          : undefined,
      assertCanActivate: activationGuard(supabaseAdmin, participant),
    });

    // O relógio faturável começa EXCLUSIVAMENTE em ACTIVE — e uma única vez
    // por conversa. Reconexão, refresh ou remontagem não reiniciam nada.
    if (result.state === "ACTIVE" && participant.sessionId) {
      const { startBillableClock } = await import("./sessions.server");
      await startBillableClock(supabaseAdmin, participant.sessionId);
    }

    const snapshot = await getPointSnapshot(supabaseAdmin, participant.roomKey, participant.identity);

    return {
      ...result,
      youAre: participant.youAre,
      point: toPointStatus(snapshot, participant.identity),
    };
  });

export const getConversationState = createServerFn({ method: "GET" })
  .inputValidator(parseReadInput)
  .handler(async ({ data }): Promise<ConversationStateResponse> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getRoomState, getConversationTimeouts } = await import("./core/conversation/state.server");
    const { touchPresence, getPointSnapshot } = await import("./core/conversation/presence.server");

    const participant = await authorizeParticipant(supabaseAdmin, data);

    // Cada leitura é também um sinal de vida no ponto. Estar presente não
    // cria sessão, não chama ninguém e não consome minutos.
    await touchPresence(supabaseAdmin, {
      roomKey: participant.roomKey,
      identity: participant.identity,
      role: participant.role,
      party: participant.party,
      displayName: participant.displayName,
      availability: data.availability,
    });

    const [state, timeouts, snapshot] = await Promise.all([
      getRoomState(supabaseAdmin, participant.roomKey, participant.identity),
      getConversationTimeouts(supabaseAdmin),
      getPointSnapshot(supabaseAdmin, participant.roomKey, participant.identity),
    ]);

    return {
      ...state,
      youAre: participant.youAre,
      merchantName: participant.merchantName,
      attendantName: participant.attendantName,
      point: toPointStatus(snapshot, participant.identity),
      timeouts,
    };
  });

/** Sai do ponto (fechar a tela). Não encerra conversa: só remove a presença. */
export const leavePoint = createServerFn({ method: "POST" })
  .inputValidator(parseReadInput)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { releasePresence } = await import("./core/conversation/presence.server");
    const participant = await authorizeParticipant(supabaseAdmin, data);
    await releasePresence(supabaseAdmin, participant.roomKey, participant.identity);
    return { ok: true };
  });

/**
 * Falas da conversa — entrega, ordem e reconciliação.
 *
 * A fala NUNCA muda o estado da conversa: quem decide SEARCHING, ACCEPTED,
 * ACTIVE ou encerramento continua sendo a máquina única. Estas funções só
 * garantem que o que foi dito chega, na ordem certa, uma única vez.
 */
function parseSendInput(data: any) {
  return {
    sessionId: data?.sessionId ? String(data.sessionId).slice(0, 64) : null,
    demoCode: data?.demoCode ? String(data.demoCode).slice(0, 16).toUpperCase() : null,
    demoToken: data?.demoToken ? String(data.demoToken).slice(0, 64) : null,
    utteranceId: String(data?.utteranceId ?? "").slice(0, 64),
    fromLanguage: String(data?.fromLanguage ?? "").slice(0, 16),
    toLanguage: String(data?.toLanguage ?? "").slice(0, 16),
    audioMs: Number.isFinite(Number(data?.audioMs)) ? Math.floor(Number(data.audioMs)) : 0,
  };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * ENVIAR explícito (fase 1). O servidor persiste a mensagem de voz como SENT
 * e devolve o ACK. Nada foi traduzido nem cobrado ainda. O mesmo
 * utteranceId reenviado (duplo toque, retry, reconexão) devolve a MESMA
 * mensagem — nunca duas.
 */
export const sendUtterance = createServerFn({ method: "POST" })
  .inputValidator(parseSendInput)
  .handler(async ({ data }) => {
    if (!UUID_RE.test(data.utteranceId)) throw new AppError("invalid_input");
    if (data.audioMs <= 0 || data.audioMs > 120_000) throw new AppError("invalid_input");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { recordUtterance } = await import("./core/conversation/utterances.server");
    const { getRoomState } = await import("./core/conversation/state.server");

    const participant = await authorizeParticipant(supabaseAdmin, data);

    // Só dentro de uma conversa ACTIVE. Session encerrada não aceita áudio.
    const room = await getRoomState(supabaseAdmin, participant.roomKey, participant.identity);
    if (room.state !== "ACTIVE") throw new AppError("forbidden");

    const utterance = await recordUtterance(supabaseAdmin, {
      roomKey: participant.roomKey,
      sessionId: participant.sessionId,
      utteranceId: data.utteranceId,
      senderIdentity: participant.identity,
      senderParty: participant.party,
      fromLanguage: data.fromLanguage,
      toLanguage: data.toLanguage,
      original: "",
      translated: "",
      status: "SENT",
      audioMs: data.audioMs,
    });
    if (utterance.senderIdentity !== participant.identity) throw new AppError("forbidden");

    return { utteranceId: utterance.utteranceId, seq: utterance.seq, status: utterance.status };
  });

function parseCompleteInput(data: any) {
  return {
    sessionId: data?.sessionId ? String(data.sessionId).slice(0, 64) : null,
    demoCode: data?.demoCode ? String(data.demoCode).slice(0, 16).toUpperCase() : null,
    demoToken: data?.demoToken ? String(data.demoToken).slice(0, 64) : null,
    utteranceId: String(data?.utteranceId ?? "").slice(0, 64),
    ok: data?.ok === true,
    original: String(data?.original ?? "").slice(0, 2000),
    translated: String(data?.translated ?? "").slice(0, 2000),
  };
}

/**
 * Fase 2: o remetente conclui a tradução de uma mensagem JÁ confirmada.
 * Só aqui existe consumo: um débito por mensagem traduzida, pelos segundos
 * de áudio enviados ao provedor — idempotente por utteranceId.
 */
export const completeUtteranceTranslation = createServerFn({ method: "POST" })
  .inputValidator(parseCompleteInput)
  .handler(async ({ data }) => {
    if (!UUID_RE.test(data.utteranceId)) throw new AppError("invalid_input");
    if (data.ok && (!data.original.trim() || !data.translated.trim())) throw new AppError("invalid_input");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { completeUtterance } = await import("./core/conversation/utterances.server");
    const { billableSecondsForAudio } = await import("./core/conversation/utterance-machine");

    const participant = await authorizeParticipant(supabaseAdmin, data);
    const { row, transitioned } = await completeUtterance(supabaseAdmin, {
      roomKey: participant.roomKey,
      senderIdentity: participant.identity,
      utteranceId: data.utteranceId,
      result: data.ok ? { ok: true, original: data.original, translated: data.translated } : { ok: false },
    });
    if (!row) throw new AppError("not_found");

    if (transitioned && row.status === "TRANSLATED" && participant.sessionId) {
      const { data: session } = await supabaseAdmin
        .from("translation_sessions")
        .select("id, user_id, merchant_id")
        .eq("id", participant.sessionId)
        .maybeSingle();
      const seconds = billableSecondsForAudio(row.audioMs);
      if (session && seconds > 0 && (session.user_id || session.merchant_id)) {
        const { consumeSeconds } = await import("./core/credits/credits.server");
        await consumeSeconds(supabaseAdmin, {
          userId: session.user_id ?? null,
          merchantId: session.merchant_id ?? null,
          seconds,
          sessionId: session.id,
          utteranceId: row.utteranceId,
        });
      }
    }
    return { utteranceId: row.utteranceId, seq: row.seq, status: row.status };
  });

function parsePullInput(data: any) {
  return {
    sessionId: data?.sessionId ? String(data.sessionId).slice(0, 64) : null,
    demoCode: data?.demoCode ? String(data.demoCode).slice(0, 16).toUpperCase() : null,
    demoToken: data?.demoToken ? String(data.demoToken).slice(0, 64) : null,
    afterSeq: Number.isFinite(Number(data?.afterSeq)) ? Math.max(0, Number(data.afterSeq)) : 0,
    playbackStarted: Array.isArray(data?.playbackStarted)
      ? data.playbackStarted.slice(0, 50).map((v: unknown) => String(v).slice(0, 64))
      : [],
    playbackCompleted: Array.isArray(data?.playbackCompleted)
      ? data.playbackCompleted.slice(0, 50).map((v: unknown) => String(v).slice(0, 64))
      : [],
  };
}

/**
 * Leitura autoritativa das falas novas. O mesmo caminho serve para realtime
 * e para recuperação: a interface nunca precisa de duas lógicas.
 */
export const pullUtterances = createServerFn({ method: "POST" })
  .inputValidator(parsePullInput)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { listUtterancesSince, markDelivered, markPlaybackStarted, markPlaybackCompleted } = await import(
      "./core/conversation/utterances.server"
    );

    const participant = await authorizeParticipant(supabaseAdmin, data);

    if (data.playbackStarted.length) {
      await markPlaybackStarted(
        supabaseAdmin,
        participant.roomKey,
        participant.identity,
        data.playbackStarted,
      );
    }

    if (data.playbackCompleted.length) {
      await markPlaybackCompleted(
        supabaseAdmin,
        participant.roomKey,
        participant.identity,
        data.playbackCompleted,
      );
    }

    const rows = await listUtterancesSince(supabaseAdmin, participant.roomKey, data.afterSeq);

    // "Entregue" é fato do aparelho destinatário, nunca do remetente.
    const incoming = rows.filter(
      (r) => r.senderIdentity !== participant.identity && r.status === "TRANSLATED",
    );
    await markDelivered(
      supabaseAdmin,
      participant.roomKey,
      participant.identity,
      incoming.map((r) => r.utteranceId),
    );

    return {
      utterances: rows.map((r) => ({
        utteranceId: r.utteranceId,
        seq: r.seq,
        mine: r.senderIdentity === participant.identity,
        fromLanguage: r.fromLanguage,
        toLanguage: r.toLanguage,
        original: r.original,
        translated: r.translated,
        status: r.status,
        audioMs: r.audioMs,
        confirmedAt: r.confirmedAt,
      })),
    };
  });
