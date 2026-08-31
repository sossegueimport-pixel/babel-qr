import { useMemo, useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";

/** Compartilhamento do convite: QR, link e código curto — sem depender de e-mail. */
export function InviteShare({
  link,
  code,
  displayName,
  merchantName,
}: {
  link: string;
  code: string | null;
  displayName: string;
  merchantName: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const message = useMemo(
    () => `${displayName}, você foi convidado para atender pelo TouristTalk em ${merchantName}. Acesse: ${link}`,
    [displayName, merchantName, link],
  );

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  }

  async function share() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "Convite TouristTalk", text: message, url: link });
        return;
      } catch {
        /* usuário cancelou */
      }
    }
    void copy(message, "mensagem");
  }

  function downloadQr() {
    const canvas = wrapRef.current?.querySelector("canvas");
    if (!canvas) return;
    const a = document.createElement("a");
    a.download = `convite-${displayName.toLowerCase().replace(/\s+/g, "-")}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
  }

  return (
    <div className="card-soft mt-4 grid gap-4 p-4">
      <div ref={wrapRef} className="grid justify-items-center gap-2 rounded-2xl bg-card p-4 text-center">
        <p className="font-display text-lg font-extrabold">Convite de atendimento</p>
        <p className="text-sm text-muted-foreground">
          {displayName} · {merchantName}
        </p>
        <QRCodeCanvas value={link} size={180} level="M" includeMargin />
        {code ? <p className="text-lg font-bold tracking-widest">{code}</p> : null}
        <p className="break-all text-xs text-muted-foreground">{link}</p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 print:hidden">
        <button type="button" className="btn-base btn-primary" onClick={() => void share()}>
          COMPARTILHAR
        </button>
        <button type="button" className="btn-base btn-secondary" onClick={() => void copy(link, "link")}>
          COPIAR LINK
        </button>
        <a
          className="btn-base btn-secondary text-center"
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noreferrer noopener"
        >
          WHATSAPP
        </a>
        <a
          className="btn-base btn-secondary text-center"
          href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noreferrer noopener"
        >
          TELEGRAM
        </a>
        <button type="button" className="btn-base btn-secondary" onClick={downloadQr}>
          BAIXAR QR
        </button>
        <button type="button" className="btn-base btn-secondary" onClick={() => window.print()}>
          IMPRIMIR
        </button>
      </div>
      {copied ? <p className="text-sm text-muted-foreground">Copiado: {copied}.</p> : null}
    </div>
  );
}
