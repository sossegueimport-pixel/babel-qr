import { createServerFn } from "@tanstack/react-start";
// O IP é lido apenas dentro de execução no servidor (import dinâmico),
// para que este módulo continue seguro no grafo do cliente.
async function readRequestIp(): Promise<string> {
  try {
    const { getRequestIP } = await import("@tanstack/react-start/server");
    return getRequestIP({ xForwardedFor: true }) ?? "unknown";
  } catch {
    return "unknown";
  }
}
import { LANGUAGES, NATIVE_LANGUAGE } from "./languages";
import { logEvent } from "./logging";

export const getMerchantBySlug = createServerFn({ method: "GET" })
  .inputValidator((data: { slug: string }) => ({ slug: String(data?.slug ?? "").slice(0, 80) }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: merchant } = await supabaseAdmin
      .from("merchants")
      .select("id, name, slug, category, native_language, available_languages")
      .eq("slug", data.slug)
      .eq("active", true)
      .maybeSingle();
    if (!merchant) return null;
    return {
      id: merchant.id,
      name: merchant.name,
      slug: merchant.slug,
      category: merchant.category,
      nativeLanguage: merchant.native_language,
      availableLanguages: merchant.available_languages,
    };
  });

export const createSession = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      merchantSlug?: string | null;
      targetLanguage: string;
      sourceLanguage?: string;
      demoCode?: string | null;
      demoToken?: string | null;
    }) => {
      const target = String(data?.targetLanguage ?? "");
      if (!LANGUAGES.some((l) => l.code === target && l.enabled)) {
        throw new Error("Idioma não suportado.");
      }
      const source = String(data?.sourceLanguage ?? NATIVE_LANGUAGE);
      if (!LANGUAGES.some((l) => l.code === source && l.enabled)) {
        throw new Error("Idioma não suportado.");
      }
      return {
        merchantSlug: data?.merchantSlug ? String(data.merchantSlug).slice(0, 80) : null,
        targetLanguage: target,
        sourceLanguage: source,
        demoCode: data?.demoCode ? String(data.demoCode).slice(0, 16).toUpperCase() : null,
        demoToken: data?.demoToken ? String(data.demoToken).slice(0, 64) : null,
      };
    },
  )

  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { hashClient, maxSessionMinutes, reapSessions, RATE_LIMIT_PER_HOUR, assertWithinPlan } =
      await import("./sessions.server");
    const { resolveOptionalUserId } = await import("./core/identity.server");
    // Identidade só vem do bearer validado no servidor; o cliente nunca envia userId.
    const userId = await resolveOptionalUserId();

    await reapSessions(supabaseAdmin);

    let ip = "unknown";
    try {
      ip = getRequestIP({ xForwardedFor: true }) ?? "unknown";
    } catch {
      ip = "unknown";
    }
    const ipHash = await hashClient(ip);

    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count } = await supabaseAdmin
      .from("translation_sessions")
      .select("id", { count: "exact", head: true })
      .eq("client_hash", ipHash)
      .gte("created_at", since);

    if ((count ?? 0) >= RATE_LIMIT_PER_HOUR) {
      logEvent("SESSION_RATE_LIMITED", {});
      throw new Error("Muitas sessões iniciadas. Aguarde alguns minutos e tente novamente.");
    }

    let merchantId: string | null = null;
    let sessionLimitMinutes = maxSessionMinutes();
    let sessionClientHash = ipHash;
    let sessionUserId = userId;
    if (data.merchantSlug) {
      const { data: merchant } = await supabaseAdmin
        .from("merchants")
        .select("id")
        .eq("slug", data.merchantSlug)
        .eq("active", true)
        .maybeSingle();
      merchantId = merchant?.id ?? null;
      if (merchantId) {
        const limits = await assertWithinPlan(supabaseAdmin, merchantId);
        sessionLimitMinutes = Math.min(sessionLimitMinutes, limits.maxSessionMinutes);
      }
    }

    // Sem estabelecimento = demonstração: só entra com sala válida e dentro do orçamento.
    if (!merchantId) {
      const { resolveDemoRoom, assertDemoAllowed } = await import("./demo.server");
      const resolved =
        data.demoCode && data.demoToken
          ? await resolveDemoRoom(supabaseAdmin, data.demoCode, data.demoToken)
          : null;
      if (!resolved) {
        throw new Error("Demonstração expirada. Gere um novo QR Code de demonstração.");
      }
      const demoLimits = await assertDemoAllowed(supabaseAdmin, {
        clientHash: await hashClient(`${ip}:demo:${data.demoToken}`),
        room: resolved.room,
      });
      // A demonstração é autorizada pelo token do papel, não pela conta que
      // eventualmente esteja autenticada no aparelho.
      sessionClientHash = await hashClient(`${ip}:demo:${data.demoToken}`);
      sessionUserId = null;
      sessionLimitMinutes = Math.min(sessionLimitMinutes, demoLimits.maxSessionMinutes);
      await supabaseAdmin
        .from("demo_rooms")
        .update({ sessions_used: resolved.room.sessions_used + 1 })
        .eq("id", resolved.room.id);
    }

    const { data: session, error } = await supabaseAdmin
      .from("translation_sessions")
      .insert({
        merchant_id: merchantId,
        user_id: sessionUserId,
        source_language: data.sourceLanguage,
        target_language: data.targetLanguage,
        client_hash: sessionClientHash,
        status: "active",
      })
      .select("id, public_room_id, merchant_id, source_language, target_language, status")
      .single();

    if (error || !session) {
      logEvent("AZURE_ERROR", { reason: "session_insert_failed" });
      throw new Error("Não foi possível iniciar a tradução neste momento. Tente novamente.");
    }

    const { recordAuditEvent } = await import("./core/audit.server");
    await recordAuditEvent({
      action: "SESSION_CREATED",
      merchantId,
      metadata: { sessionId: session.id },
    });

    logEvent("SESSION_CREATED", {
      sessionId: session.id,
      merchantId,
      target: data.targetLanguage,
    });

    return {
      sessionId: session.id,
      publicRoomId: session.public_room_id,
      merchantId: session.merchant_id,
      sourceLanguage: session.source_language,
      targetLanguage: session.target_language,
      status: "active" as const,
      maxSessionMinutes: sessionLimitMinutes,
    };
  });

