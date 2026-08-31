import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getOfflineStatus } from "@/lib/offline.functions";
import { readConnectivity, watchConnectivity } from "@/lib/core/connectivity";
import { getLanguage } from "@/lib/languages";

function fmtDate(iso: string | null) {
  if (!iso) return "enquanto seu plano estiver ativo";
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/**
 * 🛡️ Modo Emergência Offline — mostra ANTES da viagem se o aparelho está
 * preparado. Offline é benefício de pacote pago: sem pacote, o card explica
 * como liberar em vez de prometer algo que não existe.
 */
export function OfflineReadiness({ languages = [] }: { languages?: string[] }) {
  const { data, isLoading } = useQuery({
    queryKey: ["offline-status"],
    queryFn: () => getOfflineStatus(),
  });

  const [online, setOnline] = useState(true);
  useEffect(() => {
    setOnline(readConnectivity().online);
    return watchConnectivity((s) => setOnline(s.online));
  }, []);

  const eligible = data?.eligible === true;

  return (
    <div className="card-soft p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">🛡️ Modo Emergência Offline</h2>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${
            eligible ? "bg-success/15 text-foreground" : "bg-destructive/10 text-destructive"
          }`}
        >
          {isLoading ? "Verificando…" : eligible ? "🟢 Preparado" : "🔴 Não preparado"}
        </span>
      </div>

      {eligible ? (
        <div className="mt-3 grid gap-1 text-sm">
          <p className="text-muted-foreground">
            Idiomas:{" "}
            <strong className="text-foreground">
              {languages.length
                ? languages.map((l) => getLanguage(l).label).join(" + ")
                : "escolha ao preparar"}
            </strong>
          </p>
          <p className="text-muted-foreground">
            Licença válida até <strong className="text-foreground">{fmtDate(data.validUntil)}</strong>
          </p>
          <p className="mt-2 text-muted-foreground">
            Prepare o pacote enquanto estiver com Internet. Sem sinal, os dois aparelhos continuam
            conversando pelo modo de emergência.
          </p>
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          {isLoading
            ? "Consultando seu pacote…"
            : (data?.message ??
              "O modo offline de emergência faz parte dos pacotes pagos. Ative um pacote para preparar o offline.")}
        </p>
      )}

      {!online ? (
        <p className="mt-3 rounded-2xl bg-warning/10 p-3 text-sm font-semibold">
          Sem conexão com a Internet.{" "}
          {eligible
            ? "Seu modo de emergência offline está disponível."
            : "Conecte-se à Internet para usar a tradução."}
        </p>
      ) : null}

      <p className="mt-3 text-xs text-muted-foreground">
        Online é o produto principal (melhor qualidade). O offline é seguro de emergência para
        estradas, praias, trilhas, barcos, aeroportos e áreas sem sinal.
      </p>
    </div>
  );
}
