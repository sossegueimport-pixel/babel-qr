import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { logEvent } from "./logging";
import { toSafeMessage, AppError } from "./core/errors";

/**
 * Fronteira HTTP da camada de comunicação.
 * Toda a lógica de provedor vive em CORE/Communication (CommunicationService),
 * que hoje resolve para o Azure. A chave permanente NUNCA sai do servidor:
 * entregamos apenas um token temporário emitido pelo STS oficial.
 *
 * A decisão de acesso NÃO vive aqui: ela é delegada integralmente à raiz
 * única `assertTranslationAccess` (core/authorization.server.ts).
 */
export const getAzureToken = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { sessionId: string }) => {
    if (!data || typeof data.sessionId !== "string" || data.sessionId.length < 10) {
      throw new AppError("invalid_input");
    }
    // Entrada NÃO confiável: só é usada como chave de busca, nunca como prova.
    return { sessionId: data.sessionId };
  })
  .handler(async ({ data, context }) => {
    const userId = context.userId;
    const { assertTranslationAccess } = await import("./core/authorization.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // AUTH -> SESSION -> OWNERSHIP -> ENTITLEMENT/CAPABILITY -> FLAG -> CRÉDITO -> RATE LIMIT
    let merchantId: string | null = null;
    try {
      const access = await assertTranslationAccess(supabaseAdmin, userId, data.sessionId);
      merchantId = access.merchantId;
    } catch (err) {
      logEvent("AZURE_TOKEN_DENIED", {
        sessionId: data.sessionId,
        userId,
        reason: err instanceof AppError ? err.code : "denied",
      });
      throw err instanceof AppError ? err : new AppError("forbidden");
    }

    const { CommunicationService } = await import("./core/communication/service.server");
    if (!CommunicationService.isConfigured()) {
      logEvent("AZURE_ERROR", { reason: "not_configured" });
      throw new AppError("provider_unavailable");
    }

    try {
      const credential = await CommunicationService.issueRealtimeCredential();
      logEvent("AZURE_TOKEN_ISSUED", { sessionId: data.sessionId, userId, merchantId });
      // Somente token de vida curta + região são devolvidos ao navegador.
      return credential;
    } catch (err) {
      throw new AppError("provider_unavailable", toSafeMessage(err, "provider_unavailable"));
    }
  });

/**
 * Token para a DEMONSTRAÇÃO pública (sem conta). A decisão continua na raiz
 * única: a posse é provada pelo par código+token da sala, e as travas
 * TRANSLATION_ENABLED / DEMO_ENABLED / orçamento / rate limit continuam valendo.
 */
export const getDemoAzureToken = createServerFn({ method: "POST" })
  .inputValidator((data: { sessionId: string; demoCode: string; demoToken: string }) => {
    const sessionId = String(data?.sessionId ?? "");
    const demoCode = String(data?.demoCode ?? "").slice(0, 16).toUpperCase();
    const demoToken = String(data?.demoToken ?? "").slice(0, 64);
    if (sessionId.length < 10 || demoCode.length < 4 || demoToken.length < 8) {
      throw new AppError("invalid_input");
    }
    return { sessionId, demoCode, demoToken };
  })
  .handler(async ({ data }) => {
    const { getRequestIP } = await import("@tanstack/react-start/server");
    const { hashClient } = await import("./sessions.server");
    const { assertDemoTranslationAccess } = await import("./core/authorization.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let ip = "unknown";
    try {
      ip = getRequestIP({ xForwardedFor: true }) ?? "unknown";
    } catch {
      ip = "unknown";
    }
    const clientHash = await hashClient(`${ip}:demo:${data.demoToken}`);

    try {
      await assertDemoTranslationAccess(supabaseAdmin, { ...data, clientHash });
    } catch (err) {
      logEvent("AZURE_TOKEN_DENIED", {
        sessionId: data.sessionId,
        demo: true,
        reason: err instanceof AppError ? err.code : "denied",
      });
      throw err instanceof AppError ? err : new AppError("forbidden");
    }

    const { CommunicationService } = await import("./core/communication/service.server");
    if (!CommunicationService.isConfigured()) {
      logEvent("AZURE_ERROR", { reason: "not_configured" });
      throw new AppError("provider_unavailable");
    }
    try {
      const credential = await CommunicationService.issueRealtimeCredential();
      logEvent("AZURE_TOKEN_ISSUED", { sessionId: data.sessionId, demo: true });
      return credential;
    } catch (err) {
      throw new AppError("provider_unavailable", toSafeMessage(err, "provider_unavailable"));
    }
  });


/** Health check: valida a configuração sem jamais expor credenciais. */
export const getAzureHealth = createServerFn({ method: "GET" }).handler(async () => {
  const { CommunicationService } = await import("./core/communication/service.server");
  const health = await CommunicationService.health();
  logEvent("AZURE_HEALTH_CHECK", { configured: health.configured, connection: health.connection });
  return health;
});
