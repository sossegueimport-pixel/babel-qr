/**
 * CORE / Credits (servidor) — leitura de saldo e débito de minutos.
 *
 * O celular apenas exibe o saldo; quem debita é sempre o servidor, ao fechar
 * um trecho de conversa. Nenhum módulo pode criar sua própria contabilidade.
 */
import { debitPlan, summarizeWallet, EMPTY_WALLET } from "./wallet";
import type { CreditGrant, WalletState } from "./wallet";
import {
  creditIdempotencyKey,
  signedSeconds,
  transactionTypeForGrantSource,
} from "./ledger";
import type { CreditTransactionInput, CreditTransactionType } from "./ledger";

type AnyClient = { from: (t: string) => any };

export interface WalletScope {
  userId: string | null;
  merchantId: string | null;
}

function mapGrant(row: any): CreditGrant {
  return {
    id: row.id as string,
    minutes: Number(row.minutes ?? 0),
    secondsUsed: Number(row.seconds_used ?? 0),
    validFrom: row.valid_from as string,
    validUntil: row.valid_until as string,
    offlineAllowed: Boolean(row.offline_allowed),
    source: (row.source as string) ?? "purchase",
  };
}

/**
 * Livro-caixa: registra o movimento com sinal determinístico e chave
 * idempotente. Reprocessar o mesmo movimento não duplica o lançamento —
 * o índice único da chave resolve a corrida.
 */
export async function recordCreditTransaction(db: AnyClient, input: CreditTransactionInput) {
  const seconds = signedSeconds(input.type, input.seconds);
  if (seconds === 0) return { recorded: false as const, reason: "no_seconds" as const };

  const idempotencyKey = creditIdempotencyKey(
    input.type,
    { referenceType: input.referenceType, referenceId: input.referenceId },
    input.grantId ?? undefined,
  );

  const { error } = await db.from("credit_transactions").insert({
    user_id: input.userId,
    merchant_id: input.merchantId,
    grant_id: input.grantId ?? null,
    type: input.type,
    seconds,
    reference_type: input.referenceType,
    reference_id: input.referenceId,
    idempotency_key: idempotencyKey,
    created_by: input.createdBy ?? null,
    metadata: input.metadata ?? {},
  });

  if (error) return { recorded: false as const, reason: "already_recorded" as const };
  return { recorded: true as const, idempotencyKey, seconds };
}

/** Créditos que valem para este escopo: os da conta e os do estabelecimento. */
export async function listGrants(db: AnyClient, scope: WalletScope): Promise<CreditGrant[]> {
  const grants: CreditGrant[] = [];
  const seen = new Set<string>();

  const push = (rows: any[] | null | undefined) => {
    for (const row of rows ?? []) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      grants.push(mapGrant(row));
    }
  };

  const columns = "id, minutes, seconds_used, valid_from, valid_until, offline_allowed, source";
  if (scope.merchantId) {
    const { data } = await db
      .from("credit_grants")
      .select(columns)
      .eq("merchant_id", scope.merchantId)
      .order("valid_until", { ascending: true });
    push(data);
  }
  if (scope.userId) {
    const { data } = await db
      .from("credit_grants")
      .select(columns)
      .eq("user_id", scope.userId)
      .is("merchant_id", null)
      .order("valid_until", { ascending: true });
    push(data);
  }
  return grants;
}

export async function getWallet(
  db: AnyClient,
  scope: WalletScope,
  now: Date = new Date(),
): Promise<WalletState> {
  if (!scope.userId && !scope.merchantId) return EMPTY_WALLET;
  return summarizeWallet(await listGrants(db, scope), now);
}

export interface GrantInput {
  userId: string;
  merchantId: string | null;
  orderId: string | null;
  minutes: number;
  validityHours: number;
  offlineAllowed: boolean;
  source?: string;
  /** Tipo do lançamento no ledger; derivado de `source` quando ausente. */
  transactionType?: CreditTransactionType;
  /** Origem auditável quando não há pedido (bônus, promoção, ajuste admin). */
  reference?: { referenceType: CreditTransactionInput["referenceType"]; referenceId: string };
  createdBy?: string | null;
}

/**
 * Crédito só nasce de pagamento confirmado (ou de concessão administrativa
 * explícita). Idempotente por pedido: o mesmo pedido nunca credita duas vezes.
 */
