/**
 * CORE / Offline / Eligibility — o Offline NÃO é gratuito e NÃO existe em
 * demonstração/teste. É um benefício vinculado a um pacote PAGO ativo.
 *
 * Regra única da plataforma. Nenhuma tela decide isto sozinha.
 */

export type OfflineSourceKind =
  | "demo" // demonstração / QR de teste
  | "trial" // conta criada sem pacote
  | "daily_pass" // passe diário pago (porta de entrada)
  | "multi_day_pass" // 2/3 dias
  | "weekly_pass"
  | "monthly_pass"
  | "subscription"
  | "credits";

export type OfflineBlockReason =
  | "not_paid" // demo/trial: nunca libera
  | "expired"
  | "refunded"
  | "cancelled"
  | "fraud"
  | "no_credits";

export interface OfflineSource {
  kind: OfflineSourceKind;
  /** Pagamento confirmado pelo webhook (não basta ter iniciado o checkout). */
  paid: boolean;
  startsAt: string;
  /** Null = recorrente ativo. */
  endsAt: string | null;
  status: "active" | "expired" | "refunded" | "cancelled" | "fraud";
  /** Só para `credits`: saldo restante em minutos. */
  creditMinutes?: number;
}

export type OfflineEligibility =
  | { eligible: true; source: OfflineSourceKind; validUntil: string | null }
  | { eligible: false; reason: OfflineBlockReason };

const PAID_KINDS: readonly OfflineSourceKind[] = [
  "daily_pass",
  "multi_day_pass",
  "weekly_pass",
  "monthly_pass",
  "subscription",
  "credits",
];

/** Fonte do direito → offline liberado ou bloqueado/revogado. */
export function evaluateOfflineEligibility(
  source: OfflineSource,
  now: Date = new Date(),
): OfflineEligibility {
  if (source.status === "fraud") return { eligible: false, reason: "fraud" };
  if (source.status === "refunded") return { eligible: false, reason: "refunded" };
  if (source.status === "cancelled") return { eligible: false, reason: "cancelled" };

  if (!PAID_KINDS.includes(source.kind) || !source.paid) {
    return { eligible: false, reason: "not_paid" };
  }
  if (source.kind === "credits" && (source.creditMinutes ?? 0) <= 0) {
    return { eligible: false, reason: "no_credits" };
  }
  if (new Date(source.startsAt) > now) return { eligible: false, reason: "expired" };
  if (source.status === "expired") return { eligible: false, reason: "expired" };
  if (source.endsAt && new Date(source.endsAt) <= now) {
    return { eligible: false, reason: "expired" };
  }

  return { eligible: true, source: source.kind, validUntil: source.endsAt };
}

/** Mensagem ao usuário — sempre amigável, nunca técnica. */
export function offlineBlockMessage(reason: OfflineBlockReason): string {
  const map: Record<OfflineBlockReason, string> = {
    not_paid:
      "O modo offline de emergência faz parte dos pacotes pagos. Ative um pacote para preparar o offline.",
    expired: "Seu acesso offline expirou. Conecte-se à Internet para renovar.",
    refunded: "Seu acesso offline foi encerrado após o estorno do pagamento.",
    cancelled: "Seu acesso offline foi encerrado com o cancelamento do pacote.",
    fraud: "Seu acesso offline foi suspenso. Fale com o suporte.",
    no_credits: "Seus créditos acabaram. Recarregue para continuar usando o modo offline.",
  };
  return map[reason];
}
