/**
 * CORE / Synchronization — fila de eventos gerada em modo offline, enviada
 * quando a Internet volta. Idempotente por `eventId`.
 *
 * Minimização: NÃO enfileiramos áudio nem transcrição. Só metadados de uso,
 * estado e erro — o suficiente para faturar e diagnosticar.
 */

export type SyncEventType =
  | "usage"
  | "session_state"
  | "attendant_state"
  | "package_state"
  | "error";

export interface SyncEvent {
  eventId: string;
  type: SyncEventType;
  deviceId: string;
  sessionId: string | null;
  occurredAt: string;
  /** Metadados sem conteúdo de conversa. */
  payload: Record<string, string | number | boolean | null>;
}

const FORBIDDEN_KEYS = ["audio", "transcript", "original", "translated", "text", "token", "key"];

/** Barreira de privacidade: rejeita conteúdo de conversa ou segredo na fila. */
export function isSyncSafe(event: SyncEvent): boolean {
  return !Object.keys(event.payload).some((k) =>
    FORBIDDEN_KEYS.some((f) => k.toLowerCase().includes(f)),
  );
}

export interface SyncTransport {
  push: (events: SyncEvent[]) => Promise<{ acceptedIds: string[] }>;
}

export const SyncService = {
  /** Remove duplicados por eventId e descarta eventos não seguros. */
  prepare(events: readonly SyncEvent[]): SyncEvent[] {
    const seen = new Set<string>();
    const out: SyncEvent[] = [];
    for (const e of events) {
      if (seen.has(e.eventId) || !isSyncSafe(e)) continue;
      seen.add(e.eventId);
      out.push(e);
    }
    return out.sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
  },

  /** Envia e devolve o que ainda ficou pendente (para retentar depois). */
  async flush(
    events: readonly SyncEvent[],
    transport: SyncTransport,
  ): Promise<{ sent: number; pending: SyncEvent[] }> {
    const batch = this.prepare(events);
    if (batch.length === 0) return { sent: 0, pending: [] };
    try {
      const { acceptedIds } = await transport.push(batch);
      const accepted = new Set(acceptedIds);
      return { sent: accepted.size, pending: batch.filter((e) => !accepted.has(e.eventId)) };
    } catch {
      return { sent: 0, pending: batch };
    }
  },
};