export async function grantCredits(db: AnyClient, input: GrantInput) {
  if (input.minutes <= 0) return { granted: false, reason: "no_minutes" as const };

  if (input.orderId) {
    const { data: existing } = await db
      .from("credit_grants")
      .select("id")
      .eq("order_id", input.orderId)
      .maybeSingle();
    if (existing) return { granted: false, reason: "already_granted" as const };
  }

  const now = new Date();
  const { data, error } = await db
    .from("credit_grants")
    .insert({
      user_id: input.userId,
      merchant_id: input.merchantId,
      order_id: input.orderId,
      source: input.source ?? "purchase",
      minutes: input.minutes,
      offline_allowed: input.offlineAllowed,
      valid_from: now.toISOString(),
      valid_until: new Date(now.getTime() + input.validityHours * 3600_000).toISOString(),
    })
    .select("id")
    .single();

  // Corrida entre dois webhooks do mesmo pedido: o índice único resolve.
  if (error) return { granted: false, reason: "already_granted" as const };

  const grantId = data?.id as string;
  const type = input.transactionType ?? transactionTypeForGrantSource(input.source ?? "purchase");
  const reference = input.reference ??
    (input.orderId
      ? ({ referenceType: "order", referenceId: input.orderId } as const)
      : ({ referenceType: "admin", referenceId: grantId } as const));

  // Entrada de minutos sempre deixa rastro tipado e auditável.
  await recordCreditTransaction(db, {
    userId: input.userId,
    merchantId: input.merchantId,
    grantId,
    type,
    seconds: input.minutes * 60,
    referenceType: reference.referenceType,
    referenceId: reference.referenceId,
    createdBy: input.createdBy ?? null,
    metadata: { minutes: input.minutes, validityHours: input.validityHours },
  });

  return { granted: true, grantId };
}

export interface ConsumeInput extends WalletScope {
  seconds: number;
  sessionId?: string | null;
  offline?: boolean;
  correlationId?: string | null;
  /** Consumo por mensagem de voz traduzida: idempotente por fala. */
  utteranceId?: string | null;
}

/**
 * Debita segundos reais de uso. Idempotente por sessão: reprocessar o
 * encerramento da mesma sessão não cobra de novo.
 */
export async function consumeSeconds(db: AnyClient, input: ConsumeInput) {
  const seconds = Math.max(0, Math.floor(input.seconds));
  if (seconds === 0) return { debited: 0, remainingSeconds: null as number | null };

  if (input.utteranceId) {
    const { data: already } = await db
      .from("credit_usage")
      .select("id")
      .eq("correlation_id", `utt:${input.utteranceId}`)
      .maybeSingle();
    if (already) {
      const wallet = await getWallet(db, input);
      return { debited: 0, remainingSeconds: wallet.remainingSeconds };
    }
  } else if (input.sessionId) {
    const { data: already } = await db
      .from("credit_usage")
      .select("id")
      .eq("session_id", input.sessionId)
      .maybeSingle();
    if (already) {
      const wallet = await getWallet(db, input);
      return { debited: 0, remainingSeconds: wallet.remainingSeconds };
    }
  }

  const grants = await listGrants(db, input);
  const plan = debitPlan(grants, seconds);

  for (const step of plan) {
    const grant = grants.find((g) => g.id === step.grantId)!;
    await db
      .from("credit_grants")
      .update({ seconds_used: grant.secondsUsed + step.seconds })
      .eq("id", grant.id);
    grant.secondsUsed += step.seconds;
  }

  await db.from("credit_usage").insert({
    grant_id: plan[0]?.grantId ?? null,
    user_id: input.userId,
    merchant_id: input.merchantId,
    // Por fala, a idempotência é a própria fala (não a sessão inteira).
    session_id: input.utteranceId ? null : (input.sessionId ?? null),
    seconds,
    offline: Boolean(input.offline),
    correlation_id: input.utteranceId ? `utt:${input.utteranceId}` : (input.correlationId ?? null),
  });

  // Saída de minutos no mesmo livro-caixa das entradas.
  const debited = plan.reduce((a, s) => a + s.seconds, 0);
  if (debited > 0) {
    await recordCreditTransaction(db, {
      userId: input.userId,
      merchantId: input.merchantId,
      grantId: plan[0]?.grantId ?? null,
      type: "USAGE",
      seconds: debited,
      referenceType: input.utteranceId ? "utterance" : "session",
      referenceId: input.utteranceId ?? input.sessionId ?? input.correlationId ?? crypto.randomUUID(),
      metadata: { offline: Boolean(input.offline), sessionId: input.sessionId ?? "" },
    });
  }

  const wallet = summarizeWallet(grants);
  return { debited, remainingSeconds: wallet.remainingSeconds };
}
