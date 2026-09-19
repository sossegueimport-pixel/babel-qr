import { createFileRoute } from "@tanstack/react-router";
import { CommunicateHub, hubHead } from "@/components/site/CommunicateHub";

export const Route = createFileRoute("/comunicar")({
  head: () => hubHead("pt-br"),
  component: () => <CommunicateHub locale="pt-br" />,
});
