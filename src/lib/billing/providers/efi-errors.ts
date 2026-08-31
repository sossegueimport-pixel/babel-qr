/** Erro normalizado de provedor de pagamento — nunca carrega credenciais. */
export interface ProviderErrorPayload {
  provider: string;
  operation: string;
  httpStatus: number;
  code: string;
  title: string;
  detail: string;
  chargeId: string | null;
  providerCorrelationId: string | null;
}

export class ProviderApiError extends Error {
  readonly payload: ProviderErrorPayload;

  constructor(payload: ProviderErrorPayload) {
    super(
      `${payload.provider}_${payload.operation}_failed:${payload.httpStatus}:${payload.detail}`,
    );
    this.name = "ProviderApiError";
    this.payload = payload;
  }
}

function firstString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

/** Extrai mensagem legível de qualquer formato de erro da Efí (nunca "[object Object]"). */
export function describeProviderPayload(parsed: unknown): {
  code: string;
  title: string;
  detail: string;
  correlationId: string | null;
} {
  if (!parsed || typeof parsed !== "object") {
    return { code: "unknown", title: "Erro desconhecido", detail: "", correlationId: null };
  }
  const o = parsed as Record<string, unknown>;
  const errorDescription = o["error_description"];
  const nested =
    errorDescription && typeof errorDescription === "object"
      ? (errorDescription as Record<string, unknown>)
      : null;
  const errorsArray = Array.isArray(o["errors"])
    ? ((o["errors"] as unknown[])[0] as Record<string, unknown> | undefined)
    : undefined;

  const code = firstString(
    o["code"] === undefined ? "" : String(o["code"]),
    o["error"],
    nested?.["property"],
    errorsArray?.["code"],
  );
  const detail = firstString(
    typeof errorDescription === "string" ? errorDescription : "",
    nested?.["message"],
    nested?.["mensagem"],
    o["mensagem"],
    o["message"],
    errorsArray?.["message"],
    errorsArray?.["mensagem"],
  );
  const title = firstString(o["error"], nested?.["property"], errorsArray?.["property"], detail);
  const correlationId = firstString(o["correlationId"], o["correlation_id"], o["txid"]) || null;

  return {
    code: code || "unknown",
    title: (title || "Erro do provedor").replace(/[\r\n]+/g, " ").slice(0, 120),
    detail: detail.replace(/[\r\n]+/g, " ").slice(0, 240),
    correlationId,
  };
}
