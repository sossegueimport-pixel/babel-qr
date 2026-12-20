import { useEffect, useRef, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { getPocketBalance, pocketTurn } from "@/lib/pocket.functions";
import { LANGUAGES, getLanguage } from "@/lib/languages";
import { pcmToBase64Wav, playWavBase64, startListening, type Listener, type Segment } from "@/lib/pocket-capture";

export const Route = createFileRoute("/_authenticated/app/interprete")({
  head: () => ({
    meta: [
      { title: "Intérprete de bolso — TouristTalk" },
      { name: "description", content: "Converse com qualquer pessoa usando um só celular: fale e ouça a tradução." },
      { property: "og:title", content: "Intérprete de bolso — TouristTalk" },
      { property: "og:description", content: "Tradução de voz presencial em um único aparelho." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PocketPage,
});

interface Line {
  id: string;
  speaker: "a" | "b";
  original: string;
  translated: string;
}


function PocketPage() {
  const turn = useServerFn(pocketTurn);
  const fetchBalance = useServerFn(getPocketBalance);
  const [langA, setLangA] = useState("pt-BR");
  const [langB, setLangB] = useState("en-US");
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<"idle" | "listening" | "speaking" | "thinking" | "playing">("idle");
  const [lines, setLines] = useState<Line[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);

  const listener = useRef<Listener | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const langs = useRef({ a: langA, b: langB });
  langs.current = { a: langA, b: langB };

  useEffect(() => {
    let alive = true;
    fetchBalance()
      .then((res) => {
        if (alive) setRemaining(res.remainingSeconds);
      })
      .catch(() => {});
    return () => {
      alive = false;
      stop();
    };
  }, [fetchBalance]);

  function stop() {
    listener.current?.stop();
    listener.current = null;
    setRunning(false);
    setStatus("idle");
  }

  async function send(pcm: Int16Array, force: boolean) {
    setStatus("thinking");
    try {
      const res = await turn({
        data: {
          utteranceId: crypto.randomUUID(),
          wavBase64: await pcmToBase64Wav(pcm),
          durationMs: Math.round((pcm.length / 16000) * 1000),
          langA: langs.current.a,
          langB: langs.current.b,
          force,
        },
      });
      setRemaining(res.remainingSeconds);
      if (res.status === "ok") {
        setLines((l) => [{ id: crypto.randomUUID(), speaker: res.speaker, original: res.original, translated: res.translated }, ...l].slice(0, 30));
        if (res.audioWavBase64) {
          setStatus("playing");
          await playWavBase64(res.audioWavBase64);
        }
      }
      listener.current?.setPaused(false);
      setStatus(listener.current ? "listening" : "idle");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      setError(msg && msg.length < 140 ? msg : "Não foi possível traduzir agora. Tente de novo.");
      listener.current?.setPaused(false);
      if (/minutos acabaram|limite/i.test(msg)) stop();
      else setStatus(listener.current ? "listening" : "idle");
    }
  }

  function onSegment(s: Segment) {
    // Microfone mutado enquanto traduz/fala: nada de fila acumulada.
    listener.current?.setPaused(true);
    queue.current = queue.current.then(() => send(s.pcm, true));
  }

  async function start() {
    setError(null);
    if (remaining !== null && remaining <= 0) {
      setError("Sem minutos disponíveis na sua conta. Recarregue antes de usar o intérprete.");
      return;
    }
    try {
      listener.current = await startListening(onSegment, (speaking) =>
        setStatus((cur) => (cur === "listening" || cur === "speaking" ? (speaking ? "speaking" : "listening") : cur)),
      );
      setRunning(true);
      setStatus("listening");
    } catch {
      setError("Permita o uso do microfone para usar o intérprete.");
    }
  }

  const a = getLanguage(langA);
  const b = getLanguage(langB);
  const enabled = LANGUAGES.filter((l) => l.enabled);
  const statusText = {
    idle: "Toque em Começar",
    listening: "Ouvindo… pode falar",
    speaking: "Ouvindo você…",
    thinking: "Traduzindo…",
    playing: "Falando a tradução…",
  }[status];

  return (
    <main className="mx-auto max-w-3xl px-5 py-8">
      <p className="text-sm font-semibold uppercase tracking-[0.12em] text-primary">Um celular · duas pessoas</p>
      <h1 className="mt-2 text-3xl font-black text-foreground sm:text-4xl">Intérprete de bolso</h1>
      <p className="mt-2 text-muted-foreground">
        Escolha os dois idiomas, toque em Começar e deixe o celular entre vocês. Cada um fala no seu idioma; o
        intérprete espera a frase terminar e fala a tradução. Usa os mesmos minutos da sua conta.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {([["Pessoa 1", langA, setLangA], ["Pessoa 2", langB, setLangB]] as const).map(([label, val, set]) => (
          <label key={label} className="block text-sm font-semibold text-foreground">
            {label}
            <select
              disabled={running}
              value={val}
              onChange={(e) => set(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2"
            >
              {enabled.map((l) => (
                <option key={l.code} value={l.code}>{l.flag} {l.nativeLabel}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {langA === langB ? <p className="mt-2 text-sm text-destructive">Escolha dois idiomas diferentes.</p> : null}

      <div className="mt-6 rounded-2xl border border-border bg-card p-6 text-center">
        <p aria-live="polite" className="text-xl font-bold text-foreground">
          {status === "speaking" ? "🎙️ " : status === "playing" ? "🔊 " : ""}{statusText}
        </p>
        {running ? (
          <button type="button" onClick={stop} className="mt-4 rounded-xl border border-border px-6 py-3 font-bold">
            Encerrar
          </button>
        ) : remaining !== null && remaining <= 0 ? (
          <div className="mt-4 space-y-2">
            <p className="text-sm font-semibold text-destructive">
              Sem minutos disponíveis — recarregue antes de ativar o microfone.
            </p>
            <Link
              to="/pricing"
              className="inline-flex rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground"
            >
              Ver pacotes de minutos
            </Link>
          </div>
        ) : (
          <button
            type="button"
            disabled={langA === langB}
            onClick={start}
            className="mt-4 rounded-xl bg-primary px-8 py-4 text-lg font-black text-primary-foreground disabled:opacity-50"
          >
            Começar
          </button>
        )}
        {remaining !== null ? (
          <p className="mt-3 text-sm text-muted-foreground">{Math.floor(remaining / 60)} min disponíveis</p>
        ) : null}
        {error ? (
          <p role="alert" className="mt-3 text-sm font-semibold text-destructive">
            {error}{" "}
            {/minutos/i.test(error) ? <Link to="/pricing" className="underline">Recarregar</Link> : null}
          </p>
        ) : null}
      </div>

      <ul className="mt-6 space-y-3">
        {lines.map((l) => {
          const from = l.speaker === "a" ? a : b;
          const to = l.speaker === "a" ? b : a;
          return (
            <li key={l.id} className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs text-muted-foreground">{from.flag} {l.original}</p>
              <p className="mt-1 text-lg font-bold text-foreground">{to.flag} {l.translated}</p>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 text-xs text-muted-foreground">
        Dica: em lugar barulhento, aproxime o celular de quem fala. O áudio é usado só para traduzir e não fica salvo.
      </p>
    </main>
  );
}
