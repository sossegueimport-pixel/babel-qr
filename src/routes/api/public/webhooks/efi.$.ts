import { createFileRoute } from "@tanstack/react-router";

/**
 * A Efí acrescenta /pix, /rec ou /cobr ao final da URL cadastrada quando envia
 * a notificação real. Este splat aceita todos os sufixos e delega ao mesmo
 * handler central de webhooks (sem segunda raiz de serviço).
 */
export const Route = createFileRoute("/api/public/webhooks/efi/$")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleProviderWebhook } = await import("@/lib/billing/webhooks.server");
        return handleProviderWebhook("efi", request);
      },
    },
  },
});
