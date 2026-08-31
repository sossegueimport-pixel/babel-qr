/**
 * CORE / Connectivity — decide o MODO de operação (online first, offline como
 * contingência). Nenhuma tela decide isso sozinha: elas perguntam aqui.
 *
 * Regra: ONLINE FIRST + OFFLINE CAPABLE. O offline nunca é o caminho padrão.
 */

export type ConnectivityMode = "online" | "local";

export type TransportId = "internet" | "wifi_local" | "wifi_direct" | "bluetooth";

/** Ordem de preferência quando não há Internet. */
export const LOCAL_TRANSPORT_PREFERENCE: readonly TransportId[] = [
  "wifi_local",
  "wifi_direct",
  "bluetooth",
];

export interface ConnectivitySnapshot {
  online: boolean;
  /** Qualidade percebida do link (quando o ambiente informa). */
  effectiveType?: string | null;
}

export interface ModeDecision {
  mode: ConnectivityMode;
  reason: "internet_available" | "no_internet";
}

/** Decisão pura e testável: Internet? → online. Senão → local. */
export function decideMode(snapshot: ConnectivitySnapshot): ModeDecision {
  return snapshot.online
    ? { mode: "online", reason: "internet_available" }
    : { mode: "local", reason: "no_internet" };
}

/** Leitura do ambiente do navegador (segura em SSR). */
export function readConnectivity(): ConnectivitySnapshot {
  if (typeof navigator === "undefined") return { online: true, effectiveType: null };
  const conn = (navigator as unknown as { connection?: { effectiveType?: string } }).connection;
  return { online: navigator.onLine !== false, effectiveType: conn?.effectiveType ?? null };
}

/** Assina mudanças de conectividade. Só use dentro de useEffect. */
export function watchConnectivity(onChange: (snapshot: ConnectivitySnapshot) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const emit = () => onChange(readConnectivity());
  window.addEventListener("online", emit);
  window.addEventListener("offline", emit);
  return () => {
    window.removeEventListener("online", emit);
    window.removeEventListener("offline", emit);
  };
}
