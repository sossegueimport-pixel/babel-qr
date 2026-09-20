import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/para-motoristas")({
  beforeLoad: () => {
    throw redirect({ statusCode: 301, to: "/transporte" });
  },
});
