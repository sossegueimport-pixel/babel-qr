import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { detectAiBot, isTrackablePath } from "./lib/seo/ai-bots";

/** Registra visita de robô (só nome, país ISO e caminho curto). Nunca bloqueia a resposta. */
function trackBot(request: Request, ctx: unknown) {
  try {
    if (request.method !== "GET") return;
    const url = new URL(request.url);
    if (url.hostname !== CANONICAL_HOST || !isTrackablePath(url.pathname)) return;
    const bot = detectAiBot(request.headers.get("user-agent"));
    if (!bot) return;
    const country = (request.headers.get("cf-ipcountry") ?? "XX").toUpperCase();
    const task = (async () => {
      const { supabaseAdmin } = await import("./integrations/supabase/client.server");
      await supabaseAdmin.from("activity_events").insert({
        kind: "ai_bot",
        country: /^[A-Z]{2}$/.test(country) ? country : "XX",
        action: bot.slice(0, 16),
        from_language: url.pathname.slice(0, 16),
      });
    })().catch(() => {});
    (ctx as { waitUntil?: (p: Promise<unknown>) => void })?.waitUntil?.(task);
  } catch {
    /* métrica nunca quebra o site */
  }
}

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

const CANONICAL_HOST = "touristtalk.com.br";

/**
 * SEO de ambiente: só o domínio canônico é indexável.
 * Pré-visualizações (*.lovable.app) e hosts alternativos recebem noindex,
 * evitando conteúdo duplicado fora do domínio oficial.
 */
function applyIndexingHeaders(request: Request, response: Response): Response {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/html")) return response;

  const url = new URL(request.url);
  if (url.hostname === CANONICAL_HOST) return response;

  const headers = new Headers(response.headers);
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      trackBot(request, ctx);
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return applyIndexingHeaders(request, await normalizeCatastrophicSsrResponse(response));
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
