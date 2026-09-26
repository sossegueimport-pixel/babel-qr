import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getMyWorkspace, switchAccountMode } from "@/lib/account.functions";
import { modeLabel } from "@/lib/core/account/mode";

/** Chrome comum da área autenticada: identidade, modo e saldo em um lugar só. */
type AppDestination = "/admin" | "/app" | "/atendimento";

export function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  /** Sair de verdade: encerra a sessão antes de sair da área privada. */
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    const { supabase } = await import("@/integrations/supabase/client");
    // Sai da área privada antes de encerrar: assim o retorno é a Home pública,
    // e não a tela de entrada disparada pela proteção da rota.
    await navigate({ to: "/", replace: true });
    await supabase.auth.signOut();
  }
  const workspace = useQuery({
    queryKey: ["my-workspace"],
    queryFn: () => getMyWorkspace(),
  });
  const switchMode = useMutation({
    mutationFn: (mode: "tourist" | "merchant") => switchAccountMode({ data: { mode } }),
    onSuccess: () => {
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["my-workspace"] });
    },
  });

  const data = workspace.data;
  const isMerchant = data?.mode.current === "merchant";
    // Uma conta, uma sessão, múltiplos modos: o destino segue o modo atual,
  // nunca força o painel de administrador.
  const dashboardPath: AppDestination = data?.attendant && !data.merchant && !isMerchant ? "/atendimento" : "/app";

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-background/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3">
          <Link to={dashboardPath} className="text-lg font-black tracking-tight text-foreground">
            TOURISTTALK
          </Link>
          <div className="flex items-center gap-2">
            {data ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpen((value) => !value)}
                  aria-expanded={open}
                  className="rounded-lg border border-border px-3 py-2 text-left text-sm"
                >
                  <span className="block text-xs text-muted-foreground">Modo atual</span>
                  <span className="font-semibold">{isMerchant ? "🏪" : "🧳"} {modeLabel(data.mode.current)}</span>
                </button>
                {open ? (
                  <div className="absolute right-0 z-20 mt-2 w-56 rounded-lg border border-border bg-background p-2 shadow-lg">
                    {data.mode.available.map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => switchMode.mutate(mode)}
                        disabled={switchMode.isPending || mode === data.mode.current}
                        className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-muted disabled:opacity-50"
                      >
                        Trocar para {modeLabel(mode)}
                      </button>
                    ))}
                    {data.mode.needsMerchantSetup ? (
                      <Link to="/painel" onClick={() => setOpen(false)} className="block px-3 py-2 text-sm text-primary">
                        Criar estabelecimento
                      </Link>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
            <Link to="/" className="hidden text-sm font-semibold text-muted-foreground sm:block">
              Início
            </Link>
            <Link to={dashboardPath} className="hidden text-sm font-semibold text-primary sm:block">
              Meu painel
            </Link>
            {data?.admin ? (
              <Link to="/admin" className="hidden text-sm font-semibold text-foreground sm:block">
                Administração
              </Link>
            ) : null}

            <button
              type="button"
              onClick={() => void signOut()}
              className="rounded-lg border border-border px-3 py-2 text-sm font-semibold text-foreground"
            >
              Sair
            </button>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
