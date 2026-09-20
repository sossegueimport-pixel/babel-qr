import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { TranslationSession } from "@/components/TranslationSession";
import { getLanguage } from "@/lib/languages";
import { joinDemoRoom } from "@/lib/demo.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/demo/$code")({
  validateSearch: (search: Record<string, unknown>) => ({
    t: typeof search["t"] === "string" ? search["t"] : "",
  }),
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Sala de demonstração — TouristTalk" },
      {
        name: "description",
        content: "Entre na sala de demonstração como comerciante ou turista e converse com tradução em tempo real.",
      },
      { property: "og:title", content: "Sala de demonstração — TouristTalk" },
      { property: "og:description", content: "Conversa demonstrativa com tradução de voz em tempo real." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DemoRoomPage,
});

type Joined = Awaited<ReturnType<typeof joinDemoRoom>>;

function DemoRoomPage() {
  const { code } = useParams({ from: "/demo/$code" });
  const { t } = useSearch({ from: "/demo/$code" });
  const join = useServerFn(joinDemoRoom);
  const navigate = useNavigate();
  const [room, setRoom] = useState<Joined>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    join({ data: { code, token: t } })
      .then((r) => {
        if (!alive) return;
        if (!r) setError("Esta demonstração expirou ou o link é inválido.");
        else setRoom(r);
      })
      .catch(() => alive && setError("Não foi possível entrar na demonstração."));
    return () => {
      alive = false;
    };
  }, [code, t, join]);

  return (
    <main className="surface-gradient min-h-screen">
      <div className="mx-auto max-w-xl px-5 py-10">
        <Link to="/demo" className="text-sm font-semibold text-primary">
          ← Demonstração
        </Link>

        {error && (
          <div className="card-soft mt-6 grid gap-3 p-5">
            <p className="font-semibold text-destructive">{error}</p>
            <Link to="/demo" className="btn-base btn-primary">
              GERAR NOVA DEMONSTRAÇÃO
            </Link>
          </div>
        )}

        {!error && !room && <p className="mt-6 text-muted-foreground">Entrando na sala...</p>}

        {room && (
          <>
            <p className="mt-4 inline-flex rounded-full bg-secondary px-3 py-1 text-xs font-bold uppercase">
              {room.role === "host" ? "💻 Comerciante" : "📱 Turista"}
            </p>
            <h1 className="mt-3 font-display text-3xl font-extrabold">
              {room.role === "host" ? "Atendimento (demonstração)" : "Fale no seu idioma"}
            </h1>
            <p className="mt-2 text-muted-foreground">
              Você fala <strong>{getLanguage(room.sourceLanguage).label}</strong> e ouve{" "}
              <strong>{getLanguage(room.targetLanguage).label}</strong>. Sessão de demonstração de até{" "}
              {room.maxSessionMinutes} minutos.
            </p>

            <div className="mt-6">
              <TranslationSession
                merchantSlug={null}
                sourceLanguage={room.sourceLanguage}
                targetLanguage={room.targetLanguage}
                demoCode={room.code}
                demoToken={t}
                roomKey={`demo:${room.code}`}
                role={room.role === "host" ? "host" : "guest"}
                onEnded={() => {
                  void supabase.auth.getUser().then(({ data }) =>
                    navigate({ to: data.user ? "/inicio" : "/demo", replace: true }),
                  );
                }}
              />
            </div>
          </>
        )}
      </div>
    </main>
  );
}
