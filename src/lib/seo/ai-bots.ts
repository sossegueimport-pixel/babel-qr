/**
 * Detecção de robôs de IA e buscadores pelo User-Agent (puro, sem I/O).
 * Só o NOME do robô é registrado — nunca IP ou o User-Agent completo.
 */
const BOTS: [RegExp, string][] = [
  [/GPTBot/i, "GPTBot"],
  [/ChatGPT-User/i, "ChatGPT-User"],
  [/OAI-SearchBot/i, "OAI-SearchBot"],
  [/ClaudeBot|Claude-Web|Claude-User|Claude-SearchBot|anthropic-ai/i, "Claude"],
  [/PerplexityBot|Perplexity-User/i, "Perplexity"],
  [/Google-Extended|GoogleOther|Google-CloudVertexBot/i, "Google IA"],
  [/Googlebot/i, "Googlebot"],
  [/bingbot/i, "Bingbot"],
  [/Applebot/i, "Applebot"],
  [/meta-externalagent|FacebookBot/i, "Meta IA"],
  [/Amazonbot/i, "Amazonbot"],
  [/Bytespider/i, "Bytespider"],
  [/CCBot/i, "CommonCrawl"],
  [/DuckAssistBot|DuckDuckBot/i, "DuckDuckGo"],
  [/YandexBot/i, "YandexBot"],
  [/MistralAI-User/i, "Mistral"],
  [/cohere-ai/i, "Cohere"],
  [/YouBot/i, "You.com"],
];

export function detectAiBot(userAgent: string | null | undefined): string | null {
  if (!userAgent) return null;
  for (const [re, name] of BOTS) if (re.test(userAgent)) return name;
  return null;
}

/** Só páginas e arquivos de descoberta contam; assets e API não. */
export function isTrackablePath(pathname: string): boolean {
  if (pathname.startsWith("/api/") || pathname.startsWith("/assets/") || pathname.startsWith("/_")) return false;
  return !/\.(js|css|png|jpe?g|webp|svg|ico|woff2?|map|gif|avif)$/i.test(pathname);
}
