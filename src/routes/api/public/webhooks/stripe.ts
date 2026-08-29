import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/webhooks/stripe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleProviderWebhook } = await import("@/lib/billing/webhooks.server");
        return handleProviderWebhook("stripe", request);
      },
    },
  },
});
