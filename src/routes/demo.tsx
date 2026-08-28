import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LanguageSelector } from "@/components/LanguageSelector";
import { TranslationSession } from "@/components/TranslationSession";
import { NATIVE_LANGUAGE } from "@/lib/languages";

export const Route = createFileRoute("/demo")({
  head: () => ({
    meta: [
      { title: "Testar tradução em tempo real — Falaí" },
      {
        name: "description",
        content:
          "Teste gratuitamente a tradução de voz em tempo real entre português, inglês e espanhol. Sem cadastro.",
      },
      { property: "og:title", content: "Testar tradução em tempo real — Falaí" },
      {
        property: "og:description",
        content: "Escolha os idiomas, permita o microfone e fale. A tradução sai em voz alta.",
      },
    ],
  }),
  component: DemoPage,
});

function DemoPage() {
  const [target, setTarget] = useState("en-US");

  return (
    <main className="surface-gradient min-h-screen">
      <div className="mx-auto max-w-xl px-5 py-10">
        <Link to="/" className="text-sm font-semibold text-primary">
          ← Voltar
        </Link>
        <h1 className="mt-4 text-3xl font-extrabold">Tradução em tempo real</h1>
        <p className="mt-2 text-muted-foreground">
          Idioma que estou falando: <strong className="text-foreground">Português</strong>. O sistema
          identifica automaticamente quando alguém responde no outro idioma.
        </p>

        <div className="mt-6 grid gap-6">
          <div className="card-soft p-5">
            <LanguageSelector
              label="Idioma que quero ouvir"
              value={target}
              onChange={setTarget}
              options={["en-US", "es-ES"]}
            />
          </div>

          <TranslationSession
            key={target}
            merchantSlug={null}
            sourceLanguage={NATIVE_LANGUAGE}
            targetLanguage={target}
          />
        </div>
      </div>
    </main>
  );
}
