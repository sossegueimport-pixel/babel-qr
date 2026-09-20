import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/convite/")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Entrar com código de convite — TouristTalk" },
      {
        name: "description",
        content: "Recebeu um código TT do estabelecimento? Informe aqui e ative seu perfil de atendente.",
      },
      { property: "og:title", content: "Entrar com código de convite — TouristTalk" },
      { property: "og:description", content: "Ative seu perfil de atendente com o código do estabelecimento." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CodigoPage,
});

function CodigoPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");

  return (
    <main className="surface-gradient flex min-h-screen items-center justify-center px-5">
      <div className="card-soft w-full max-w-sm p-6 text-center">
        <h1 className="text-2xl font-bold">Código de convite</h1>
        <p className="mt-2 text-muted-foreground">
          Informe o código que o estabelecimento passou para você (ex.: TT-7K2F9A).
        </p>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="TT-XXXXXX"
          className="mt-4 min-h-12 w-full rounded-2xl border border-input bg-background px-4 text-center tracking-widest"
        />
        <button
          type="button"
          className="btn-base btn-primary mt-4 w-full"
          disabled={code.trim().length < 4}
          onClick={() => void navigate({ to: "/convite/$token", params: { token: code.trim() } })}
        >
          CONTINUAR
        </button>
      </div>
    </main>
  );
}
