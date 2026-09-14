import { useState } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Definir nova senha — TouristTalk" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content: "Escolha uma nova senha para a sua conta TouristTalk.",
      },
      { property: "og:title", content: "Definir nova senha — TouristTalk" },
      { property: "og:description", content: "Recuperação de acesso à conta TouristTalk." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setMessage("Senha atualizada. Levando você ao seu painel…");
      setTimeout(() => void navigate({ to: "/app", replace: true }), 800);
    } catch {
      setMessage("Não foi possível atualizar a senha. Abra novamente o link do e-mail.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="surface-gradient flex min-h-screen items-center justify-center px-5 py-10">
      <div className="card-soft w-full max-w-sm p-6">
        <h1 className="font-display text-2xl font-extrabold tracking-tight">
          Tourist<span className="text-primary">Talk</span>
        </h1>
        <h2 className="mt-4 text-lg font-bold">Definir nova senha</h2>
        <form onSubmit={submit} className="mt-5 grid gap-3">
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Nova senha"
            className="min-h-14 rounded-2xl border border-input bg-background px-4 text-base"
          />
          <button type="submit" disabled={loading} className="btn-base btn-primary w-full">
            SALVAR NOVA SENHA
          </button>
        </form>
        {message ? <p className="mt-4 text-sm text-muted-foreground">{message}</p> : null}
        <Link to="/auth" className="mt-4 block text-sm font-semibold text-primary">
          Voltar para o login
        </Link>
      </div>
    </main>
  );
}
