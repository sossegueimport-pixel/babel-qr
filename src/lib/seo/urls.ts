/**
 * Inventário único de URLs públicas indexáveis (Fase A).
 * Usado por sitemap, IndexNow e verificações. Rotas privadas ficam fora.
 */
import { absoluteUrl, allContentUrls } from "@/lib/content/registry";

/** Data de referência de última alteração editorial (ISO curto). */
export const CONTENT_LASTMOD = "2026-09-27";

export const STATIC_PATHS = [
  "/",
  "/how-it-works",
  "/solucoes",
  "/for-business",
  "/for-travelers",
  "/pricing",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/demo",
  "/communicate",
  "/comunicar",
  "/comunicarse",
  "/airbnb",
  "/hoteis",
  "/restaurantes",
  "/lojas",
  "/quiosques",
  "/transporte",
  "/eventos",
  "/trade-fairs",
  "/b2b",
  "/receptivos",
  "/ia-contexto",
  "/vitrine",
  "/modo-viagem",
] as const;

/** Rotas legadas mantidas apenas como redirecionamento 301 — fora do sitemap. */
export const REDIRECT_PATHS = [
  "/para-hoteis",
  "/para-guias",
  "/para-motoristas",
  "/para-quiosques",
  "/para-viajantes",
] as const;

/** Rotas que nunca entram em sitemap/IndexNow (privadas ou efêmeras). */
export const NON_INDEXABLE_PREFIXES = [
  "/auth",
  "/reset-password",
  "/app",
  "/admin",
  "/painel",
  "/inicio",
  "/atendimento",
  "/convite",
  "/q/",
  "/demo/",
  "/api/",
] as const;

export function isIndexablePath(pathname: string): boolean {
  return !NON_INDEXABLE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix),
  );
}

export function staticLastmod(path: string): string {
  if (["/", "/trade-fairs", "/airbnb", "/hoteis", "/restaurantes", "/how-it-works"].includes(path)) return path === "/trade-fairs" ? "2026-11-21" : "2026-11-14";
  return CONTENT_LASTMOD;
}

/** Todas as URLs canônicas públicas, absolutas. */
export function allPublicUrls(): string[] {
  return [
    ...STATIC_PATHS.map((path) => absoluteUrl(path)),
    ...allContentUrls().map(({ url }) => absoluteUrl(url)),
  ];
}
