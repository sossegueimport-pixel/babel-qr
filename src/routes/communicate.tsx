import { createFileRoute } from "@tanstack/react-router";
import { CommunicateHub, hubHead } from "@/components/site/CommunicateHub";

export const Route = createFileRoute("/communicate")({
  head: () => hubHead("en"),
  component: () => <CommunicateHub locale="en" />,
});
