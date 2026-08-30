import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { acceptInvite } from "@/lib/team.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/convite/$token")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Aceitar convite de atendimento — TouristTalk" },
      {
        name: "description",
        content: "Entre para a equipe de atendimento multilíngue do estabelecimento que convidou você.",
      },
      { property: "og:title", content: "Aceitar convite de atendimento — TouristTalk" },
      { property: "og:description", content: "Ative seu perfil de atendente e comece a receber chamadas." },
    ],
  }),
  component: ConvitePage,
});

function ConvitePage() {
  const { token } = Route.useParams();
  const navigate = useNavigate();
  const join = useServerFn(acceptInvite);
  const [error, setError] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (!alive) return;
      if (!data.session) {
        setNeedsAuth(true);
        return;
      }
      try {
        await join({ data: { token } });
        if (!alive) return;
        setDone(true);
        void navigate({ to: "/atendimento", replace: true });
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : "Convite inválido.");
      }
    })();
    return () => {
      alive = false;
    };
  }, [token, join, navigate]);

  return (
    <main className="surface-gradient flex min-h-screen items-center justify-center px-5">
      <div className="card-soft max-w-sm p-6 text-center">
        <h1 className="text-2xl font-bold">Convite de atendimento</h1>
        {error ? (
          <>
            <p className="mt-2 text-destructive">{error}</p>
            <Link to="/" className="btn-base btn-secondary mt-5 w-full">
              Ir para o início
            </Link>
          </>
        ) : needsAuth ? (
          <>
            <p className="mt-2 text-muted-foreground">
              Crie sua conta ou entre para ativar seu perfil de atendente neste estabelecimento.
            </p>
            <Link
              to="/auth"
              search={{ next: `/convite/${token}` }}
              className="btn-base btn-primary mt-5 w-full"
            >
              ENTRAR E ACEITAR
            </Link>
          </>
        ) : (
          <p className="mt-2 text-muted-foreground">
            {done ? "Tudo certo! Abrindo sua central de atendimento…" : "Validando seu convite…"}
          </p>
        )}
      </div>
    </main>
  );
}
