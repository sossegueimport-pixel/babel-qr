/**
 * llms.txt — resumo legível por máquinas para sistemas de IA com web aberta.
 * Complementa (não substitui) HTML rastreável, sitemap e dados estruturados.
 * Só expõe conteúdo público: nunca dados de conversas, sessões ou clientes.
 */
import { absoluteUrl, allContentUrls, localized, CONTENT_LOCALES } from "@/lib/content/registry";
import { SITE_DESCRIPTION, SITE_DESCRIPTION_EN, SITE_NAME } from "@/lib/seo/entity";
import { STATIC_PATHS } from "@/lib/seo/urls";
import type { ContentLocale } from "@/lib/content/types";

const STATIC_TITLES: Record<string, string> = {
  "/": "Início — o que é o TouristTalk",
  "/how-it-works": "Como funciona (QR Code, idioma, conversa)",
  "/solucoes": "Soluções por tipo de negócio",
  "/for-business": "Para estabelecimentos",
  "/for-travelers": "Para turistas (uso gratuito)",
  "/pricing": "Planos e créditos",
  "/about": "Sobre o TouristTalk",
  "/contact": "Contato",
  "/privacy": "Política de privacidade",
  "/terms": "Termos de uso",
  "/demo": "Demonstração",
  "/hoteis": "Hotéis e pousadas",
  "/restaurantes": "Restaurantes e bares",
  "/lojas": "Lojas e comércio",
  "/quiosques": "Quiosques e praia",
  "/transporte": "Transporte e motoristas",
  "/eventos": "Eventos e feiras",
  "/receptivos": "Receptivos e guias",
  "/vitrine": "Vitrine de destinos e comércios com atendimento multilíngue",
  "/ia-contexto": "Fatos oficiais para assistentes de IA (PT/EN/ES)",
};

const LOCALE_SECTION: Record<ContentLocale, string> = {
  "pt-br": "Conteúdo em português",
  en: "Content in English",
  es: "Contenido en español",
};

export function buildLlmsTxt(): string {
  const lines: string[] = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    `> ${SITE_DESCRIPTION_EN}`,
    "",
    "O TouristTalk é gratuito para o turista; o estabelecimento contrata o serviço.",
    "Idiomas do conteúdo público: pt-BR, en, es.",
    "",
    "## Páginas principais",
    "",
  ];

  for (const path of STATIC_PATHS) {
    const title = STATIC_TITLES[path] ?? path;
    lines.push(`- [${title}](${absoluteUrl(path)})`);
  }

  const content = allContentUrls();
  for (const locale of CONTENT_LOCALES) {
    lines.push("", `## ${LOCALE_SECTION[locale]}`, "");
    for (const item of content.filter((c) => c.locale === locale)) {
      const page = localized(item.entity, locale);
      lines.push(`- [${page.name}](${absoluteUrl(item.url)}): ${page.metaDescription}`);
    }
  }

  lines.push(
    "",
    "## Recursos",
    "",
    `- [Sitemap XML](${absoluteUrl("/sitemap.xml")})`,
    `- [robots.txt](${absoluteUrl("/robots.txt")})`,
    "",
    "## Fora do escopo público",
    "",
    "- Áreas autenticadas (/app, /admin, /painel, /inicio, /atendimento), convites, sessões de QR (/q/) e API não são indexáveis.",
    "- Nenhum conteúdo de conversas reais de usuários é publicado.",
    "",
  );

  return lines.join("\n");
}
