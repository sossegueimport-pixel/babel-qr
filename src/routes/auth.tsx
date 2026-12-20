import { useI18n } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — TouristTalk" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content: "Acesse sua conta TouristTalk para conversar, acompanhar minutos e administrar seus pontos.",
      },
      { property: "og:title", content: "Entrar — TouristTalk" },
      { property: "og:description", content: "Converse. Entenda. Seja entendido." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { next?: string } => {
    const next = typeof search['next'] === "string" ? (search['next'] as string) : "";
    return next.startsWith("/") && !next.startsWith("//") ? { next } : {};
  },
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

function AuthPage() {
  const { tx } = useI18n();
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const go = () => navigate({ to: (next || "/app") as "/app" });
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [idgSsoEnabled, setIdgSsoEnabled] = useState(false);

  // Já autenticado ou retorno de SSO ID Guardian? Resolve sessão automaticamente.
  useEffect(() => {
    let active = true;
    const sp = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const idgTokenHash = sp?.get("idg_token_hash") || "";
    const idgError = sp?.get("idg_error") || "";

    if (idgError) {
      setMessage(
        idgError === "email_not_verified"
          ? "Seu e-mail no ID Guardian precisa estar verificado para entrar."
          : "Não foi possível concluir o login com ID Guardian. Tente novamente.",
      );
    }

    if (idgTokenHash) {
      setLoading(true);
      void supabase.auth
        .verifyOtp({ token_hash: idgTokenHash, type: "magiclink" })
        .then(({ error }) => {
          if (!active) return;
          if (error) {
            setMessage("Link de sessão ID Guardian expirado. Tente entrar novamente.");
            setLoading(false);
          } else {
            void go();
          }
        });
    } else {
      void supabase.auth.getSession().then(({ data }) => {
        if (active && data.session) go();
      });
    }

    void fetch("/api/auth/id-guardian/status")
      .then((r) => r.json())
      .then((d: { enabled?: boolean }) => {
        if (active && d?.enabled) setIdgSsoEnabled(true);
      })
      .catch(() => {});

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
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setMessage("Se existir uma conta com esse e-mail, enviamos um link para criar uma nova senha.");
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/app` },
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
      const raw = err instanceof Error ? err.message : "";
      setMessage(
        /invalid login/i.test(raw)
          ? "E-mail ou senha incorretos."
          : /already registered/i.test(raw)
            ? "Já existe uma conta com esse e-mail. Faça login."
            : "Não foi possível concluir. Tente novamente em instantes.",
      );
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
        <Link to="/" className="font-display text-2xl font-extrabold tracking-tight">
          Tourist<span className="text-primary">Talk</span>
        </Link>
        <p className="mt-1 text-sm text-muted-foreground">{tx("Converse. Entenda. Seja entendido.", "Talk. Understand. Be understood.")}</p>

        <h1 className="mt-5 text-lg font-bold">{tx("Bem-vindo ao TouristTalk", "Welcome to TouristTalk")}</h1>
        <p className="text-sm text-muted-foreground">Welcome to TouristTalk · Bienvenido a TouristTalk</p>
        <p className="mt-3 text-sm font-semibold text-foreground">
          {mode === "signin" ? tx("Entrar", "Sign in") : mode === "signup" ? tx("Criar minha conta", "Create my account") : tx("Recuperar acesso", "Recover access")}
        </p>
        {mode !== "forgot" ? (
          <div className="mt-3 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm">
            <p className="font-semibold text-primary">{tx("🛡️ Cadastro grátis, sem cartão", "🛡️ Free sign-up, no card required")}</p>
            <p className="mt-1 text-muted-foreground">
              {tx("Cadastro grátis, sem cartão. O QR Code do seu comércio é liberado ao ativar um pacote de minutos (consulte a tabela oficial em Planos).", "Free sign-up, no card required. Your business QR Code is unlocked upon activating a minute pack (see official pricing in Plans).")}
            </p>
          </div>
        ) : null}


        {mode !== "forgot" ? (
          <>
            {idgSsoEnabled ? (
              <a
                href={`/api/auth/id-guardian/login?next=${encodeURIComponent(next || "/app")}`}
                className="btn-base btn-primary mt-4 flex w-full items-center justify-center gap-2 text-center"
              >
                {tx("🛡️ Continuar com ID Guardian", "🛡️ Continue with ID Guardian")}
              </a>
            ) : null}
            <button type="button" onClick={google} className={`btn-base btn-secondary w-full ${idgSsoEnabled ? "mt-2.5" : "mt-4"}`}>
              {tx("Continuar com Google", "Continue with Google")}
            </button>
            <p className="my-3 text-center text-sm text-muted-foreground">{tx("ou", "or")}</p>
          </>
        ) : null}

        <form onSubmit={submit} className="grid gap-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seu@email.com"
            className="min-h-14 rounded-2xl border border-input bg-background px-4 text-base"
          />
          {mode !== "forgot" ? (
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={tx("Senha", "Password")}
              className="min-h-14 rounded-2xl border border-input bg-background px-4 text-base"
            />
          ) : null}
          <button type="submit" disabled={loading} className="btn-base btn-primary w-full">
            {mode === "signin" ? tx("ENTRAR", "SIGN IN") : mode === "signup" ? tx("CRIAR CONTA", "CREATE ACCOUNT") : tx("ENVIAR LINK", "SEND LINK")}
          </button>
        </form>

        {message ? <p className="mt-4 text-sm text-muted-foreground">{message}</p> : null}

        <div className="mt-4 grid gap-2">
          {mode !== "forgot" ? (
            <button
              type="button"
              onClick={() => {
                setMessage(null);
                setMode("forgot");
              }}
              className="text-sm font-semibold text-primary"
            >
              {tx("Esqueci minha senha", "Forgot my password")}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setMessage(null);
              setMode(mode === "signin" ? "signup" : "signin");
            }}
            className="text-sm font-semibold text-primary"
          >
            {mode === "signin" ? tx("Criar minha conta", "Create my account") : tx("Já tenho conta", "I already have an account")}
          </button>
        </div>
      </div>
    </main>
  );
}
