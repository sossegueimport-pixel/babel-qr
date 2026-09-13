import { useEffect, useState } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar no painel — Falaí" },
      {
        name: "description",
        content: "Acesse o painel do seu estabelecimento para gerar o QR Code e acompanhar o uso.",
      },
      { property: "og:title", content: "Entrar no painel — Falaí" },
      { property: "og:description", content: "Painel do estabelecimento Falaí." },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { next?: string } => {
    const next = typeof search['next'] === "string" ? (search['next'] as string) : "";
    return next.startsWith("/") && !next.startsWith("//") ? { next } : {};
  },
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const go = () => navigate({ to: (next || "/inicio") as "/inicio" });
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Já autenticado? Segue direto — a sessão permanece até o logout.
  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) go();
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/inicio` },
        });
        if (error) throw error;
        setMessage("Conta criada. Se pedirmos confirmação, verifique seu e-mail.");
        const { data } = await supabase.auth.getSession();
        if (data.session) void go();
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        void go();
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Não foi possível entrar.");
    } finally {
      setLoading(false);
    }
  }

  async function google() {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setMessage("Não foi possível entrar com o Google.");
      return;
    }
    if (result.redirected) return;
    void go();
  }

  return (
    <main className="surface-gradient flex min-h-screen items-center justify-center px-5 py-10">
      <div className="card-soft w-full max-w-sm p-6">
        <Link to="/" className="text-sm font-semibold text-primary">
          ← Início
        </Link>
        <h1 className="mt-3 text-2xl font-extrabold">
          Bem-vindo ao TouristTalk
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Welcome to TouristTalk · Bienvenido a TouristTalk
        </p>
        <h2 className="mt-4 text-lg font-bold">
          {mode === "signin" ? "Entrar" : "Criar conta"}
        </h2>

        <form onSubmit={submit} className="mt-5 grid gap-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seu@email.com"
            className="min-h-14 rounded-2xl border border-input bg-background px-4 text-base"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Senha"
            className="min-h-14 rounded-2xl border border-input bg-background px-4 text-base"
          />
          <button type="submit" disabled={loading} className="btn-base btn-primary w-full">
            {mode === "signin" ? "ENTRAR" : "CRIAR CONTA"}
          </button>
        </form>

        <button type="button" onClick={google} className="btn-base btn-secondary mt-3 w-full">
          Continuar com Google
        </button>

        {message ? <p className="mt-4 text-sm text-muted-foreground">{message}</p> : null}

        <button
          type="button"
          onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
          className="mt-4 w-full text-sm font-semibold text-primary"
        >
          {mode === "signin" ? "Não tem conta? Criar agora" : "Já tenho conta"}
        </button>
      </div>
    </main>
  );
}
