import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

/**
 * Assistente de vendas público. Sem login, sem acesso a dados privados:
 * lê só pacotes públicos ativos e o resumo público do site (llms.txt).
 */
type AssistantResult = { reply: string; error: null | "empty" | "rate_limited" | "unavailable" };

export const askSalesAssistant = createServerFn({ method: "POST" })
  .inputValidator((data: { message: unknown; history?: unknown }) => data)
  .handler(async ({ data }): Promise<AssistantResult> => {
    // Nunca lança: qualquer falha vira resposta segura para o chat.
    try {
      return await answer(data);
    } catch (e) {
      console.warn("[assistant] failed", e instanceof Error ? e.message : e);
      return { reply: "", error: "unavailable" };
    }
  });

async function answer(data: { message: unknown; history?: unknown }): Promise<AssistantResult> {
  const core = await import("./core/assistant/sales");
  const message = core.sanitizeInput(data?.message);
  if (!message) return { reply: "", error: "empty" };
  if (core.looksLikeInjection(message)) return { reply: core.refusalFor(message), error: null };
  // Nível 1: respostas fixas, custo zero de tokens.
  const { quickReply } = await import("./core/assistant/quick-replies");
  const quick = quickReply(message);
  if (quick) return { reply: quick, error: null };

  // IA paga só para contas autenticadas; visitantes ficam nas respostas fixas.
  const { resolveOptionalUserId } = await import("./core/identity.server");
  const userId = await resolveOptionalUserId();
  if (!userId) return { reply: core.anonymousFallback(message), error: null };

  const { rateLimiter, hashRateLimitScope } = await import("./core/rate-limit");
  const ip = getRequestHeader("cf-connecting-ip") ?? getRequestHeader("x-forwarded-for") ?? "anon";
  if (!rateLimiter.check("assistant.chat", hashRateLimitScope(`${userId}:${ip}`)).allowed)
    return { reply: "", error: "rate_limited" };

  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return { reply: "", error: "unavailable" };

  let packages: { name: string; minutes: number; amountCents: number; currency: string }[] = [];
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { listMinutePackages } = await import("./core/packages/packages.server");
    const list = await listMinutePackages(supabaseAdmin, "BR", "BRL");
    packages = list.map((p) => ({ name: p.name, minutes: p.minutes, amountCents: p.amountCents, currency: p.currency }));
  } catch (e) {
    console.warn("[assistant] packages unavailable", e);
  }
  const { buildLlmsTxt } = await import("./seo/llms");
  const history = core.sanitizeHistory(data?.history);

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "X-Lovable-AIG-SDK": "fetch" },
    body: JSON.stringify({
      model: "google/gemini-3.8-flash",
      stream: true,
      max_tokens: 180,
      messages: [
        { role: "system", content: core.salesPrompt(buildLlmsTxt(), packages) },
        ...history,
        { role: "user", content: message },
      ],
    }),
  });
  if (!res.ok || !res.body) {
    console.warn("[assistant] gateway", res.status);
    return { reply: "", error: res.status === 429 ? "rate_limited" : "unavailable" };
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice(5).trim();
      if (payload === "[DONE]") continue;
      try {
        text += JSON.parse(payload).choices?.[0]?.delta?.content ?? "";
      } catch {
        /* quadro parcial */
      }
    }
  }
  const reply = core.scrubOutput(text);
  return reply ? { reply, error: null } : { reply: "", error: "unavailable" };
}
