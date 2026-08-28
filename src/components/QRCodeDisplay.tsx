import { useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";

export function QRCodeDisplay({ url, merchantName }: { url: string; merchantName: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [printing, setPrinting] = useState(false);

  function download() {
    const canvas = wrapRef.current?.querySelector("canvas");
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `qrcode-${merchantName.toLowerCase().replace(/\s+/g, "-")}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  return (
    <div className="card-soft p-5 print:border-0 print:shadow-none">
      <div
        ref={wrapRef}
        className={`mx-auto grid max-w-xs justify-items-center gap-3 rounded-2xl bg-card p-5 text-center ${
          printing ? "" : ""
        }`}
      >
        <p className="font-display text-xl font-extrabold">🌎 FALE CONOSCO NO SEU IDIOMA</p>
        <p className="text-sm text-muted-foreground">Escaneie o QR Code</p>
        <QRCodeCanvas value={url} size={220} level="M" includeMargin />
        <p className="text-sm font-semibold">Choose your language</p>
        <p className="text-sm font-semibold">Escolha seu idioma</p>
        <p className="text-xs break-all text-muted-foreground">{url}</p>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 print:hidden">
        <button type="button" onClick={download} className="btn-base btn-primary">
          BAIXAR PNG
        </button>
        <button
          type="button"
          onClick={() => {
            setPrinting(true);
            setTimeout(() => {
              window.print();
              setPrinting(false);
            }, 50);
          }}
          className="btn-base btn-secondary"
        >
          IMPRIMIR
        </button>
      </div>
    </div>
  );
}
