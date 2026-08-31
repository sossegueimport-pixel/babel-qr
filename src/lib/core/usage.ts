/**
 * CORE / Usage — regras puras de medição de consumo.
 * Nunca depende do conteúdo da conversa: só duração, idiomas, provedor
 * e vínculos (organização, sessão, atendimento).
 */

export interface UsageRecordInput {
  organizationId: string | null;
  sessionId: string;
  supportRequestId?: string | null;
  startedAt: Date;
  endedAt: Date;
  sourceLanguage: string;
  targetLanguage: string;
  provider: string;
  /** Online (Azure) ou offline (motor local). Separado para medir margem. */
  mode?: "online" | "offline";
}

export interface UsageRecord extends UsageRecordInput {
  mode: "online" | "offline";
  durationSeconds: number;
  billableUnits: number;
  estimatedCostCents: number;
}

/** Custo estimado por minuto iniciado (configurável por ambiente). */
export function costPerMinuteCents(): number {
  const raw = process.env?.["USAGE_COST_PER_MINUTE_CENTS"];
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) && n > 0 ? n : 2;
}

export function buildUsageRecord(input: UsageRecordInput): UsageRecord {
  const durationSeconds = Math.max(
    0,
    Math.round((input.endedAt.getTime() - input.startedAt.getTime()) / 1000),
  );
  const billableUnits = Math.ceil(durationSeconds / 60);
  const mode = input.mode ?? "online";
  // Offline não consome Azure: não inventamos custo de provedor onde não existe.
  const estimatedCostCents = mode === "offline" ? 0 : billableUnits * costPerMinuteCents();
  return {
    ...input,
    mode,
    durationSeconds,
    billableUnits,
    estimatedCostCents,
  };
}

/** Alerta antes do bloqueio: 80% do limite dispara aviso. */
export function usageThresholdState(usedMinutes: number, limitMinutes: number) {
  if (limitMinutes <= 0) return "blocked" as const;
  const ratio = usedMinutes / limitMinutes;
  if (ratio >= 1) return "blocked" as const;
  if (ratio >= 0.8) return "warning" as const;
  return "ok" as const;
}
