import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { acceptInvite, getInvitePreview } from "@/lib/team.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/convite/$token")({
  ssr: false,
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Aceitar convite de atendimento — TouristTalk" },
      {
        name: "description",
        content: "Entre para a equipe de atendimento multilíngue do estabelecimento que convidou você.",
      },
      { property: "og:title", content: "Aceitar convite de atendimento — TouristTalk" },
      { property: "og:description", content: "Ative seu perfil de atendente e comece a receber chamadas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ConvitePage,
});

const ROLE_LABEL: Record<string, string> = {
  attendant: "Atendente",
  manager: "Gerente",
  admin: "Administrador",
  owner: "Proprietário",
};

function ConvitePage() {
  const { token } = Route.useParams();
  const navigate = useNavigate();
  const join = useServerFn(acceptInvite);
  const [error, setError] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [joining, setJoining] = useState(false);

  const { data: preview, isLoading } = useQuery({
    queryKey: ["invite-preview", token],
    queryFn: () => getInvitePreview({ data: { key: token } }),
  });

  useEffect(() => {
    let alive = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (alive) setSignedIn(Boolean(data.session));
    });
    return () => {
      alive = false;
    };
  }, []);

  async function confirm() {
    setJoining(true);
    setError(null);
    try {
      await join({ data: { token } });
      void navigate({ to: "/atendimento", replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Convite inválido.");
      setJoining(false);
    }
  }

  return (
    <main className="surface-gradient flex min-h-screen items-center justify-center px-5">
      <div className="card-soft w-full max-w-sm p-6 text-center">
        <h1 className="text-2xl font-bold">Convite de atendimento</h1>

        {isLoading ? (
          <p className="mt-3 text-muted-foreground">Validando seu convite…</p>
        ) : !preview || !preview.valid ? (
          <>
            <p className="mt-3 text-destructive">Convite inválido, cancelado ou expirado.</p>
            <Link to="/" className="btn-base btn-secondary mt-5 w-full">
              Ir para o início
            </Link>
          </>
        ) : (
          <>
            <p className="mt-3 text-muted-foreground">Você foi convidado para atender pelo TouristTalk.</p>
            <dl className="mt-4 grid gap-2 rounded-2xl bg-secondary p-4 text-left text-sm">
              <div>
                <dt className="text-muted-foreground">Estabelecimento</dt>
                <dd className="font-semibold">{preview.merchantName}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Convidado</dt>
                <dd className="font-semibold">{preview.displayName}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Função</dt>
                <dd className="font-semibold">
                  {ROLE_LABEL[preview.role] ?? preview.role}
                  {preview.department ? ` · ${preview.department}` : ""}
                </dd>
              </div>
              {preview.locationName ? (
                <div>
                  <dt className="text-muted-foreground">Ponto de atendimento</dt>
                  <dd className="font-semibold">{preview.locationName}</dd>
                </div>
              ) : null}
            </dl>

            {signedIn === false ? (
              <Link
                to="/auth"
                search={{ next: `/convite/${token}` }}
                className="btn-base btn-primary mt-5 w-full"
              >
                ENTRAR E ACEITAR
              </Link>
            ) : (
              <button
                type="button"
                className="btn-base btn-primary mt-5 w-full"
                disabled={joining || signedIn === null}
                onClick={() => void confirm()}
              >
                {joining ? "ATIVANDO…" : "CONFIRMAR CONVITE"}
              </button>
            )}

            {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
            {preview.requiresEmail ? (
              <p className="mt-3 text-xs text-muted-foreground">
                Este convite foi vinculado a um e-mail: entre com o mesmo e-mail informado pelo estabelecimento.
              </p>
            ) : null}
          </>
        )}
      </div>
    </main>
  );
}
