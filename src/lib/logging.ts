export type LogEvent =
  | "SESSION_CREATED"
  | "SESSION_ASSIGNED"
  | "SESSION_ACCEPTED"
  | "SESSION_TRANSFERRED"
  | "SESSION_COMPLETED"
  | "SESSION_RATE_LIMITED"
  | "AZURE_TOKEN_ISSUED"
  | "AZURE_TOKEN_DENIED"
  | "AZURE_CONNECTION_STARTED"
  | "AZURE_CONNECTION_ESTABLISHED"
  | "MICROPHONE_STARTED"
  | "TRANSLATION_STARTED"
  | "TRANSLATION_STOPPED"
  | "TRANSLATION_ACCESS_DENIED"
  | "OWNERSHIP_DENIED"
  | "ENTITLEMENT_DENIED"
  | "FEATURE_DISABLED"
  | "RATE_LIMIT_DENIED"
  | "FEATURE_FLAG_CHANGED"
  | "SESSION_HEARTBEAT"
  | "SESSION_ENDED"
  | "SESSION_TIMEOUT"
  | "AZURE_ERROR"
  | "BILLING_ERROR"
  | "PAYMENT_ATTEMPT_STARTED"
  | "PAYMENT_ATTEMPT_RESULT"
  | "PAYMENT_STATUS_CHECKED"
  | "SUPPORT_REQUESTED"
  | "SUPPORT_OFFERED"
  | "SUPPORT_ACCEPTED"
  | "CONVERSATION_STATE_CHANGED"
  | "CONVERSATION_TRANSITION_DENIED"
  | "CONVERSATION_DIAGNOSTIC"
  | "SUPPORT_DECLINED"
  | "SUPPORT_CANCELLED"
  | "SUPPORT_EXPIRED"
  | "SECURITY_EVENT"
  | "AZURE_HEALTH_CHECK";

const SENSITIVE = /(key|token|secret|password|authorization)/i;

/** Log estruturado. Nunca registra chaves, tokens, áudio ou conteúdo de conversa. */
export function logEvent(event: LogEvent, data: Record<string, unknown> = {}) {
  const safe: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    if (SENSITIVE.test(k)) continue;
    if (typeof v === "string" && v.length > 120) continue;
    safe[k] = v;
  }
  console.log(JSON.stringify({ event, at: new Date().toISOString(), ...safe }));
}
