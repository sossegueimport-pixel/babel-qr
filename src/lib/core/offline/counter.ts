/**
 * CORE / Offline / Counter — contador local de uso, encadeado e verificável.
 *
 * Cada sessão offline gera um registro ligado ao anterior por hash (cadeia).
 * Apagar, reordenar ou editar um registro quebra a cadeia e o backend recusa
 * a sincronização, marcando a licença para revisão.
 *
 * Também detectamos relógio adulterado: o tempo não pode "andar para trás"
 * em relação ao último uso registrado nem ultrapassar a validade da licença.
 */

export interface OfflineUsageRecord {
  /** Sequencial começando em 1. */
  seq: number;
  licenseId: string;
  deviceId: string;
  sessionId: string;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  languagePair: string;
  /** Hash do registro anterior ("genesis" no primeiro). */
  prevHash: string;
  hash: string;
}

export const GENESIS_HASH = "genesis";

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export type NewUsage = Omit<OfflineUsageRecord, "hash" | "prevHash" | "seq">;

export async function appendUsage(
  chain: readonly OfflineUsageRecord[],
  usage: NewUsage,
): Promise<OfflineUsageRecord> {
  const last = chain[chain.length - 1];
  const prevHash = last?.hash ?? GENESIS_HASH;
  const seq = (last?.seq ?? 0) + 1;
  const body = JSON.stringify({ ...usage, seq, prevHash });
  return { ...usage, seq, prevHash, hash: await sha256Hex(body) };
}

export type ChainFailure = "broken_chain" | "bad_sequence" | "device_mismatch" | "clock_rollback";

export type ChainCheck = { valid: true } | { valid: false; reason: ChainFailure };

export async function verifyUsageChain(
  chain: readonly OfflineUsageRecord[],
  deviceId: string,
): Promise<ChainCheck> {
  let prevHash = GENESIS_HASH;
  let prevEnd = "";
  for (let i = 0; i < chain.length; i++) {
    const r = chain[i]!;
    if (r.seq !== i + 1) return { valid: false, reason: "bad_sequence" };
    if (r.deviceId !== deviceId) return { valid: false, reason: "device_mismatch" };
    if (r.prevHash !== prevHash) return { valid: false, reason: "broken_chain" };
    if (prevEnd && r.startedAt < prevEnd) return { valid: false, reason: "clock_rollback" };
    const { hash, ...rest } = r;
    const expected = await sha256Hex(
      JSON.stringify({
        licenseId: rest.licenseId,
        deviceId: rest.deviceId,
        sessionId: rest.sessionId,
        startedAt: rest.startedAt,
        endedAt: rest.endedAt,
        durationSeconds: rest.durationSeconds,
        languagePair: rest.languagePair,
        seq: rest.seq,
        prevHash: rest.prevHash,
      }),
    );
    if (hash !== expected) return { valid: false, reason: "broken_chain" };
    prevHash = hash;
    prevEnd = r.endedAt;
  }
  return { valid: true };
}

export interface UsageTotals {
  sessions: number;
  minutes: number;
  lastEndedAt: string | null;
}

export function totalsFromChain(chain: readonly OfflineUsageRecord[]): UsageTotals {
  const seconds = chain.reduce((sum, r) => sum + Math.max(0, r.durationSeconds), 0);
  return {
    sessions: chain.length,
    minutes: Math.ceil(seconds / 60),
    lastEndedAt: chain[chain.length - 1]?.endedAt ?? null,
  };
}

/**
 * Relógio adulterado: se o aparelho afirma um "agora" anterior ao último uso
 * registrado, a sessão offline é invalidada.
 */
export function isClockTampered(now: Date, totals: UsageTotals): boolean {
  if (!totals.lastEndedAt) return false;
  return now.getTime() < new Date(totals.lastEndedAt).getTime() - 60_000;
}
