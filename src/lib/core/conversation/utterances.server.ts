/**
 * CORE / Conversation utterances (servidor) — registro das falas de UMA
 * conversa.
 *
 * O que este módulo É: o mecanismo de entrega, ordenação, reconciliação e
 * idempotência das falas de uma Conversation/Session.
 *
 * O que este módulo NÃO É: uma segunda máquina de estados. Ele não decide
 * SEARCHING, ACCEPTED, ACTIVE nem encerramento — quem decide isso continua
 * sendo `machine.ts` + `state.server.ts`. Uma fala jamais muda o estado da
 * conversa.
 *
 * Marcos técnicos honestos (nunca "ouvida", que não é verificável):
 *   confirmed  → o servidor recebeu e persistiu;
 *   delivered  → o aparelho destinatário confirmou ter recebido;
 *   playback_started → o aparelho destinatário iniciou a reprodução.
 *
 * Ordem: `seq` é atribuída pelo servidor. Relógio do aparelho, ordem de
 * chegada no websocket e ordem de processamento do navegador nunca ordenam.
 */

import { isServerStatus, type ServerUtteranceStatus } from "./utterance-machine";

type AnyClient = { from: (table: string) => any };

/** Uma fala nunca é um documento: texto curto de conversa falada. */
export const MAX_UTTERANCE_CHARS = 2000;

export interface UtteranceInput {
  roomKey: string;
  sessionId: string | null;
  /** Identificador próprio e idempotente da fala (não é o event_id da conversa). */
  utteranceId: string;
  senderIdentity: string;
  senderParty: "tourist" | "merchant";
  fromLanguage: string;
  toLanguage: string;
  original: string;
  translated: string;
  /** Fase 1 (envio) registra SENT sem texto; o legado registra TRANSLATED. */
  status?: ServerUtteranceStatus;
  audioMs?: number;
}

export interface UtteranceRow {
  utteranceId: string;
  seq: number;
  senderIdentity: string;
  senderParty: "tourist" | "merchant";
  fromLanguage: string;
  toLanguage: string;
  original: string;
  translated: string;
  confirmedAt: string;
  deliveredAt: string | null;
  playbackStartedAt: string | null;
  status: ServerUtteranceStatus;
  audioMs: number;
}

const COLUMNS =
  "utterance_id, seq, sender_identity, sender_party, from_language, to_language, original, translated, confirmed_at, delivered_at, playback_started_at, status, audio_ms";

function mapRow(row: any): UtteranceRow {
  return {
    utteranceId: String(row.utterance_id),
    seq: Number(row.seq),
    senderIdentity: String(row.sender_identity),
    senderParty: row.sender_party === "merchant" ? "merchant" : "tourist",
    fromLanguage: String(row.from_language),
    toLanguage: String(row.to_language),
    original: String(row.original),
    translated: String(row.translated),
    confirmedAt: String(row.confirmed_at),
    deliveredAt: row.delivered_at ?? null,
    playbackStartedAt: row.playback_started_at ?? null,
    status: isServerStatus(row.status) ? row.status : "TRANSLATED",
    audioMs: Number(row.audio_ms ?? 0),
  };
}

async function findByUtteranceId(
  db: AnyClient,
  roomKey: string,
  utteranceId: string,
): Promise<UtteranceRow | null> {
  const { data } = await db
    .from("conversation_utterances")
    .select(COLUMNS)
    .eq("room_key", roomKey)
    .eq("utterance_id", utteranceId)
    .maybeSingle();
  return data ? mapRow(data) : null;
}

async function nextSeq(db: AnyClient, roomKey: string): Promise<number> {
  const { data } = await db
    .from("conversation_utterances")
    .select("seq")
    .eq("room_key", roomKey)
    .order("seq", { ascending: false })
    .limit(1)
    .maybeSingle();
  return Number(data?.seq ?? 0) + 1;
}

/**
 * Registra (confirma) uma fala. O MESMO utteranceId reenviado devolve a fala
 * já existente — nunca cria outra e nunca reordena.
 */
export async function recordUtterance(db: AnyClient, input: UtteranceInput): Promise<UtteranceRow> {
  const existing = await findByUtteranceId(db, input.roomKey, input.utteranceId);
  if (existing) return existing;

  const row = {
    room_key: input.roomKey,
    session_id: input.sessionId,
    utterance_id: input.utteranceId,
    sender_identity: input.senderIdentity,
    sender_party: input.senderParty,
    from_language: input.fromLanguage,
    to_language: input.toLanguage,
    original: input.original.slice(0, MAX_UTTERANCE_CHARS),
    translated: input.translated.slice(0, MAX_UTTERANCE_CHARS),
    confirmed_at: new Date().toISOString(),
    status: input.status ?? "TRANSLATED",
    audio_ms: Math.max(0, Math.min(120_000, Math.floor(input.audioMs ?? 0))),
    translated_at: (input.status ?? "TRANSLATED") === "TRANSLATED" ? new Date().toISOString() : null,
  };

  // Corrida entre dois envios simultâneos: o índice único (room_key, seq) e
  // (room_key, utterance_id) resolvem; em conflito relemos o vencedor.
  for (let attempt = 0; attempt < 4; attempt++) {
    const seq = await nextSeq(db, input.roomKey);
    const { data, error } = await db
      .from("conversation_utterances")
      .insert({ ...row, seq })
      .select(COLUMNS)
      .maybeSingle();
    if (!error && data) return mapRow(data);
    const raced = await findByUtteranceId(db, input.roomKey, input.utteranceId);
    if (raced) return raced;
  }

  throw new Error("utterance_not_persisted");
}

