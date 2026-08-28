import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Falaí — Tradução de voz em tempo real por QR Code" },
      {
        name: "description",
        content:
          "Turistas escaneiam um QR Code, escolhem o idioma e conversam com o seu estabelecimento em tempo real. Sem app, sem cadastro.",
      },
      { property: "og:title", content: "Falaí — Tradução de voz em tempo real por QR Code" },
      {
        property: "og:description",
        content: "Escaneie, escolha seu idioma e converse. Tradução de voz em tempo real para turismo.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="surface-gradient min-h-screen">
      <div className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-8 px-5 py-14">
        <div>
          <p className="font-display text-sm font-bold uppercase tracking-widest text-primary">
            Falaí
          </p>
          <h1 className="mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">
            🌎 Fale com qualquer pessoa no seu idioma
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Tradução de voz em tempo real. Escaneie, escolha seu idioma e converse.
          </p>
        </div>

        <div className="grid gap-3">
          <Link to="/painel" className="btn-base btn-primary w-full">
            CRIAR PONTO DE TRADUÇÃO
          </Link>
          <Link to="/demo" className="btn-base btn-secondary w-full">
            TESTAR TRADUÇÃO
          </Link>
        </div>

        <ol className="card-soft grid gap-3 p-5 text-base">
          {[
            "O turista escaneia o QR Code do seu estabelecimento",
            "Escolhe o idioma que quer ouvir",
            "Vocês falam normalmente — a tradução sai em voz alta",
          ].map((step, i) => (
            <li key={step} className="flex gap-3">
              <span className="brand-gradient flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-primary-foreground">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <p className="text-sm text-muted-foreground">
          Sem instalar aplicativo, sem cadastro do turista. Nenhum áudio ou transcrição é armazenado.
        </p>
      </div>
    </main>
  );
}
