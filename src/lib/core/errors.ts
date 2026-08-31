/**
 * CORE / Security — tratamento de erros.
 * Regra: o usuário nunca recebe stack trace, SQL, nome de tabela, caminho
 * interno ou credencial. O detalhe técnico fica apenas no log estruturado.
 */

export type AppErrorCode =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "invalid_input"
  | "rate_limited"
  | "quota_exceeded"
  | "provider_unavailable"
  | "conflict"
  | "internal";

const FRIENDLY: Record<AppErrorCode, string> = {
  unauthorized: "Você precisa entrar na sua conta para continuar.",
  forbidden: "Você não tem permissão para esta ação.",
  not_found: "Não encontramos o que você procura.",
  invalid_input: "Alguns dados enviados não são válidos.",
  rate_limited: "Muitas tentativas em pouco tempo. Aguarde alguns instantes.",
  quota_exceeded: "O limite de uso do plano foi atingido.",
  provider_unavailable: "O serviço está indisponível no momento. Tente novamente.",
  conflict: "Esta operação já foi realizada.",
  internal: "Algo deu errado. Tente novamente em instantes.",
};

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly httpStatus: number;

  constructor(code: AppErrorCode, message?: string) {
    super(message ?? FRIENDLY[code]);
    this.name = "AppError";
    this.code = code;
    this.httpStatus = httpStatusFor(code);
  }
}

export function httpStatusFor(code: AppErrorCode): number {
  switch (code) {
    case "unauthorized":
      return 401;
    case "forbidden":
      return 403;
    case "not_found":
      return 404;
    case "invalid_input":
      return 400;
    case "rate_limited":
      return 429;
    case "quota_exceeded":
      return 402;
    case "conflict":
      return 409;
    case "provider_unavailable":
      return 503;
    default:
      return 500;
  }
}

const LEAKY = /(select\s|insert\s|update\s|delete\s|from\s+public\.|\/src\/|at\s+\w+\s+\(|node_modules|postgres|supabase\.co|sk_live|sk_test|whsec_|Ocp-Apim|Bearer\s)/i;

/** Converte qualquer erro em uma mensagem segura para exibir ao usuário. */
export function toSafeMessage(err: unknown, fallback: AppErrorCode = "internal"): string {
  if (err instanceof AppError) return err.message;
  if (err instanceof Error && err.message && !LEAKY.test(err.message) && err.message.length <= 160) {
    return err.message;
  }
  return FRIENDLY[fallback];
}

export function friendlyFor(code: AppErrorCode): string {
  return FRIENDLY[code];
}
