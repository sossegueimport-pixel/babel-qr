import { createServerFn } from "@tanstack/react-start";
import { logEvent } from "./logging";
import { toSafeMessage } from "./core/errors";

/**
 * Fronteira HTTP da camada de comunicação.
 * Toda a lógica de provedor vive em CORE/Communication (CommunicationService),
 * que hoje resolve para o Azure. A chave permanente NUNCA sai do servidor:
 * entregamos apenas um token temporário emitido pelo STS oficial.
 */
export const getAzureToken = createServerFn({ method: "POST" })
  .inputValidator((data: { sessionId: string }) => {
    if (!data || typeof data.sessionId !== "string" || data.sessionId.length < 10) {
      throw new Error("Sessão inválida.");
    }
    return { sessionId: data.sessionId };
  })
  .handler(async ({ data }) => {
    const { CommunicationService } = await import("./core/communication/service.server");

    if (!CommunicationService.isConfigured()) {
      logEvent("AZURE_ERROR", { reason: "not_configured" });
      throw new Error("Serviço de tradução indisponível no momento.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: session } = await supabaseAdmin
      .from("translation_sessions")
      .select("id, status")
      .eq("id", data.sessionId)
      .maybeSingle();

    if (!session || session.status !== "active") {
      throw new Error("Esta sessão não está mais ativa.");
    }

    try {
      const credential = await CommunicationService.issueRealtimeCredential();
      logEvent("AZURE_TOKEN_ISSUED", { sessionId: data.sessionId });
      // Somente token de vida curta + região são devolvidos ao navegador.
      return credential;
    } catch (err) {
      throw new Error(toSafeMessage(err, "provider_unavailable"));
    }
  });

/** Health check: valida a configuração sem jamais expor credenciais. */
export const getAzureHealth = createServerFn({ method: "GET" }).handler(async () => {
  const { CommunicationService } = await import("./core/communication/service.server");
  const health = await CommunicationService.health();
  logEvent("AZURE_HEALTH_CHECK", { configured: health.configured, connection: health.connection });
  return health;
});
