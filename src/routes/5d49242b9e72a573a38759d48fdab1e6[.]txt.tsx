import { createFileRoute } from "@tanstack/react-router";
import { INDEXNOW_KEY } from "@/lib/seo/indexnow";

/** Arquivo de verificação do IndexNow. Deve permanecer disponível. */
export const Route = createFileRoute("/5d49242b9e72a573a38759d48fdab1e6.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(INDEXNOW_KEY, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=86400",
          },
        }),
    },
  },
});
