import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/para-viajantes")({
  beforeLoad: () => {
    throw redirect({ to: "/for-travelers" });
  },
});
