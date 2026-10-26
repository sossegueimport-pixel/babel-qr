import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { QRCodeCanvas } from "qrcode.react";
import { LanguageSelector } from "@/components/LanguageSelector";
import { ShareLink } from "@/components/ShareLink";
import { createDemoRoom } from "@/lib/demo.functions";

export const Route = createFileRoute("/demo/")({
  head: () => ({
    meta: [
      { title: "Demonstração com dois dispositivos — TouristTalk" },
      {
        name: "description",
        content:
          "Simule uma conversa real: um QR Code para o turista, outro para o comerciante. Tradução de voz em tempo real, com limites de uso da demonstração.",
      },
      { property: "og:title", content: "Demonstração com dois dispositivos — TouristTalk" },
      {
        property: "og:description",
        content: "Dois papéis, dois dispositivos: comerciante fala português, turista ouve no seu idioma.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://touristtalk.com.br/demo" }],
  }),
  component: DemoPage,
});

type Room = Awaited<ReturnType<typeof createDemoRoom>>;

function DemoPage() {
  const { tx } = useI18n();
  const open = useServerFn(createDemoRoom);
  const [guestLanguage, setGuestLanguage] = useState("en-US");
  const [room, setRoom] = useState<Room | null>(null);
  const [origin, setOrigin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => setOrigin(window.location.origin), []);

  async function newRoom() {
    setLoading(true);
    setError(null);
    try {
      setRoom(await open({ data: { guestLanguage } }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível abrir a demonstração.");
    } finally {
      setLoading(false);
    }
  }

  const hostUrl = room ? `${origin}/demo/${room.code}?t=${room.hostToken}` : "";
  const guestUrl = room ? `${origin}/demo/${room.code}?t=${room.guestToken}` : "";

  return (
    <main className="surface-gradient min-h-screen">
      <div className="mx-auto max-w-4xl px-5 py-10">
        <Link to="/" className="text-sm font-semibold text-primary">
          {tx("← Voltar", "← Back")}
        </Link>
        <h1 className="mt-4 font-display text-3xl font-extrabold">
          {tx("Demonstração — conversa entre dois dispositivos", "Demo — conversation between two devices")}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {tx(
            "A demonstração tem dois papéis: o comerciante fala português e o turista ouve e responde no idioma dele. Cada papel abre em um dispositivo.",
            "The demo has two roles: the merchant speaks Portuguese and the tourist hears and replies in their own language. Each role opens on its own device.",
          )}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          {tx("Estes QR Codes são apenas de teste, temporários e com minutos limitados. O QR Code operacional do estabelecimento é permanente e é criado no painel do comerciante.", "These QR Codes are for testing only, temporary and with limited minutes. The venue's real QR Code is permanent and created in the merchant dashboard.")}
        </p>

        <div className="card-soft mt-6 grid gap-4 p-5">
          <LanguageSelector
            label={tx("Idioma do turista na demonstração", "Tourist language in the demo")}
            value={guestLanguage}
            onChange={setGuestLanguage}
            options={["en-US", "es-ES"]}
          />
          <button type="button" onClick={newRoom} disabled={loading} className="btn-base btn-primary">
            {loading ? tx("ABRINDO...", "OPENING...") : room ? tx("GERAR NOVA DEMONSTRAÇÃO", "CREATE NEW DEMO") : tx("INICIAR DEMONSTRAÇÃO", "START DEMO")}
          </button>
          {error && <p className="text-sm font-semibold text-destructive">{error}</p>}
        </div>

        {room && (
          <>
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <QrPanel
                emoji="📱"
                title={tx("QR DEMO — TURISTA", "DEMO QR — TOURIST")}
                hint={tx("Escaneie no celular do turista para entrar na conversa.", "Scan with the tourist's phone to join the conversation.")}
                url={guestUrl}
              />
              <QrPanel
                emoji="💻"
                title={tx("QR DEMO — COMERCIANTE", "DEMO QR — MERCHANT")}
                hint={tx("Abra no dispositivo do atendimento. Na operação real, basta estar disponível no painel.", "Open on the staff device. In real operation, just be available in the dashboard.")}
                url={hostUrl}
              />
            </div>

            <div className="card-soft mt-6 grid gap-2 p-5 text-sm">
              <p className="font-semibold">Limites desta demonstração</p>
              <p className="text-muted-foreground">
                Até {room.maxSessionMinutes} minutos por sessão, com limite diário por dispositivo e por
                IP validado no servidor. Os limites são configurados pelo administrador.
              </p>
              <p className="text-muted-foreground">
                Sala válida até {new Date(room.expiresAt).toLocaleTimeString()}.
              </p>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function QrPanel({
  emoji,
  title,
  hint,
  url,
}: {
  emoji: string;
  title: string;
  hint: string;
  url: string;
}) {
  return (
    <article className="card-soft grid justify-items-center gap-3 p-5 text-center">
      <p className="font-display text-lg font-extrabold">
        <span aria-hidden>{emoji}</span> {title}
      </p>
      <p className="text-sm text-muted-foreground">{hint}</p>
      {url && <QRCodeCanvas value={url} size={190} level="M" includeMargin />}
      <a href={url} className="btn-base btn-secondary w-full">
        ABRIR NESTE DISPOSITIVO
      </a>
      <ShareLink url={url} message={`Entre na conversa com tradução em tempo real do TouristTalk: ${url}`} />
      <p className="break-all text-xs text-muted-foreground">{url}</p>
    </article>
  );
}
