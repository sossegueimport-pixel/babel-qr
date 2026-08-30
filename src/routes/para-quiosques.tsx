import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/para-quiosques")({
  beforeLoad: () => {
    throw redirect({ to: "/quiosques" });
  },
});
