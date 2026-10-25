import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { SitePage, PageIntro } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DESTINATIONS,
  SEGMENTS,
  formatDistance,
  mapsUrl,
  searchDestinations,
  sortByDistance,
} from "@/lib/directory/destinations";

const TITLE = "Vitrine TouristTalk — destinos e comércios que falam o idioma do turista";
const DESC =
  "Encontre perto de você ou no seu destino comércios, hotéis, transporte e guias que atendem turistas no idioma deles com o TouristTalk. Brasil e mundo.";

export const Route = createFileRoute("/vitrine")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://touristtalk.com.br/vitrine" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://touristtalk.com.br/vitrine" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "TouristTalk — destinos com atendimento multilíngue",
          itemListElement: DESTINATIONS.map((d, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: {
              "@type": "TouristDestination",
              name: `${d.city} — ${d.highlight}`,
              description: d.en,
              geo: { "@type": "GeoCoordinates", latitude: d.lat, longitude: d.lng },
              address: { "@type": "PostalAddress", addressLocality: d.city, addressRegion: d.region, addressCountry: d.countryCode },
              availableLanguage: [d.nativeLang, "en"],
            },
          })),
        }),
      },
    ],
  }),
  component: VitrinePage,
});

function VitrinePage() {
  const [query, setQuery] = useState("");
  const [segment, setSegment] = useState<string | null>(null);
  const [origin, setOrigin] = useState<{ lat: number; lng: number } | null>(null);
  const [geoMsg, setGeoMsg] = useState<string | null>(null);

  const results = useMemo(() => {
    const filtered = searchDestinations(query);
    if (!origin) return filtered.map((d) => ({ d, km: null as number | null }));
    return sortByDistance(origin, filtered);
  }, [query, origin]);

  function locate() {
    if (!("geolocation" in navigator)) {
      setGeoMsg("Seu aparelho não oferece localização. Busque pelo destino.");
      return;
    }
    setGeoMsg("Obtendo sua localização…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setOrigin({ lat: p.coords.latitude, lng: p.coords.longitude });
        setGeoMsg(null);
      },
      () => setGeoMsg("Localização não autorizada. Você ainda pode buscar pelo destino."),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  return (
    <SitePage>
      <PageIntro
        title="Vitrine TouristTalk"
        subtitle="Onde o turista é atendido no próprio idioma. Where travelers are served in their own language."
      />
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            value={query}
            maxLength={80}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Busque destino: Gramado, Paris, Cataratas… / Search destination"
            aria-label="Buscar destino"
          />
          <Button onClick={locate} variant="secondary">📍 Perto de mim / Near me</Button>
        </div>
        {geoMsg && <p className="mt-2 text-sm text-muted-foreground">{geoMsg}</p>}

        <div className="mt-4 flex flex-wrap gap-2">
          {SEGMENTS.map((s) => (
            <Button
              key={s.id}
              size="sm"
              variant={segment === s.id ? "default" : "outline"}
              onClick={() => setSegment(segment === s.id ? null : s.id)}
            >
              {s.pt} · {s.en}
            </Button>
          ))}
        </div>

        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map(({ d, km }) => (
            <li key={d.slug} className="rounded-xl border bg-card p-5 text-card-foreground">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">{d.city}</h2>
                  <p className="text-xs text-muted-foreground">{d.region} · {d.country}</p>
                </div>
                {km !== null && <span className="rounded-full bg-secondary px-2 py-1 text-xs">{formatDistance(km)}</span>}
              </div>
              <p className="mt-2 text-sm font-medium">{d.highlight}</p>
              <p className="mt-2 text-sm">{d.native}</p>
              {d.native !== d.en && <p className="mt-1 text-sm text-muted-foreground" lang="en">{d.en}</p>}
              <div className="mt-4 rounded-lg bg-muted p-3 text-xs">
                Ainda sem {segment ? SEGMENTS.find((s) => s.id === segment)?.pt.toLowerCase() : "estabelecimentos"} cadastrados aqui.
                Seja a primeira referência internacional da região.
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button asChild size="sm"><Link to="/for-business">Cadastrar meu negócio</Link></Button>
                <Button asChild size="sm" variant="outline">
                  <a href={mapsUrl(d)} target="_blank" rel="noopener noreferrer">Como chegar / Directions</a>
                </Button>
              </div>
            </li>
          ))}
        </ul>
        {results.length === 0 && (
          <div className="mt-8 rounded-xl border p-6 text-center">
            <p className="font-medium">Ainda não temos esse destino na vitrine.</p>
            <p className="mt-1 text-sm text-muted-foreground">Tem um negócio aí? Seja o primeiro a atender turistas no idioma deles.</p>
            <Button asChild className="mt-4"><Link to="/for-business">Quero atender turistas</Link></Button>
          </div>
        )}

        <div className="mt-12 rounded-2xl border bg-card p-6">
          <h2 className="text-xl font-semibold">Para turistas · For travelers</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Escaneie o QR Code TouristTalk no balcão e converse no seu idioma, sem instalar aplicativo e sem custo para você.
            Scan the TouristTalk QR code at the counter and talk in your language — no app, free for travelers.
          </p>
          <Button asChild variant="outline" className="mt-4"><Link to="/for-travelers">Como funciona</Link></Button>
        </div>
      </section>
    </SitePage>
  );
}
