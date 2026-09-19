import { createFileRoute } from "@tanstack/react-router";
import { CommunicateHub, hubHead } from "@/components/site/CommunicateHub";

export const Route = createFileRoute("/comunicarse")({
  head: () => hubHead("es"),
  component: () => <CommunicateHub locale="es" />,
});
