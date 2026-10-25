/**
 * Vitrine TouristTalk — catálogo público de polos turísticos (módulo isolado).
 * Somente dados públicos e reais de destinos; nenhum estabelecimento fictício.
 * Estabelecimentos reais entrarão na fase 2 via cadastro do comerciante.
 */
export type Segment = "hospedagem" | "gastronomia" | "transporte" | "passeios" | "comercio";

export const SEGMENTS: { id: Segment; pt: string; en: string }[] = [
  { id: "hospedagem", pt: "Hospedagem", en: "Lodging" },
  { id: "gastronomia", pt: "Gastronomia", en: "Food & drink" },
  { id: "transporte", pt: "Transporte", en: "Transport" },
  { id: "passeios", pt: "Passeios e guias", en: "Tours & guides" },
  { id: "comercio", pt: "Comércio", en: "Shops" },
];

export interface Destination {
  slug: string;
  country: string;
  countryCode: string;
  region: string;
  city: string;
  highlight: string;
  nativeLang: string;
  lat: number;
  lng: number;
  native: string;
  en: string;
}

export const DESTINATIONS: Destination[] = [
  { slug: "rio-copacabana", country: "Brasil", countryCode: "BR", region: "RJ", city: "Rio de Janeiro", highlight: "Copacabana, Pão de Açúcar, Cristo Redentor", nativeLang: "pt-BR", lat: -22.9711, lng: -43.1822, native: "Quiosques, hotéis e guias que atendem turistas de todo o mundo na orla.", en: "Beach kiosks, hotels and guides serving travelers from all over the world." },
  { slug: "sao-paulo-paulista", country: "Brasil", countryCode: "BR", region: "SP", city: "São Paulo", highlight: "Av. Paulista, Liberdade, Mercado Municipal", nativeLang: "pt-BR", lat: -23.5614, lng: -46.6559, native: "Gastronomia, compras e eventos de negócios com visitantes internacionais.", en: "Food, shopping and business events with international visitors." },
  { slug: "foz-do-iguacu", country: "Brasil", countryCode: "BR", region: "PR", city: "Foz do Iguaçu", highlight: "Cataratas do Iguaçu, Itaipu, Marco das Três Fronteiras", nativeLang: "pt-BR", lat: -25.5163, lng: -54.5854, native: "Tríplice fronteira: hotéis, táxis e passeios com turistas de vários países.", en: "Triple border: hotels, taxis and tours with visitors from many countries." },
  { slug: "florianopolis", country: "Brasil", countryCode: "BR", region: "SC", city: "Florianópolis", highlight: "Lagoa da Conceição, Jurerê, Santo Antônio de Lisboa", nativeLang: "pt-BR", lat: -27.5954, lng: -48.548, native: "Praias com forte fluxo de argentinos, uruguaios e chilenos.", en: "Beaches with strong flows of Argentine, Uruguayan and Chilean travelers." },
  { slug: "balneario-camboriu", country: "Brasil", countryCode: "BR", region: "SC", city: "Balneário Camboriú", highlight: "Praia Central, Parque Unipraias", nativeLang: "pt-BR", lat: -26.9906, lng: -48.6348, native: "Comércio e hospedagem na orla com muitos turistas hispanofalantes.", en: "Seafront shops and lodging with many Spanish-speaking visitors." },
  { slug: "gramado", country: "Brasil", countryCode: "BR", region: "RS", city: "Gramado", highlight: "Serra Gaúcha, Natal Luz, Lago Negro", nativeLang: "pt-BR", lat: -29.3786, lng: -50.8737, native: "Pousadas, chocolaterias e restaurantes da Serra Gaúcha.", en: "Inns, chocolate shops and restaurants in the Serra Gaúcha." },
  { slug: "salvador-pelourinho", country: "Brasil", countryCode: "BR", region: "BA", city: "Salvador", highlight: "Pelourinho, Elevador Lacerda, Barra", nativeLang: "pt-BR", lat: -12.9714, lng: -38.5108, native: "Centro histórico, cultura afro-brasileira e receptivos turísticos.", en: "Historic center, Afro-Brazilian culture and tour operators." },
  { slug: "porto-de-galinhas", country: "Brasil", countryCode: "BR", region: "PE", city: "Ipojuca", highlight: "Porto de Galinhas, piscinas naturais", nativeLang: "pt-BR", lat: -8.5036, lng: -35.0047, native: "Jangadas, pousadas e restaurantes à beira-mar.", en: "Raft tours, inns and seaside restaurants." },
  { slug: "manaus", country: "Brasil", countryCode: "BR", region: "AM", city: "Manaus", highlight: "Teatro Amazonas, Encontro das Águas", nativeLang: "pt-BR", lat: -3.119, lng: -60.0217, native: "Porta de entrada da Amazônia para turistas estrangeiros.", en: "Gateway to the Amazon for international travelers." },
  { slug: "bonito", country: "Brasil", countryCode: "BR", region: "MS", city: "Bonito", highlight: "Rios cristalinos, grutas, ecoturismo", nativeLang: "pt-BR", lat: -21.1261, lng: -56.4836, native: "Ecoturismo com guias e agências de passeio.", en: "Ecotourism with local guides and tour agencies." },
  { slug: "lisboa", country: "Portugal", countryCode: "PT", region: "Lisboa", city: "Lisboa", highlight: "Alfama, Belém, Baixa", nativeLang: "pt-PT", lat: 38.7223, lng: -9.1393, native: "Comércio tradicional e restaurantes que recebem visitantes do mundo todo.", en: "Traditional shops and restaurants welcoming visitors from everywhere." },
  { slug: "buenos-aires", country: "Argentina", countryCode: "AR", region: "CABA", city: "Buenos Aires", highlight: "San Telmo, La Boca, Palermo", nativeLang: "es-AR", lat: -34.6037, lng: -58.3816, native: "Parrillas, tango y comercios con turistas brasileños y europeos.", en: "Steakhouses, tango and shops with Brazilian and European travelers." },
  { slug: "paris", country: "France", countryCode: "FR", region: "Île-de-France", city: "Paris", highlight: "Tour Eiffel, Louvre, Montmartre", nativeLang: "fr-FR", lat: 48.8566, lng: 2.3522, native: "Cafés, boutiques et hôtels qui accueillent des voyageurs du monde entier.", en: "Cafés, boutiques and hotels welcoming travelers worldwide." },
  { slug: "new-york", country: "United States", countryCode: "US", region: "NY", city: "New York", highlight: "Times Square, Central Park, Brooklyn", nativeLang: "en-US", lat: 40.758, lng: -73.9855, native: "Restaurants, shops and taxis serving visitors in every language.", en: "Restaurants, shops and taxis serving visitors in every language." },
];

/** Distância em km (Haversine). */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

function normalize(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/** Busca textual sanitizada por cidade, país, região ou ponto turístico. */
export function searchDestinations(query: string, list: Destination[] = DESTINATIONS): Destination[] {
  const q = normalize(query.slice(0, 80));
  if (!q) return list;
  return list.filter((d) => normalize(`${d.city} ${d.country} ${d.region} ${d.highlight}`).includes(q));
}

export function sortByDistance(origin: { lat: number; lng: number }, list: Destination[] = DESTINATIONS) {
  return list
    .map((d) => ({ d, km: distanceKm(origin, d) }))
    .sort((a, b) => a.km - b.km);
}

export function mapsUrl(d: { lat: number; lng: number }): string {
  return `https://www.google.com/maps/search/?api=1&query=${d.lat},${d.lng}`;
}
