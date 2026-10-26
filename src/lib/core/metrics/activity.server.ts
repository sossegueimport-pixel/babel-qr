/**
 * CORE / Métricas de atividade (servidor). Registro best-effort: uma falha
 * aqui NUNCA interrompe tradução, demo, carteira ou vitrine.
 */
import { getRequestHeader } from "@tanstack/react-start/server";
import { normalizeCountry, type ActivityKind } from "./activity";

/** País vem do cabeçalho do edge; o IP não é lido nem guardado. */
export function readRequestCountry(): string {
  try {
    return normalizeCountry(getRequestHeader("cf-ipcountry") ?? getRequestHeader("x-country-code"));
  } catch {
    return "XX";
  }
}

export async function recordActivity(input: {
  kind: ActivityKind;
  fromLanguage?: string | null;
  toLanguage?: string | null;
  merchantId?: string | null;
  action?: string | null;
}): Promise<void> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("activity_events").insert({
      kind: input.kind,
      country: readRequestCountry(),
      from_language: input.fromLanguage?.slice(0, 16) ?? null,
      to_language: input.toLanguage?.slice(0, 16) ?? null,
      merchant_id: input.merchantId ?? null,
      action: input.action?.slice(0, 16) ?? null,
    });
  } catch {
    /* métrica nunca quebra o fluxo */
  }
}
