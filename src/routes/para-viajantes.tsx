import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/para-viajantes")({
  beforeLoad: () => {
    throw redirect({ statusCode: 301, to: "/for-travelers" });
  },
});
