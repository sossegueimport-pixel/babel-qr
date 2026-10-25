/** Vitrine — validação e sanitização da ficha pública do estabelecimento (puro, testável). */
import type { Segment } from "./destinations";

export const LISTING_SEGMENTS: Segment[] = ["hospedagem", "gastronomia", "transporte", "passeios", "comercio"];
export const AMENITIES = ["wifi", "pix", "cartao_internacional", "acessibilidade"] as const;

export interface ListingInput {
  published: boolean;
  display_name: string;
  segment: Segment;
  description: string | null;
  country: string;
  region: string | null;
  city: string;
  neighborhood: string | null;
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  wechat: string | null;
  website: string | null;
  instagram: string | null;
  amenities: string[];
}

function clean(v: unknown, max: number): string | null {
  const s = String(v ?? "")
    .replace(/[<>\u0000-\u001f]/g, "")
    .trim()
    .slice(0, max);
  return s ? s : null;
}

export function cleanPhone(v: unknown): string | null {
  const d = String(v ?? "").replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
  const digits = d.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15 ? d : null;
}

export function cleanUrl(v: unknown): string | null {
  const s = clean(v, 200);
  if (!s) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export function sanitizeListing(input: Record<string, unknown>): ListingInput {
  const raw = input as { [k: string]: unknown } & Partial<Record<"segment"|"display_name"|"city"|"published"|"description"|"country"|"region"|"neighborhood"|"address"|"phone"|"whatsapp"|"wechat"|"website"|"instagram"|"amenities", unknown>>;
  const segment = LISTING_SEGMENTS.includes(raw.segment as Segment) ? (raw.segment as Segment) : "comercio";
  const name = clean(raw.display_name, 80);
  const city = clean(raw.city, 80);
  const published = Boolean(raw.published);
  if (published && (!name || !city)) throw new Error("Para aparecer na vitrine, informe nome e cidade.");
  return {
    published,
    display_name: name ?? "",
    segment,
    description: clean(raw.description, 500),
    country: (clean(raw.country, 2) ?? "BR").toUpperCase(),
    region: clean(raw.region, 60),
    city: city ?? "",
    neighborhood: clean(raw.neighborhood, 80),
    address: clean(raw.address, 160),
    phone: cleanPhone(raw.phone),
    whatsapp: cleanPhone(raw.whatsapp),
    wechat: clean(raw.wechat, 40)?.replace(/[^\w.-]/g, "") || null,
    website: cleanUrl(raw.website),
    instagram: clean(raw.instagram, 40)?.replace(/^@/, "").replace(/[^\w.]/g, "") || null,
    amenities: Array.isArray(raw.amenities)
      ? raw.amenities.filter((a): a is string => (AMENITIES as readonly string[]).includes(String(a)))
      : [],
  };
}

/** Link de WhatsApp com mensagem pronta (texto é sempre codificado). */
export function whatsappLink(phone: string, message: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}
