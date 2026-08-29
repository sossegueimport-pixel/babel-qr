import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/webhooks/efi")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleProviderWebhook } = await import("@/lib/billing/webhooks.server");
        return handleProviderWebhook("efi", request);
      },
    },
  },
});
