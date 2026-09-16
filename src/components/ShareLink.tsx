import { useState } from "react";

/**
 * Compartilhamento de um link já existente (QR/sessão). Não gera token,
 * sala nem sessão: apenas distribui a URL recebida por props.
 */
export function maskBrPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : "";
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

/** Formato aceito pelo WhatsApp: 55 + DDD + número, somente dígitos. */
export function whatsappNumber(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length !== 10 && digits.length !== 11) return null;
  return `55${digits}`;
}

export function ShareLink({
  url,
  message,
  label = "COMPARTILHAR LINK",
}: {
  url: string;
  message?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  if (!url) return null;
  const text = message ?? `Vamos conversar com tradução em tempo real no TouristTalk: ${url}`;
  const number = whatsappNumber(phone);
  const waHref = number
    ? `https://wa.me/${number}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copiado.");
    } catch {
      setStatus("Não foi possível copiar. Selecione o link abaixo.");
    }
    setTimeout(() => setStatus(null), 2500);
  }

  async function nativeShare() {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "TouristTalk", text, url });
        return;
      } catch {
        /* cancelado pelo usuário */
      }
      return;
    }
    void copy();
  }

  return (
    <div className="w-full">
      <button type="button" className="btn-base btn-secondary w-full" onClick={() => setOpen((v) => !v)}>
        {label}
      </button>

      {open ? (
        <div className="mt-3 grid gap-2 rounded-2xl border border-border p-3 text-left">
          <button type="button" className="btn-base btn-secondary" onClick={() => void nativeShare()}>
            COMPARTILHAMENTO DO APARELHO
          </button>
          <button type="button" className="btn-base btn-secondary" onClick={() => void copy()}>
            COPIAR LINK
          </button>

          <label className="mt-1 text-sm font-medium">
            Celular (opcional)
            <input
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(maskBrPhone(e.target.value))}
              placeholder="(15) 99999-9999"
              className="mt-1 min-h-12 w-full rounded-2xl border border-input bg-background px-4 text-base"
            />
          </label>
          <a
            className="btn-base btn-primary text-center"
            href={waHref}
            target="_blank"
            rel="noreferrer noopener"
          >
            {number ? "COMPARTILHAR NO WHATSAPP" : "WHATSAPP"}
          </a>
          {phone && !number ? (
            <p className="text-xs text-muted-foreground">Informe DDD + número para enviar direto.</p>
          ) : null}

          <a
            className="btn-base btn-secondary text-center"
            href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noreferrer noopener"
          >
            TELEGRAM
          </a>
          <a
            className="btn-base btn-secondary text-center"
            href={`mailto:?subject=${encodeURIComponent("TouristTalk")}&body=${encodeURIComponent(text)}`}
          >
            E-MAIL
          </a>
          {status ? <p className="text-xs text-muted-foreground">{status}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
