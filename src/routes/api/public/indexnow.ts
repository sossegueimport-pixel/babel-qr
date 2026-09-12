import { createFileRoute } from "@tanstack/react-router";
import { INDEXNOW_KEY, submitToIndexNow } from "@/lib/seo/indexnow";
import { allPublicUrls } from "@/lib/seo/urls";

/**
 * Notifica IndexNow sobre páginas novas/alteradas/removidas.
 * Chamador precisa enviar a chave IndexNow no header x-indexnow-key.
 * Não expõe dados privados: só trabalha com URLs públicas do domínio canônico.
 */
export const Route = createFileRoute("/api/public/indexnow")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (request.headers.get("x-indexnow-key") !== INDEXNOW_KEY) {
          return new Response("Unauthorized", { status: 401 });
        }

        let urls: string[] = [];
        try {
          const body = (await request.json()) as { urls?: unknown };
          if (Array.isArray(body?.urls)) {
            urls = body.urls.filter((u): u is string => typeof u === "string");
          }
        } catch {
          urls = [];
        }

        const result = await submitToIndexNow(urls.length > 0 ? urls : allPublicUrls());
        return Response.json(result, { status: result.ok ? 200 : 502 });
      },
    },
  },
});