/**
 * Fase 2: o REMETENTE conclui a tradução de uma fala já confirmada (SENT).
 * Idempotente: só a primeira conclusão transiciona (`transitioned=true`), o
 * que garante um único consumo por fala. Ninguém conclui fala alheia.
 */
export async function completeUtterance(
  db: AnyClient,
  input: {
    roomKey: string;
    senderIdentity: string;
    utteranceId: string;
    result: { ok: true; original: string; translated: string } | { ok: false };
  },
): Promise<{ row: UtteranceRow | null; transitioned: boolean }> {
  const patch = input.result.ok
    ? {
        status: "TRANSLATED",
        original: input.result.original.slice(0, MAX_UTTERANCE_CHARS),
        translated: input.result.translated.slice(0, MAX_UTTERANCE_CHARS),
        translated_at: new Date().toISOString(),
      }
    : { status: "TRANSLATION_FAILED" };
  const { data } = await db
    .from("conversation_utterances")
    .update(patch)
    .eq("room_key", input.roomKey)
    .eq("utterance_id", input.utteranceId)
    .eq("sender_identity", input.senderIdentity)
    .eq("status", "SENT")
    .select(COLUMNS)
    .maybeSingle();
  if (data) return { row: mapRow(data), transitioned: true };
  const existing = await findByUtteranceId(db, input.roomKey, input.utteranceId);
  if (existing && existing.senderIdentity !== input.senderIdentity) return { row: null, transitioned: false };
  return { row: existing, transitioned: false };
}

/** O destinatário informa que a reprodução terminou (fato técnico do aparelho). */
export async function markPlaybackCompleted(
  db: AnyClient,
  roomKey: string,
  recipientIdentity: string,
  utteranceIds: string[],
): Promise<void> {
  if (utteranceIds.length === 0) return;
  await db
    .from("conversation_utterances")
    .update({ playback_completed_at: new Date().toISOString() })
    .eq("room_key", roomKey)
    .neq("sender_identity", recipientIdentity)
    .is("playback_completed_at", null)
    .in("utterance_id", utteranceIds.slice(0, 50));
}

/** Falas posteriores a `afterSeq`, sempre na ordem do servidor. */
export async function listUtterancesSince(
  db: AnyClient,
  roomKey: string,
  afterSeq: number,
  limit = 50,
): Promise<UtteranceRow[]> {
  const { data } = await db
    .from("conversation_utterances")
    .select(COLUMNS)
    .eq("room_key", roomKey)
    .gt("seq", afterSeq)
    .order("seq", { ascending: true })
    .limit(limit);
  return (data ?? []).map(mapRow);
}

/** O destinatário confirma o recebimento das falas que não são dele. */
export async function markDelivered(
  db: AnyClient,
  roomKey: string,
  recipientIdentity: string,
  utteranceIds: string[],
): Promise<void> {
  if (utteranceIds.length === 0) return;
  await db
    .from("conversation_utterances")
    .update({ delivered_at: new Date().toISOString() })
    .eq("room_key", roomKey)
    .neq("sender_identity", recipientIdentity)
    .is("delivered_at", null)
    .in("utterance_id", utteranceIds.slice(0, 50));
}

/**
 * O destinatário informa que a reprodução começou. É um fato do aparelho,
 * nunca uma garantia de que a pessoa escutou.
 */
export async function markPlaybackStarted(
  db: AnyClient,
  roomKey: string,
  recipientIdentity: string,
  utteranceIds: string[],
): Promise<void> {
  if (utteranceIds.length === 0) return;
  await db
    .from("conversation_utterances")
    .update({ playback_started_at: new Date().toISOString() })
    .eq("room_key", roomKey)
    .neq("sender_identity", recipientIdentity)
    .is("playback_started_at", null)
    .in("utterance_id", utteranceIds.slice(0, 50));
}

/**
 * Retenção: conteúdo de conversa não sobrevive à conversa. Chamado ao
 * encerrar e na limpeza periódica das salas antigas.
 */
export async function purgeUtterances(db: AnyClient, roomKey: string): Promise<void> {
  await db.from("conversation_utterances").delete().eq("room_key", roomKey);
}

export async function purgeUtterancesForSession(db: AnyClient, sessionId: string): Promise<void> {
  await db.from("conversation_utterances").delete().eq("session_id", sessionId);
}

/** Limpeza de segurança: nada de conteúdo antigo esquecido no banco. */
export async function purgeStaleUtterances(db: AnyClient, olderThanMinutes = 120): Promise<void> {
  const cutoff = new Date(Date.now() - olderThanMinutes * 60_000).toISOString();
  await db.from("conversation_utterances").delete().lt("created_at", cutoff);
}
