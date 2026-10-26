import { useState, useRef, useEffect, Fragment } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { MessageCircle, X, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { askSalesAssistant } from "@/lib/assistant.functions";
import { PUBLIC_LINKS } from "@/lib/core/assistant/sales";
import { useI18n } from "@/lib/i18n";

type Turn = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = ["Como funciona para hotéis?", "How can I try it now?", "¿Cuáles son los planes?"];
const ALLOWED = new Set<string>(PUBLIC_LINKS);
const FAIL = "Não consegui responder agora. Tente novamente ou escreva para contato@pagcar.com.br.";

function Rich({ text }: { text: string }) {
  const parts = String(text ?? "").split(/(\/[a-z0-9\-/]*[a-z0-9])/gi);
  return (
    <>
      {parts.map((p, i) =>
        ALLOWED.has(p) ? (
          <Link key={i} to={p as "/"} className="font-medium text-primary underline">{p}</Link>
        ) : (
          <Fragment key={i}>{p.replace(/\*\*/g, "")}</Fragment>
        ),
      )}
    </>
  );
}

export function SalesAssistant() {
  const ask = useServerFn(askSalesAssistant);
  const { locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [turns, busy]);

  async function send(text: string) {
    const msg = text.trim();
    if (!msg || busy) return;
    const history = turns;
    setTurns([...history, { role: "user", content: msg }]);
    setInput("");
    setBusy(true);
    let reply = FAIL;
    try {
      const r = await ask({ data: { message: msg, history } });
      if (r && typeof r.reply === "string" && r.reply) reply = r.reply;
      else if (r?.error === "rate_limited")
        reply = "Muitas mensagens agora. Tente em alguns minutos. / Too many messages, try again soon.";
    } catch (e) {
      console.warn("[assistant] send failed", e);
    } finally {
      setTurns((t) => [...t, { role: "assistant", content: reply }]);
      setBusy(false);
    }
  }

  if (!open)
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-lg"
        aria-label="Abrir assistente TouristTalk"
      >
        <MessageCircle className="h-5 w-5" /> {locale === "en" ? "Chat with me in your language" : "Fale comigo no seu idioma"}
      </button>
    );

  return (
    <div className="fixed bottom-5 right-5 z-50 flex h-[32rem] w-[22rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-2xl">
      <div className="flex items-center justify-between bg-primary px-4 py-3 text-primary-foreground">
        <div>
          <p className="text-sm font-semibold">Consultor TouristTalk</p>
          <p className="text-xs opacity-80">PT · EN · ES · 中文 · Français…</p>
        </div>
        <button onClick={() => setOpen(false)} aria-label="Fechar"><X className="h-5 w-5" /></button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
        {turns.length === 0 && (
          <>
            <p className="text-muted-foreground">Olá! Tire suas dúvidas sobre o TouristTalk no seu idioma. · Hi! Ask me anything in your language.</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => send(s)} className="rounded-full border border-border px-3 py-1 text-xs hover:bg-muted">{s}</button>
              ))}
            </div>
          </>
        )}
        {turns.map((t, i) =>
          t.role === "user" ? (
            <div key={i} className="ml-auto max-w-[85%] rounded-2xl bg-primary px-3 py-2 text-primary-foreground">{t.content}</div>
          ) : (
            <div key={i} className="max-w-[95%] whitespace-pre-wrap text-foreground"><Rich text={t.content} /></div>
          ),
        )}
        {busy && <p className="text-muted-foreground">…</p>}
        <div ref={endRef} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2 border-t border-border p-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={600}
          placeholder="Escreva sua pergunta…"
          className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
        />
        <Button type="submit" size="icon" disabled={busy || !input.trim()} aria-label="Enviar"><Send className="h-4 w-4" /></Button>
      </form>
    </div>
  );
}
