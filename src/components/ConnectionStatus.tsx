import type { ConnectionState } from "@/types/translation";

const MAP: Record<ConnectionState, { label: string; dot: string; tone: string }> = {
  idle: { label: "Aguardando microfone", dot: "bg-muted-foreground", tone: "text-muted-foreground" },
  "requesting-mic": { label: "Solicitando microfone…", dot: "bg-warning animate-pulse", tone: "text-warning" },
  connecting: { label: "Conectando…", dot: "bg-warning animate-pulse", tone: "text-warning" },
  connected: { label: "Conectado", dot: "bg-success", tone: "text-success" },
  reconnecting: { label: "Reconectando…", dot: "bg-warning animate-pulse", tone: "text-warning" },
  ended: { label: "Encerrado", dot: "bg-muted-foreground", tone: "text-muted-foreground" },
  error: { label: "Falha na conexão", dot: "bg-destructive", tone: "text-destructive" },
};

export function ConnectionStatus({
  state,
  micActive,
  audioActive,
}: {
  state: ConnectionState;
  micActive?: boolean;
  audioActive?: boolean;
}) {
  const s = MAP[state];
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm font-medium">
      <span className={`inline-flex items-center gap-2 ${s.tone}`}>
        <span className={`h-2.5 w-2.5 rounded-full ${s.dot}`} aria-hidden />
        {s.label}
      </span>
      {micActive ? <span className="text-muted-foreground">🎤 Microfone ativo</span> : null}
      {audioActive ? <span className="text-muted-foreground">🔊 Áudio ativo</span> : null}
    </div>
  );
}
