import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/para-hoteis")({
  beforeLoad: () => {
    throw redirect({ statusCode: 301, to: "/hoteis" });
  },
});
