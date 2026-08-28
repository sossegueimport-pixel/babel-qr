import { createServerFn } from "@tanstack/react-start";
import { logEvent } from "./logging";

/**
 * Corretor de credenciais do Azure Speech.
 * A chave permanente NUNCA sai do servidor: entregamos apenas um token
 * temporário (validade de 10 minutos) emitido pelo endpoint oficial de STS.
 */
export const getAzureToken = createServerFn({ method: "POST" })
  .inputValidator((data: { sessionId: string }) => {
    if (!data || typeof data.sessionId !== "string" || data.sessionId.length < 10) {
      throw new Error("Sessão inválida.");
    }
    return { sessionId: data.sessionId };
  })
  .handler(async ({ data }) => {
    const key = process.env["AZURE_SPEECH_KEY"];
    const region = process.env["AZURE_SPEECH_REGION"];
    if (!key || !region) {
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
      const res = await fetch(
        `https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`,
        { method: "POST", headers: { "Ocp-Apim-Subscription-Key": key, "Content-Length": "0" } },
      );
      if (!res.ok) {
        logEvent("AZURE_ERROR", { reason: "token_http_error", status: res.status });
        throw new Error("token_error");
      }
      const token = await res.text();
      logEvent("AZURE_TOKEN_ISSUED", { sessionId: data.sessionId });
      // Somente token de vida curta + região são devolvidos ao navegador.
      return { token, region, expiresInSeconds: 540 };
    } catch (err) {
      logEvent("AZURE_ERROR", { reason: "token_exception" });
      void err;
      throw new Error("Não foi possível iniciar a tradução neste momento. Tente novamente.");
    }
  });

/** Health check: valida a configuração sem jamais expor credenciais. */
export const getAzureHealth = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env["AZURE_SPEECH_KEY"];
  const region = process.env["AZURE_SPEECH_REGION"];
  const endpoint = process.env["AZURE_SPEECH_ENDPOINT"];

  const configured = Boolean(key && region);
  let connection: "ok" | "fail" | "unknown" = "unknown";

  if (configured) {
    try {
      const res = await fetch(
        `https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`,
        { method: "POST", headers: { "Ocp-Apim-Subscription-Key": key!, "Content-Length": "0" } },
      );
      connection = res.ok ? "ok" : "fail";
    } catch {
      connection = "fail";
    }
  }

  logEvent("AZURE_HEALTH_CHECK", { configured, connection });

  const mask = (v?: string) => (v ? `${v.slice(0, 2)}${"*".repeat(Math.max(3, v.length - 2))}` : null);

  return {
    configured,
    connection,
    api: "Live Interpreter (Speech Translation)",
    regionMasked: mask(region),
    endpointMasked: endpoint ? "*****" : null,
  };
});
