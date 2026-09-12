import { createFileRoute } from "@tanstack/react-router";

// Google Search Console HTML-file verification.
// Must stay available at /googlef9b8e973c2365389.html even after verification.
export const Route = createFileRoute("/googlef9b8e973c2365389.html")({
  server: {
    handlers: {
      GET: async () =>
        new Response("google-site-verification: googlef9b8e973c2365389.html", {
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }),
    },
  },
  component: () => null,
});
