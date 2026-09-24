/**
 * CORE / Utterance machine — ciclo de vida de UMA mensagem de voz dentro de
 * uma Conversation/Session. Subordinada à máquina da conversa: nunca cria,
 * reabre ou encerra conversa; só vale enquanto a conversa está ACTIVE.
 *
 * Conversation ≠ áudio. Session ≠ áudio. Utterance = mensagem individual.
 *
 * Remetente:  RECORDING → RECORDED → SENDING → SENT → PROCESSING → TRANSLATED
 * Receptor:   READY → QUEUED → PLAYING → PLAYED
 * Erros:      SEND_FAILED · TRANSLATION_FAILED · PLAYBACK_FAILED
 *
 * "Ouvida" não existe: PLAYED = a reprodução terminou neste aparelho.
 */

export type UtteranceState =
  | "RECORDING"
  | "RECORDED"
  | "SENDING"
  | "SENT"
  | "PROCESSING"
  | "TRANSLATED"
  | "READY"
  | "QUEUED"
  | "PLAYING"
  | "PLAYED"
  | "SEND_FAILED"
  | "TRANSLATION_FAILED"
  | "PLAYBACK_FAILED"
  | "DISCARDED";

export type UtteranceAction =
  | "stop" // parar gravação
  | "discard" // apagar antes de enviar
  | "send" // ENVIAR explícito
  | "ack" // servidor confirmou
  | "send_error"
  | "process" // tradução começou (só após ACK)
  | "translated"
  | "translate_error"
  | "enqueue" // receptor: entrou na fila
  | "play"
  | "played"
  | "play_error"
  | "retry";

/** Estado persistido no servidor (autoridade). */
export type ServerUtteranceStatus = "SENT" | "TRANSLATED" | "TRANSLATION_FAILED";

const T: Partial<Record<UtteranceState, Partial<Record<UtteranceAction, UtteranceState>>>> = {
  RECORDING: { stop: "RECORDED", discard: "DISCARDED" },
  RECORDED: { send: "SENDING", discard: "DISCARDED" },
  SENDING: { ack: "SENT", send_error: "SEND_FAILED" },
  SEND_FAILED: { retry: "SENDING", discard: "DISCARDED" },
  SENT: { process: "PROCESSING" },
  PROCESSING: { translated: "TRANSLATED", translate_error: "TRANSLATION_FAILED" },
  TRANSLATION_FAILED: { retry: "PROCESSING" },
  READY: { enqueue: "QUEUED" },
  QUEUED: { play: "PLAYING" },
  PLAYING: { played: "PLAYED", play_error: "PLAYBACK_FAILED" },
  PLAYBACK_FAILED: { retry: "QUEUED" },
};

export function utteranceTransition(state: UtteranceState, action: UtteranceAction): UtteranceState | null {
  return T[state]?.[action] ?? null;
}

/** Nada antes de SENT sai do aparelho nem chama o provedor de tradução. */
export function isLocalOnly(state: UtteranceState): boolean {
  return state === "RECORDING" || state === "RECORDED" || state === "DISCARDED";
}

export function isServerStatus(v: unknown): v is ServerUtteranceStatus {
  return v === "SENT" || v === "TRANSLATED" || v === "TRANSLATION_FAILED";
}

/**
 * Marca d'água contígua de leitura: avança somente por falas já resolvidas
 * (traduzidas ou falhas). Uma fala ainda em tradução segura a marca, para
 * que a ordem de envio seja a ordem de reprodução — sem perder nenhuma.
 * Falas presas em SENT por mais de `staleMs` deixam de segurar a fila.
 */
export function contiguousWatermark(
  current: number,
  rows: ReadonlyArray<{ seq: number; status: ServerUtteranceStatus; confirmedAt: string }>,
  now = Date.now(),
  staleMs = 60_000,
): number {
  let mark = current;
  const sorted = [...rows].sort((a, b) => a.seq - b.seq);
  for (const r of sorted) {
    if (r.seq <= mark) continue;
    if (r.seq !== mark + 1) break;
    const stale = now - new Date(r.confirmedAt).getTime() > staleMs;
    if (r.status === "SENT" && !stale) break;
    mark = r.seq;
  }
  return mark;
}

/** Custo = uso efetivo do provedor: segundos de áudio enviados, arredondados para cima. */
export function billableSecondsForAudio(audioMs: number): number {
  const ms = Math.max(0, Math.min(120_000, Math.floor(audioMs)));
  return ms === 0 ? 0 : Math.ceil(ms / 1000);
}

/**
 * Fila de reprodução serializada: um único item PLAYING por aparelho.
 * Pura para ser testável; o player concreto só executa o que ela manda.
 */
export class PlaybackQueue<T extends { id: string }> {
  private queue: T[] = [];
  private playing: T | null = null;
  private held = false;
  private done = new Set<string>();

  constructor(private readonly onPlay: (item: T) => void) {}

  enqueue(item: T) {
    if (this.done.has(item.id) || this.playing?.id === item.id) return;
    if (this.queue.some((q) => q.id === item.id)) return;
    this.queue.push(item);
    this.pump();
  }

  /** Segura a fila (ex.: gravando) — nunca interrompe o item em curso. */
  hold(h: boolean) {
    this.held = h;
    if (!h) this.pump();
  }

  /** Chamado SOMENTE quando a reprodução real terminou (ou falhou). */
  finished(id: string) {
    if (this.playing?.id !== id) return;
    this.done.add(id);
    this.playing = null;
    this.pump();
  }

  /** Reprodução bloqueada (autoplay): devolve à frente da fila, sem perder. */
  requeueFront(id: string) {
    if (this.playing?.id !== id) return;
    this.queue.unshift(this.playing);
    this.playing = null;
  }

  resume() {
    this.pump();
  }

  get current() {
    return this.playing;
  }
  get pending() {
    return [...this.queue];
  }
  isDone(id: string) {
    return this.done.has(id);
  }

  private pump() {
    if (this.playing || this.held) return;
    const next = this.queue.shift();
    if (!next) return;
    this.playing = next;
    this.onPlay(next);
  }
}
