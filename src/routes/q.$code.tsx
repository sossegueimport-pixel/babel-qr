import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getPublicQrTarget } from "@/lib/qrcodes.functions";
import { TranslationSession } from "@/components/TranslationSession";
import { LANGUAGES, getLanguage } from "@/lib/languages";

export const Route = createFileRoute("/q/$code")({
  head: () => ({
    meta: [
      { title: "Atendimento em seu idioma — Talk Global" },
      {
        name: "description",
        content: "Escaneou o QR Code? Escolha seu idioma e converse em tempo real com o estabelecimento.",
      },
      { property: "og:title", content: "Atendimento em seu idioma — Talk Global" },
      { property: "og:description", content: "Tradução de voz em tempo real, sem cadastro e sem instalar aplicativo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: QrLandingPage,
});

/** Sugestão inicial a partir do idioma do dispositivo — o visitante confirma. */
function detectLanguage(available: string[]): string {
  if (typeof navigator === "undefined") return available[0] ?? "en-US";
  const prefs = [...(navigator.languages ?? []), navigator.language].filter(Boolean);
  for (const pref of prefs) {
    const exact = available.find((c) => c.toLowerCase() === pref.toLowerCase());
    if (exact) return exact;
    const partial = available.find((c) => c.slice(0, 2) === pref.slice(0, 2));
    if (partial) return partial;
  }
  return available[0] ?? "en-US";
}

function QrLandingPage() {
  const { code } = Route.useParams();
  const [confirmed, setConfirmed] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [language, setLanguage] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["qr", code],
    queryFn: () => getPublicQrTarget({ data: { code } }),
  });

  const available = useMemo(
    () =>
      (data?.merchant.availableLanguages ?? []).filter((c: string) =>
        LANGUAGES.some((l) => l.code === c && l.enabled),
      ),
    [data],
  );

  const suggested = language ?? (available.length ? detectLanguage(available) : null);

  if (isLoading) {
    return (
      <main className="surface-gradient flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Carregando…</p>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="surface-gradient flex min-h-screen items-center justify-center px-5">
        <div className="card-soft max-w-sm p-6 text-center">
          <h1 className="text-2xl font-bold">QR Code indisponível</h1>
          <p className="mt-2 text-muted-foreground">
            Este código foi desativado ou não existe mais. Peça um novo ao estabelecimento.
          </p>
          <Link to="/" className="btn-base btn-secondary mt-5 w-full">
            Ir para o início
          </Link>
        </div>
      </main>
    );
  }

  if (confirmed && suggested) {
    return (
      <TranslationSession
        merchantSlug={data.merchant.slug}
        sourceLanguage={data.merchant.nativeLanguage}
        targetLanguage={suggested}
      />
    );
  }

  return (
    <main className="surface-gradient min-h-screen">
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
        <div className="card-soft p-6 text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            {data.subline}
          </p>
          <h1 className="mt-2 text-3xl font-extrabold">{data.merchant.name}</h1>
          <p className="mt-2 text-muted-foreground">{data.headline}</p>

          {!data.online ? (
            <div className="mt-5 rounded-2xl bg-muted p-4 text-sm">
              O atendimento está temporariamente indisponível. Você ainda pode iniciar a tradução e
              conversar diretamente com o atendente presente.
            </div>
          ) : null}

          {suggested ? (
            <div className="mt-6 grid gap-3">
              {!choosing ? (
                <>
                  <p className="text-lg font-bold">
                    {getLanguage(suggested).flag} {getLanguage(suggested).label}
                  </p>
                  <button type="button" className="btn-base btn-primary w-full" onClick={() => setConfirmed(true)}>
                    CONTINUAR EM {getLanguage(suggested).label.toUpperCase()}
                  </button>
                  <button
                    type="button"
                    className="btn-base btn-secondary w-full"
                    onClick={() => setChoosing(true)}
                  >
                    ESCOLHER OUTRO IDIOMA
                  </button>
                </>
              ) : (
                <div className="grid gap-2">
                  {available.map((c: string) => (
                    <button
                      key={c}
                      type="button"
                      className="btn-base btn-secondary w-full"
                      onClick={() => {
                        setLanguage(c);
                        setChoosing(false);
                        setConfirmed(true);
                      }}
                    >
                      {getLanguage(c).flag} {getLanguage(c).label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="mt-6 text-muted-foreground">Nenhum idioma disponível neste ponto.</p>
          )}

          <p className="mt-6 text-xs text-muted-foreground">
            Sem cadastro, sem cartão e sem instalar aplicativo. Nada da conversa é gravado.
          </p>
        </div>
      </div>
    </main>
  );
}
