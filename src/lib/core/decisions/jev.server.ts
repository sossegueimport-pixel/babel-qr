/**
 * CORE / Decisões auxiliares — provedor TypeSafe Jev (REFERRAL_ABUSE_RISK).
 *
 * Único ponto de contato com o Jev. Produz apenas uma ANÁLISE tipada, validada
 * por parseAuxiliaryRisk; a política determinística em rewards.server decide.
 * Não acessa carteira, ledger, saldo, pagamento, auth ou RLS.
 * Dados enviados: somente sinais e contagens agregadas (sem IDs, e-mails, tokens).
 */
import type { AuxiliaryRiskInput, AuxiliaryRiskProvider, RiskDecision } from "./decision";
import { RISK_DECISIONS } from "./decision";

export const JEV_MODEL_ID = "typesafe/jev-latest";
const ENDPOINT = "https://ai.gateway.lovable.dev/v1/systemone";
const TIMEOUT_MS = 8000;

type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

export function buildJevRequest(input: AuxiliaryRiskInput) {
  return {
    model: JEV_MODEL_ID,
    state: {
      deterministic_signals: [...input.signals],
      aggregated_facts: input.facts ?? {},
      signal_definitions: {
        shared_device: "Referrer and referred user share a device fingerprint hash.",
        referrer_velocity: "Referrer created many referrals in the last 24h.",
        fast_qualification: "Referral qualified only minutes after attribution.",
        high_rejection_ratio: "Most of the referrer's previous referrals were rejected.",
      },
    },
    questions: {
      risk: {
        type: "choice",
        instructions:
          "Given only `deterministic_signals` and `aggregated_facts`, how likely is it that this referral reward is self-dealing or abuse? Do not assume facts that are not present.",
        criteria: {
          LOW: "No meaningful abuse indicators; pattern looks like an ordinary referral.",
          MEDIUM: "Some indicators present but plausibly legitimate.",
          HIGH: "Indicators together strongly suggest self-referral or reward farming.",
        },
      },
    },
  };
}

/** Converte a resposta bruta no contrato; qualquer desvio → null (sem sinal). */
export function mapJevResponse(raw: unknown, inputReference: string) {
  const risk = (raw as { answers?: { risk?: { choice?: unknown; probabilities?: Record<string, unknown> } } })
    ?.answers?.risk;
  if (!risk || !(RISK_DECISIONS as readonly unknown[]).includes(risk.choice)) return null;
  const p = risk.probabilities?.[risk.choice as string];
  if (typeof p !== "number" || !(p >= 0 && p <= 1)) return null;
  return {
    decisionType: "REFERRAL_RISK",
    decision: risk.choice as RiskDecision,
    confidence: p,
    reasonCode: `jev_${String(risk.choice).toLowerCase()}`,
    modelVersion: JEV_MODEL_ID,
    inputReference,
  };
}

export function createJevReferralRiskProvider(
  opts: { fetchImpl?: FetchLike; apiKey?: string | undefined } = {},
): AuxiliaryRiskProvider {
  return {
    modelVersion: JEV_MODEL_ID,
    required: true, // ligado → indisponibilidade retém para revisão, nunca libera
    async assess(input) {
      const key = opts.apiKey ?? process.env["LOVABLE_API_KEY"];
      if (!key) return null;
      const doFetch = opts.fetchImpl ?? ((u, i) => fetch(u, i));
      const res = await doFetch(ENDPOINT, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          "X-Lovable-AIG-SDK": "fetch",
        },
        body: JSON.stringify(buildJevRequest(input)),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) return null;
      return mapJevResponse(await res.json(), input.inputReference);
    },
  };
}

export const jevReferralRiskProvider = createJevReferralRiskProvider();
