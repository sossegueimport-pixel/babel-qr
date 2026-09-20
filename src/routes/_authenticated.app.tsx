import { Outlet, createFileRoute } from "@tanstack/react-router";
import { AuthenticatedShell } from "@/components/AuthenticatedShell";

export const Route = createFileRoute("/_authenticated/app")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Meu dashboard — TouristTalk" },
      {
        name: "description",
        content: "Acompanhe seu acesso, minutos disponíveis e os recursos da sua conta TouristTalk.",
      },
      { property: "og:title", content: "Meu dashboard — TouristTalk" },
      {
        property: "og:description",
        content: "Seu espaço central para conversar, acompanhar minutos e administrar o TouristTalk.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AppLayout,
});

function AppLayout() {
  return (
    <AuthenticatedShell>
      <Outlet />
    </AuthenticatedShell>
  );
}
