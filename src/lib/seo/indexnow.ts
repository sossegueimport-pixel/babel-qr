/**
 * IndexNow (Fase A) — acelera a descoberta de páginas novas/alteradas/removidas
 * em Bing e mecanismos participantes. Não garante indexação.
 * A chave é pública por design: precisa ser servida em /{key}.txt.
 */
import { SITE_ORIGIN } from "@/lib/content/registry";

export const INDEXNOW_KEY = "5d49242b9e72a573a38759d48fdab1e6";

export const INDEXNOW_KEY_LOCATION = `${SITE_ORIGIN}/${INDEXNOW_KEY}.txt`;

export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

export const SITE_HOST = new URL(SITE_ORIGIN).host;

/** Mantém apenas URLs absolutas do domínio canônico, sem duplicatas. */
export function sanitizeIndexNowUrls(urls: string[]): string[] {
  const unique = new Set<string>();
  for (const raw of urls) {
    let parsed: URL;
    try {
      parsed = raw.startsWith("/") ? new URL(raw, SITE_ORIGIN) : new URL(raw);
    } catch {
      continue;
    }
    if (parsed.protocol !== "https:") continue;
    if (parsed.host !== SITE_HOST) continue;
    parsed.hash = "";
    unique.add(parsed.toString());
  }
  return [...unique].slice(0, 10_000);
}

export interface IndexNowResult {
  submitted: number;
  status: number;
  ok: boolean;
}

export async function submitToIndexNow(urls: string[]): Promise<IndexNowResult> {
  const urlList = sanitizeIndexNowUrls(urls);
  if (urlList.length === 0) return { submitted: 0, status: 0, ok: false };

  const response = await fetch(INDEXNOW_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: SITE_HOST,
      key: INDEXNOW_KEY,
      keyLocation: INDEXNOW_KEY_LOCATION,
      urlList,
    }),
  });

  return { submitted: urlList.length, status: response.status, ok: response.ok };
}
