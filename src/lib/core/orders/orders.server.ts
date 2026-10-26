/**
 * CORE / Orders — pedido comercial idempotente.
 *
 * Fluxo obrigatório: pedido PENDING → cobrança no provedor → webhook
 * confirmado → pedido PAID → créditos. Nunca liberar minutos porque a tela
 * disse "sucesso".
 */
import { grantCredits } from "../credits/credits.server";

type AnyClient = { from: (t: string) => any };

export type OrderStatus = "PENDING" | "PAID" | "FAILED" | "CANCELLED" | "EXPIRED";

export interface OrderInput {
  userId: string;
  merchantId: string | null;
  mode: "tourist" | "merchant";
  planId: string | null;
  planCode: string;
  provider: string;
  country: string;
  currency: string;
  amountCents: number;
  minutes: number;
  validityHours: number;
  offlineAllowed?: boolean;
  correlationId: string;
}

export interface OrderRow {
  id: string;
  status: OrderStatus;
  correlation_id: string;
  minutes: number;
  validity_hours: number;
  offline_allowed: boolean;
  user_id: string;
  merchant_id: string | null;
  payment_id: string | null;
}

const OPEN_WINDOW_MS = 30 * 60 * 1000;

/**
 * Reaproveita o pedido pendente equivalente (mesmo pacote, mesma conta,
 * últimos 30 min) — clicar de novo, atualizar a página ou voltar depois não
 * pode gerar segunda cobrança.
 */
export async function openOrder(db: AnyClient, input: OrderInput): Promise<OrderRow> {
  const since = new Date(Date.now() - OPEN_WINDOW_MS).toISOString();
  let query = db
    .from("orders")
    .select("id, status, correlation_id, minutes, validity_hours, offline_allowed, user_id, merchant_id, payment_id")
    .eq("user_id", input.userId)
    .eq("plan_code", input.planCode)
    .eq("provider", input.provider)
    .eq("amount_cents", input.amountCents)
    .eq("status", "PENDING")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(1);
  const { data: existing } = await query.maybeSingle();
  if (existing) return existing as OrderRow;

  const { data, error } = await db
    .from("orders")
    .insert({
      user_id: input.userId,
      merchant_id: input.merchantId,
      mode: input.mode,
      plan_id: input.planId,
      plan_code: input.planCode,
      provider: input.provider,
      country: input.country,
      currency: input.currency,
      amount_cents: input.amountCents,
      minutes: input.minutes,
      validity_hours: input.validityHours,
      offline_allowed: input.offlineAllowed ?? true,
      status: "PENDING",
      correlation_id: input.correlationId,
    })
    .select("id, status, correlation_id, minutes, validity_hours, offline_allowed, user_id, merchant_id, payment_id")
    .single();
  if (error) throw new Error("Não foi possível abrir o pedido agora.");
  return data as OrderRow;
}

export async function attachPayment(db: AnyClient, orderId: string, paymentId: string | null) {
  if (!paymentId) return;
  await db.from("orders").update({ payment_id: paymentId }).eq("id", orderId);
}

/** Localiza o pedido pelo pagamento confirmado ou pelo correlation id. */
export async function findOrder(
  db: AnyClient,
  args: { paymentId?: string | null; correlationId?: string | null },
): Promise<OrderRow | null> {
  const columns =
    "id, status, correlation_id, minutes, validity_hours, offline_allowed, user_id, merchant_id, payment_id";
  if (args.paymentId) {
    const { data } = await db.from("orders").select(columns).eq("payment_id", args.paymentId).maybeSingle();
    if (data) return data as OrderRow;
  }
  if (args.correlationId) {
    const { data } = await db
      .from("orders")
      .select(columns)
      .eq("correlation_id", args.correlationId)
      .maybeSingle();
    if (data) return data as OrderRow;
  }
  return null;
}

/**
 * Único caminho para creditar minutos. Chamado apenas depois da confirmação
 * confiável do provedor (webhook validado ou consulta autenticada).
 */
export async function markOrderPaid(
  db: AnyClient,
  args: { paymentId?: string | null; correlationId?: string | null },
) {
  const order = await findOrder(db, args);
  if (!order) return { credited: false, reason: "order_not_found" as const };
  if (order.status === "PAID") return { credited: false, reason: "already_paid" as const };

  await db
    .from("orders")
    .update({ status: "PAID", paid_at: new Date().toISOString() })
    .eq("id", order.id)
    .eq("status", "PENDING");

  const result = await grantCredits(db, {
    userId: order.user_id,
    merchantId: order.merchant_id,
    orderId: order.id,
    minutes: order.minutes,
    validityHours: order.validity_hours,
    offlineAllowed: order.offline_allowed,
  });

  await db.from("audit_logs").insert({
    actor_user_id: order.user_id,
    merchant_id: order.merchant_id,
    action: "ORDER_PAID",
    correlation_id: order.correlation_id,
    metadata: { orderId: order.id, minutes: order.minutes, granted: result.granted },
  });

  // Cobertura offline de emergência (7/15 dias). Nunca bloqueia o pagamento.
  if (order.offline_allowed) {
    try {
      const { packageOfflineDays } = await import("../offline/coverage");
      const { grantOfflineDays } = await import("../offline/coverage.server");
      await grantOfflineDays(db, {
        userId: order.user_id, days: packageOfflineDays(order.minutes),
        source: "package", reference: `order:${order.id}`,
      });
    } catch { /* independente do crédito de minutos */ }
  }

  // Indicação: fatos oficiais (pedido PAID) podem qualificar e recompensar.
  // Nunca bloqueia a confirmação do pagamento.
  try {
    const { readFeatureFlags } = await import("../flags.server");
    if ((await readFeatureFlags(db)).REFERRALS_ENABLED) {
      const { evaluateReferral } = await import("../referrals/rewards.server");
      await evaluateReferral(db, order.user_id);
    }
  } catch {
    /* auditoria da indicação é independente do pagamento */
  }

  return { credited: result.granted, orderId: order.id };
}

export async function markOrderStatus(
  db: AnyClient,
  args: { paymentId?: string | null; correlationId?: string | null; status: OrderStatus },
) {
  const order = await findOrder(db, args);
  if (!order || order.status === "PAID") return;
  await db.from("orders").update({ status: args.status }).eq("id", order.id);
}
