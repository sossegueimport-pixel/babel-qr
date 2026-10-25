import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { LanguageSelector } from "@/components/LanguageSelector";
import { TranslationSession } from "@/components/TranslationSession";
import { getMerchantBySlug } from "@/lib/sessions.functions";
import { ENABLED_LANGUAGES } from "@/lib/languages";

export const Route = createFileRoute("/t/$slug")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Bem-vindo — escolha seu idioma | TouristTalk" },
      {
        name: "description",
        content: "Escolha o idioma que deseja ouvir e converse em tempo real com o estabelecimento.",
      },
      { property: "og:title", content: "Escolha seu idioma — TouristTalk" },
      {
        property: "og:description",
        content: "Tradução de voz em tempo real. Sem instalar aplicativo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TouristPage,
});

function TouristPage() {
  const { slug } = Route.useParams();
  const [target, setTarget] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const { data: merchant, isLoading } = useQuery({
    queryKey: ["merchant", slug],
    queryFn: () => getMerchantBySlug({ data: { slug } }),
  });

  if (isLoading) {
    return (
      <main className="surface-gradient flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Carregando…</p>
      </main>
    );
  }

  if (!merchant) {
    return (
      <main className="surface-gradient flex min-h-screen items-center justify-center px-5">
        <div className="card-soft max-w-sm p-6 text-center">
          <h1 className="text-2xl font-bold">Ponto não encontrado</h1>
          <p className="mt-2 text-muted-foreground">
            Este QR Code não está ativo. Peça ajuda ao estabelecimento.
          </p>
          <Link to="/" className="btn-base btn-secondary mt-5 w-full">
            Início
          </Link>
        </div>
      </main>
    );
  }

  const options = merchant.availableLanguages.filter((code: string) =>
    ENABLED_LANGUAGES.some((l) => l.code === code),
  );

  return (
    <main className="surface-gradient min-h-screen">
      <div className="mx-auto max-w-xl px-5 py-10">
        <h1 className="text-3xl font-extrabold">🌎 Bem-vindo</h1>
        <p className="mt-2 text-muted-foreground">Você está conectado a:</p>
        <p className="font-display text-2xl font-bold">{merchant.name}</p>

        {!confirmed ? (
          <div className="card-soft mt-6 p-5">
            <LanguageSelector
              label="Como você deseja ouvir?"
              value={target ?? ""}
              onChange={setTarget}
              options={options}
            />
            <button
              type="button"
              disabled={!target}
              onClick={() => setConfirmed(true)}
              className="btn-base btn-primary mt-5 w-full disabled:opacity-50"
            >
              CONTINUAR
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-4">
            <TranslationSession
              merchantSlug={merchant.slug}
              sourceLanguage={merchant.nativeLanguage}
              targetLanguage={target!}
              onEnded={() => setConfirmed(false)}
            />
            <button
              type="button"
              onClick={() => setConfirmed(false)}
              className="btn-base btn-secondary w-full"
            >
              Trocar idioma
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
