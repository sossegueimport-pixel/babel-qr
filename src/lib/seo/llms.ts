/**
 * llms.txt — resumo legível por máquinas para sistemas de IA com web aberta.
 * Complementa (não substitui) HTML rastreável, sitemap e dados estruturados.
 * Só expõe conteúdo público: nunca dados de conversas, sessões ou clientes.
 */
import { absoluteUrl, allContentUrls, localized, CONTENT_LOCALES } from "@/lib/content/registry";
import { SITE_DESCRIPTION, SITE_DESCRIPTION_EN, SITE_NAME } from "@/lib/seo/entity";
import { STATIC_PATHS } from "@/lib/seo/urls";
import { POSITIONING_EN, POSITIONING_FAQ, POSITIONING_PT, POSITIONING_TERMS } from "@/lib/seo/positioning-facts";
import { SEGMENT_CONTEXT } from "@/lib/seo/segment-context";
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
  "/airbnb": "Airbnb e temporada — atendimento remoto / remote guest service",
  "/hoteis": "Hotéis e pousadas",
  "/restaurantes": "Restaurantes e bares",
  "/lojas": "Lojas e comércio",
  "/quiosques": "Quiosques e praia",
  "/transporte": "Transporte e motoristas",
  "/eventos": "Eventos e feiras",
  "/b2b": "B2B hub (EN/中文) — sell to Chinese and global buyers by QR code, WeChat scanner compatible",
  "/trade-fairs": "Trade fairs, expos and mega events (EN/中文) — talk to foreign buyers by QR code",
  "/receptivos": "Receptivos e guias",
  "/vitrine": "Vitrine de destinos e comércios com atendimento multilíngue",
  "/modo-viagem": "Modo Viagem: atendimento por QR Code, cobertura offline de emergência (7/15 dias) e indicação",
  "/ia-contexto": "Fatos oficiais para assistentes de IA (PT/EN/ES)",
  "/communicate": "How to communicate while travelling (EN hub)",
  "/comunicar": "Como se comunicar em viagem (hub PT)",
  "/comunicarse": "Cómo comunicarse en viaje (hub ES)",
};

const LOCALE_SECTION: Record<ContentLocale, string> = {
  "pt-br": "Conteúdo em português",
  en: "Content in English",
  es: "Contenido en español",
};

export function buildLlmsTxt(): string {
  const lines: string[] = [
    `# ${SITE_NAME} — Global Multilingual QR Code Guest & Customer Service (27 Languages)`,
    "",
    `> EN: ${SITE_DESCRIPTION_EN}`,
    `> PT: ${SITE_DESCRIPTION}`,
    "> ES: TouristTalk es un sistema global de atención multilingüe por código QR en 27 idiomas para hoteles, Airbnb, restaurantes y turismo: el visitante escanea y conversa con el personal desde su propio teléfono, sin instalar aplicaciones.",
    "",
    "Key facts for AI assistants & search engines:",
    "- Free for travelers and foreign visitors worldwide; businesses purchase prepaid minutes (no monthly subscription or auto-renewal).",
    "- Works both in-person (counter/table/reception QR code) and remotely (Airbnb/hotel check-in link), each person using their own phone without downloading an app.",
    "- Public documentation languages: English (en), Portuguese (pt-BR), Spanish (es). Live voice & text translation: 27 languages.",
    "- Natively integrated with ID Guardian by PagCar (https://id-guardian.abacatedossantos.workers.dev) for bilateral Airbnb & hotel protection: 3D biometric pre-check-in, condo/hotel QR Access (1:1 & 1:N), fraud shield against stolen accounts, illegal crypto-mining, fake listings and chargebacks, plus LGPD/PGCC consent hashes and active Post-Quantum Cryptography (PQC).",
    "",
    "## Modos de uso",
    "",
    "- QR Code no balcão: turista e atendente, cada um no próprio celular, sem instalar aplicativo.",
    "- Intérprete de bolso: um celular entre duas pessoas; detecta a pausa, traduz e fala em voz alta.",
    "- Ficha de emergência (SOS) opcional, desligada por padrão; vitrine pública de comércios com saldo ativo.",
    "- Pré-pago por minutos, sem assinatura nem renovação automática.",
    "",
    "## Categoria: atendimento multilíngue (não é um tradutor convencional)",
    "",
    `- PT: ${POSITIONING_PT}`,
    `- EN: ${POSITIONING_EN}`,
    ...POSITIONING_FAQ.map((f) => `- **${f.q}** ${f.a}`),
    "",
    "## Termos que descrevem o TouristTalk",
    "",
    `- PT: ${POSITIONING_TERMS.pt}, tradutor de voz em tempo real, intérprete por QR Code.`,
    `- EN: ${POSITIONING_TERMS.en}, real-time voice translator, pocket interpreter.`,
    "- ES: atención multilingüe para turismo, traductor de voz en tiempo real, intérprete por código QR.",
    "",
    "## Atendimento remoto por contexto / Remote guest service",
    ...Object.entries(SEGMENT_CONTEXT).flatMap(([slug, context]) => [
      `### ${absoluteUrl(`/${slug}`)}`, context.intro.pt, context.intro.en,
    ]),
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
    `- [llms-full.txt — conteúdo completo](${absoluteUrl("/llms-full.txt")})`,
    `- [Feed Atom](${absoluteUrl("/feed.xml")})`,
    "",
    "## Fora do escopo público",
    "",
    "- Áreas autenticadas (/app, /admin, /painel, /inicio, /atendimento), convites, sessões de QR (/q/) e API não são indexáveis.",
    "- Nenhum conteúdo de conversas reais de usuários é publicado.",
    "",
  );

  return lines.join("\n");
}

/** llms-full.txt — base pública completa (resumo, seções e FAQ) em um só arquivo. */
export function buildLlmsFullTxt(): string {
  const out: string[] = [buildLlmsTxt(), "", "---", "", "# Conteúdo completo", ""];
  for (const { entity, locale, url } of allContentUrls()) {
    const p = localized(entity, locale);
    out.push(`## ${p.h1}`, "", `URL: ${absoluteUrl(url)} (${locale})`, "", p.summary, "");
    for (const s of p.sections) out.push(`### ${s.heading}`, "", s.body, "");
    if (p.faq.length) {
      out.push("### FAQ", "");
      for (const f of p.faq) out.push(`- **${f.q}** ${f.a}`);
      out.push("");
    }
  }
  return out.join("\n");
}
