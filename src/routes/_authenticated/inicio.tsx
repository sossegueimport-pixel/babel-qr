import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getMyAccess } from "@/lib/access.functions";

export const Route = createFileRoute("/_authenticated/inicio")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Entrando no seu painel — TouristTalk" },
      {
        name: "description",
        content: "Levamos você ao painel certo: administração da plataforma, estabelecimento ou central de atendimento.",
      },
      { property: "og:title", content: "Entrando no seu painel — TouristTalk" },
      { property: "og:description", content: "Redirecionamento automático conforme o seu perfil de acesso." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InicioPage,
});

function InicioPage() {
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({ queryKey: ["my-access"], queryFn: () => getMyAccess() });

  useEffect(() => {
    if (!data) return;
    if (data.admin) void navigate({ to: "/admin", replace: true });
    else if (data.merchant) void navigate({ to: "/painel", replace: true });
    else if (data.attendant) void navigate({ to: "/atendimento", replace: true });
    else void navigate({ to: "/painel", replace: true });
  }, [data, navigate]);

  return (
    <main className="surface-gradient flex min-h-screen items-center justify-center px-5">
      <p className="text-muted-foreground">{isLoading ? "Verificando seu acesso…" : "Abrindo seu painel…"}</p>
    </main>
  );
}
