import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/para-guias")({
  beforeLoad: () => {
    throw redirect({ statusCode: 301, to: "/receptivos" });
  },
});