/**
 * Ownership do ciclo de vida da sessão: mesma raiz de autorização do CORE.
 * Impede IDOR/BOLA — sessionId isolado nunca autoriza heartbeat ou término.
 */
export type DemoProof = { demoCode?: string | null; demoToken?: string | null };

export async function resolveOwnedSession(db: any, sessionId: string, demo: DemoProof = {}) {
  const { assertDemoSessionOwnership, assertSessionOwnership } = await import("./core/authorization.server");
  const { resolveOptionalUserId } = await import("./core/identity.server");
  const { hashClient } = await import("./sessions.server");
  let ip = "unknown";
  try {
    ip = getRequestIP({ xForwardedFor: true }) ?? "unknown";
  } catch {
    ip = "unknown";
  }

  if (demo.demoCode && demo.demoToken) {
    const owned = await assertDemoSessionOwnership(db, {
      sessionId,
      demoCode: demo.demoCode,
      demoToken: demo.demoToken,
      clientHash: await hashClient(`${ip}:demo:${demo.demoToken}`),
    });
    return owned.session;
  }

  const userId = await resolveOptionalUserId();
  const clientHash = userId ? null : await hashClient(ip);
  return assertSessionOwnership(db, sessionId, { userId, clientHash });
}

export const heartbeatSession = createServerFn({ method: "POST" })
  .inputValidator((data: { sessionId: string; demoCode?: string | null; demoToken?: string | null }) => ({
    sessionId: String(data?.sessionId ?? "").slice(0, 64),
    demoCode: data?.demoCode ? String(data.demoCode).slice(0, 16).toUpperCase() : null,
    demoToken: data?.demoToken ? String(data.demoToken).slice(0, 64) : null,
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { maxSessionMinutes, closeSession } = await import("./sessions.server");
    const session = await resolveOwnedSession(supabaseAdmin, data.sessionId, data);

    if (!session || session.status !== "active") {
      return { active: false, elapsedSeconds: 0, reason: "ended" as const };
    }

    const elapsed = Math.round((Date.now() - new Date(session.started_at).getTime()) / 1000);
    let limitMinutes = maxSessionMinutes();
    if (!session.merchant_id) {
      const { getDemoLimits } = await import("./demo.server");
      const demo = await getDemoLimits(supabaseAdmin);
      limitMinutes = Math.min(limitMinutes, demo.maxSessionMinutes);
    }
    const limit = limitMinutes * 60;

    if (elapsed >= limit) {
      await closeSession(supabaseAdmin, session.id, "timeout");
      return { active: false, elapsedSeconds: limit, reason: "timeout" as const };
    }

    await supabaseAdmin
      .from("translation_sessions")
      .update({ last_heartbeat_at: new Date().toISOString() })
      .eq("id", session.id);

    return { active: true, elapsedSeconds: elapsed, reason: null };
  });

export const endSession = createServerFn({ method: "POST" })
  .inputValidator((data: { sessionId: string; demoCode?: string | null; demoToken?: string | null }) => ({
    sessionId: String(data?.sessionId ?? "").slice(0, 64),
    demoCode: data?.demoCode ? String(data.demoCode).slice(0, 16).toUpperCase() : null,
    demoToken: data?.demoToken ? String(data.demoToken).slice(0, 64) : null,
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { closeSession } = await import("./sessions.server");
    await resolveOwnedSession(supabaseAdmin, data.sessionId, data);
    const result = await closeSession(supabaseAdmin, data.sessionId, "ended");
    return { durationSeconds: result?.durationSeconds ?? 0 };
  });
