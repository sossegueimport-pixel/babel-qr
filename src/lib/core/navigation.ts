import { useEffect, useState } from "react";

/**
 * CORE / Navigation — resolução única do destino "início".
 * Autenticado → dashboard (/app). Anônimo → início público (/).
 * Nunca toca na sessão: apenas lê o estado atual e observa mudanças.
 */
export type HomeDestination = "/" | "/app";

export function useSessionHome(): { authenticated: boolean; homeTo: HomeDestination } {
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    void import("@/integrations/supabase/client")
      .then(({ supabase }) => {
        if (cancelled) return;
        void supabase.auth.getSession().then(({ data }) => {
          if (!cancelled) setAuthenticated(Boolean(data.session));
        });
        const { data } = supabase.auth.onAuthStateChange((_event, session) => {
          if (!cancelled) setAuthenticated(Boolean(session));
        });
        unsubscribe = () => data.subscription.unsubscribe();
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  return { authenticated, homeTo: authenticated ? "/app" : "/" };
}
