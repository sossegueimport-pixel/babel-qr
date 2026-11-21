import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { listQrCodes, createQrCode, updateQrCode, regenerateQrCode } from "@/lib/qrcodes.functions";

type QrRow = {
  id: string;
  public_code: string;
  label: string;
  location_id: string | null;
  headline: string;
  subline: string;
  active: boolean;
  locationName: string | null;
  availableTeam: number;
};

type LocationRow = { id: string; name: string; active: boolean };

function slug(value: string) {
  return (
    value
      .toLowerCase()
      .normalize("NFD")
      .replace(/[^\w]+/g, "-")
      .replace(/^-|-$/g, "") || "qrcode"
  );
}

/**
 * QR Codes por ponto de atendimento. O QR representa o ponto (Recepção,
 * Piscina, Balcão…) e nunca uma pessoa: a equipe pode mudar sem reimprimir.
 */
export function QrCodesPanel({ onSeePlans }: { onSeePlans: () => void }) {
  const qc = useQueryClient();
  const [openId, setOpenId] = useState<string | null>(null);
  const [newLabel, setNewLabel] = useState("Recepção");
  const [newLocation, setNewLocation] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { data } = useQuery({ queryKey: ["qrcodes"], queryFn: () => listQrCodes() });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["qrcodes"] });

  const create = useMutation({
    mutationFn: () => createQrCode({ data: { label: newLabel, locationId: newLocation || null } }),
    onSuccess: () => {
      setError(null);
      void invalidate();
    },
    onError: (e: unknown) =>
      setError(e instanceof Error ? e.message : "Não foi possível criar o QR."),
  });

  const update = useMutation({
    mutationFn: (v: {
      qrId: string;
      label?: string;
      locationId?: string | null;
      headline?: string;
      subline?: string;
      active?: boolean;
    }) => updateQrCode({ data: v }),
    onSuccess: () => void invalidate(),
    onError: (e: unknown) =>
      setError(e instanceof Error ? e.message : "Não foi possível atualizar o QR."),
  });

  const regenerate = useMutation({
    mutationFn: (qrId: string) => regenerateQrCode({ data: { qrId } }),
    onSuccess: () => void invalidate(),
  });

  const qrcodes = (data?.qrcodes ?? []) as QrRow[];
  const locations = (data?.locations ?? []) as LocationRow[];
  const canCreate = Boolean(data?.canCreate);

  if (data && !canCreate && qrcodes.length === 0) {
    return (
      <div className="card-soft grid gap-3 p-5">
        <h2 className="text-lg font-semibold">QR Codes de atendimento</h2>
        <p className="text-sm text-muted-foreground">
          {data.lockedReason ?? "Escolha um pacote e conclua o pagamento para liberar os QR Codes."}
        </p>
        <button type="button" className="btn-base btn-primary" onClick={onSeePlans}>
          VER PACOTES
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-5 print:hidden">
      <section className="card-soft grid gap-3 p-5">
        <h2 className="text-base font-semibold text-muted-foreground">
          Novo QR de ponto de atendimento
        </h2>
        <p className="text-sm text-muted-foreground">
          Um QR por ponto: Recepção, Concierge, Restaurante, Piscina, Transporte, Balcão…
        </p>
        {error ? (
          <p className="rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>
        ) : null}
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Nome do ponto"
            className="min-h-12 rounded-2xl border border-input bg-background px-4"
          />
          <select
            value={newLocation}
            onChange={(e) => setNewLocation(e.target.value)}
            className="min-h-12 rounded-2xl border border-input bg-background px-4"
          >
            <option value="">Sem ponto vinculado (toda a equipe)</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn-base btn-primary"
            disabled={create.isPending || !canCreate}
            onClick={() => create.mutate()}
          >
            {create.isPending ? "GERANDO…" : "GERAR QR"}
          </button>
        </div>
        {!canCreate ? <p className="text-sm text-muted-foreground">{data?.lockedReason}</p> : null}
      </section>

      {qrcodes.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum QR criado ainda.</p>
      ) : (
        <section className="card-soft overflow-x-auto p-2">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-muted-foreground">
              <tr>
                <th className="p-3">QR</th>
                <th className="p-3">Ponto</th>
                <th className="p-3">Status</th>
                <th className="p-3">Equipe disponível</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {qrcodes.map((qr) => (
                <tr key={qr.id} className="border-t border-border">
                  <td className="p-3 font-semibold">{qr.label}</td>
                  <td className="p-3 text-muted-foreground">
                    {qr.locationName ?? "Toda a equipe"}
                  </td>
                  <td className="p-3">{qr.active ? "Ativo" : "Pausado"}</td>
                  <td className="p-3">{qr.availableTeam}</td>
                  <td className="p-3 text-right">
                    <button
                      type="button"
                      className="btn-base btn-secondary"
                      onClick={() => setOpenId(openId === qr.id ? null : qr.id)}
                    >
                      {openId === qr.id ? "FECHAR" : "ABRIR"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {qrcodes
        .filter((qr) => qr.id === openId)
        .map((qr) => (
          <QrCard
            key={qr.id}
            qr={qr}
            locations={locations}
            onUpdate={(patch) => update.mutate({ qrId: qr.id, ...patch })}
            onRegenerate={() => regenerate.mutate(qr.id)}
          />
        ))}
    </div>
  );
}

function QrCard({
  qr,
  locations,
  onUpdate,
  onRegenerate,
}: {
  qr: QrRow;
  locations: LocationRow[];
  onUpdate: (patch: {
    label?: string;
    locationId?: string | null;
    headline?: string;
    subline?: string;
    active?: boolean;
  }) => void;
  onRegenerate: () => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(false);
  const [copied, setCopied] = useState(false);

  const url = useMemo(
    () =>
      typeof window === "undefined"
        ? `/q/${qr.public_code}`
        : `${window.location.origin}/q/${qr.public_code}`,
    [qr.public_code],
  );

  function downloadPng() {
    const canvas = wrapRef.current?.querySelector("canvas");
    if (!canvas) return;
    const a = document.createElement("a");
    a.download = `qr-${slug(qr.label)}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
  }

  function downloadSvg() {
    const svg = svgRef.current?.querySelector("svg");
    if (!svg) return;
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" });
    const a = document.createElement("a");
    a.download = `qr-${slug(qr.label)}.svg`;
    a.href = URL.createObjectURL(blob);
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function share() {
    const text = `${qr.headline}\n${qr.label}`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: qr.label, text, url });
        return;
      } catch {
        /* cancelado pelo usuário */
      }
    }
    void copy();
  }

  return (
    <div className="card-soft grid gap-4 p-5">
      <div
        ref={wrapRef}
        className="grid justify-items-center gap-2 rounded-2xl bg-card p-5 text-center"
      >
        <p className="font-display text-xl font-extrabold">{qr.headline}</p>
        <p className="text-sm font-semibold text-muted-foreground">{qr.label}</p>
        <QRCodeCanvas value={url} size={zoom ? 320 : 200} level="M" includeMargin />
        <p className="text-sm">{qr.subline}</p>
        <ul className="grid gap-0.5 text-xs font-medium">
          <li>Talk to us in your language — scan here</li>
          <li lang="zh-Hans">扫码用中文与我们沟通</li>
          <li lang="es">Hable con nosotros en su idioma</li>
        </ul>
        <p className="break-all text-xs text-muted-foreground">{url}</p>
      </div>
      <div ref={svgRef} className="hidden">
        <QRCodeSVG value={url} size={512} level="M" includeMargin />
      </div>

      <div className="grid gap-2 print:hidden sm:grid-cols-3">
        <button type="button" className="btn-base btn-secondary" onClick={() => setZoom((z) => !z)}>
          {zoom ? "REDUZIR" : "AMPLIAR"}
        </button>
        <button type="button" className="btn-base btn-secondary" onClick={downloadPng}>
          BAIXAR PNG
        </button>
        <button type="button" className="btn-base btn-secondary" onClick={downloadSvg}>
          BAIXAR SVG
        </button>
        <button type="button" className="btn-base btn-secondary" onClick={() => window.print()}>
          IMPRIMIR
        </button>
        <button type="button" className="btn-base btn-secondary" onClick={() => void copy()}>
          {copied ? "LINK COPIADO" : "COPIAR LINK"}
        </button>
        <button type="button" className="btn-base btn-secondary" onClick={() => void share()}>
          COMPARTILHAR
        </button>
        <button
          type="button"
          className="btn-base btn-secondary"
          onClick={() => {
            if (confirm("Regenerar invalida o QR impresso atual. Continuar?")) onRegenerate();
          }}
        >
          REGENERAR
        </button>
        <button
          type="button"
          className="btn-base btn-secondary"
          onClick={() => onUpdate({ active: !qr.active })}
        >
          {qr.active ? "DESATIVAR" : "REATIVAR"}
        </button>
      </div>

      <div className="grid gap-2 print:hidden">
        <label className="text-sm font-semibold text-muted-foreground">Nome do ponto</label>
        <input
          defaultValue={qr.label}
          onBlur={(e) => onUpdate({ label: e.target.value })}
          className="min-h-12 rounded-2xl border border-input bg-background px-4"
        />
        <label className="text-sm font-semibold text-muted-foreground">
          Ponto de atendimento vinculado
        </label>
        <select
          defaultValue={qr.location_id ?? ""}
          onChange={(e) => onUpdate({ locationId: e.target.value || null })}
          className="min-h-12 rounded-2xl border border-input bg-background px-4"
        >
          <option value="">Toda a equipe</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
        <label className="text-sm font-semibold text-muted-foreground">Mensagem superior</label>
        <input
          defaultValue={qr.headline}
          onBlur={(e) => onUpdate({ headline: e.target.value })}
          className="min-h-12 rounded-2xl border border-input bg-background px-4"
        />
        <label className="text-sm font-semibold text-muted-foreground">Mensagem inferior</label>
        <input
          defaultValue={qr.subline}
          onBlur={(e) => onUpdate({ subline: e.target.value })}
          className="min-h-12 rounded-2xl border border-input bg-background px-4"
        />
        <p className="text-xs text-muted-foreground">
          Somente texto simples: qualquer marcação ou dado pessoal é removido automaticamente.
        </p>
      </div>
    </div>
  );
}
