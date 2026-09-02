import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";

/**
 * CORE / Identity — identidade opcional para rotas públicas (QR do turista).
 * Nunca confia em id enviado pelo cliente: só o bearer validado no servidor.
 */
export async function resolveOptionalUserId(): Promise<string | null> {
  let header: string | null = null;
  try {
    header = getRequest()?.headers?.get("authorization") ?? null;
  } catch {
    return null;
  }
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  if (token.split(".").length !== 3) return null;

  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return null;

  try {
    const client = createClient(url, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client.auth.getClaims(token);
    if (error || !data?.claims?.sub) return null;
    return String(data.claims.sub);
  } catch {
    return null;
  }
}
