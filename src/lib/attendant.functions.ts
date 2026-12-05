import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { logEvent } from "./logging";

const STATUSES = ["ONLINE_AVAILABLE", "PAUSED", "BUSY", "OFFLINE"] as const;
export type AttendantStatus = (typeof STATUSES)[number];

/** Perfil de atendimento do usuário logado (tenant vem do banco, nunca do cliente). */
export const getAttendantContext = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const read = async () =>
      (
        await context.supabase
          .from("attendant_profiles")
          .select(
            "id, merchant_id, display_name, department, languages, location_ids, status, active_sessions",
          )
          .eq("user_id", context.userId)
          .maybeSingle()
      ).data;

    let profile = await read();
    if (!profile) {
      // Dono do estabelecimento vira atendente automaticamente.
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { ensureOwnerAttendant } = await import("./attendant.server");
      if (await ensureOwnerAttendant(supabaseAdmin, context.userId)) profile = await read();
    }
    if (!profile) return null;

    const { data: merchant } = await context.supabase
      .from("merchants")
      .select("id, name, native_language")
      .eq("id", profile.merchant_id)
      .maybeSingle();

    return {
      profileId: profile.id,
      merchantId: profile.merchant_id,
      merchantName: merchant?.name ?? "",
      merchantLanguage: merchant?.native_language ?? "pt-BR",
      displayName: profile.display_name,
      department: profile.department,
      languages: profile.languages,
      status: profile.status as AttendantStatus,
      activeSessions: profile.active_sessions,
    };
  });

export const setAvailability = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { status: AttendantStatus }) => {
    const status = String(data?.status ?? "") as AttendantStatus;
    if (!STATUSES.includes(status)) throw new Error("Estado inválido.");
    return { status };
  })
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("attendant_profiles")
      .update({
        status: data.status,
        available_since: data.status === "ONLINE_AVAILABLE" ? new Date().toISOString() : null,
        last_seen_at: new Date().toISOString(),
      })
      .eq("user_id", context.userId);
    if (error) throw new Error("Não foi possível atualizar sua disponibilidade.");
    return { status: data.status };
  });

/** Oferta atual + atendimento em andamento do atendente logado. */
export const getAttendantQueue = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: profile } = await context.supabase
      .from("attendant_profiles")
      .select("merchant_id, status")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!profile) return { offer: null, current: null, waiting: 0 };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { reapSupportRequests } = await import("./dispatch.server");
    await reapSupportRequests(supabaseAdmin, profile.merchant_id);

    const { data: offer } = await context.supabase
      .from("support_requests")
      .select("id, visitor_language, location_id, created_at, offer_expires_at")
      .eq("merchant_id", profile.merchant_id)
      .eq("status", "OFFERED")
      .eq("offered_attendant_id", context.userId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    const { data: current } = await context.supabase
      .from("support_requests")
      .select(
        "id, visitor_language, merchant_language, location_id, session_id, host_token, accepted_at",
      )
      .eq("merchant_id", profile.merchant_id)
      .eq("assigned_attendant_id", context.userId)
      .in("status", ["ACCEPTED", "IN_SESSION"])
      .order("accepted_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const { count: waiting } = await context.supabase
      .from("support_requests")
      .select("id", { count: "exact", head: true })
      .eq("merchant_id", profile.merchant_id)
      .in("status", ["WAITING", "OFFERED"]);

    let locationName: string | null = null;
    const locId = offer?.location_id ?? current?.location_id ?? null;
    if (locId) {
      const { data: loc } = await context.supabase
        .from("locations")
        .select("name")
        .eq("id", locId)
        .maybeSingle();
      locationName = loc?.name ?? null;
    }

    return { offer, current, waiting: waiting ?? 0, locationName };
  });

/** Aceite ATÔMICO — dois dispositivos não podem ganhar a mesma solicitação. */
export const acceptOffer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { requestId: string }) => ({
    requestId: String(data?.requestId ?? "").slice(0, 64),
  }))
  .handler(async ({ data, context }) => {
    const { data: profile } = await context.supabase
      .from("attendant_profiles")
      .select("merchant_id, status")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!profile) throw new Error("Você não faz parte de uma equipe de atendimento.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { assertMerchantCanServe, newToken, bumpAttendantSessions } =
      await import("./dispatch.server");
    const { recordAuditEvent } = await import("./core/audit.server");

    // Update condicional: só vence quem estiver com a oferta em aberto.
    const { data: claimed } = await supabaseAdmin
      .from("support_requests")
      .update({
        status: "ACCEPTED",
        assigned_attendant_id: context.userId,
        accepted_at: new Date().toISOString(),
      })
      .eq("id", data.requestId)
      .eq("merchant_id", profile.merchant_id)
      .eq("status", "OFFERED")
      .eq("offered_attendant_id", context.userId)
      .select(
        "id, merchant_id, location_id, visitor_language, merchant_language, session_id, host_token, guest_token",
      )
      .maybeSingle();

    if (!claimed) throw new Error("Esta solicitação já foi atendida ou expirou.");

    if (!claimed.session_id) {
      try {
        await assertMerchantCanServe(supabaseAdmin, claimed.merchant_id);
      } catch (e) {
        await supabaseAdmin
          .from("support_requests")
          .update({ status: "EXPIRED", ended_at: new Date().toISOString() })
          .eq("id", claimed.id);
        throw e;
      }
    }

    if (claimed.session_id) {
      // Transferência: a sessão e o canal entre aparelhos permanecem os mesmos.
      await supabaseAdmin
        .from("translation_sessions")
        .update({ attendant_user_id: context.userId })
        .eq("id", claimed.session_id)
        .eq("merchant_id", claimed.merchant_id)
        .eq("support_request_id", claimed.id)
        .eq("status", "active");
      await supabaseAdmin
        .from("support_requests")
        .update({ status: "IN_SESSION" })
        .eq("id", claimed.id);

      await bumpAttendantSessions(supabaseAdmin, claimed.merchant_id, context.userId, 1);
      await recordAuditEvent({
        action: "SESSION_ACCEPTED",
        merchantId: claimed.merchant_id,
        actorUserId: context.userId,
        metadata: { requestId: claimed.id, sessionId: claimed.session_id, transferred: true },
      });
      logEvent("SESSION_ACCEPTED", { requestId: claimed.id, sessionId: claimed.session_id });
      return {
        requestId: claimed.id,
        sessionId: claimed.session_id,
        hostToken: claimed.host_token,
        sourceLanguage: claimed.merchant_language,
        targetLanguage: claimed.visitor_language,
      };
    }

    const hostToken = newToken(16);
    const guestToken = newToken(16);

    const { data: session, error } = await supabaseAdmin
      .from("translation_sessions")
      .insert({
        merchant_id: claimed.merchant_id,
        source_language: claimed.merchant_language,
        target_language: claimed.visitor_language,
        support_request_id: claimed.id,
        attendant_user_id: context.userId,
        // Canal do atendimento: o ponto/canal de onde veio o pedido. É o que
        // permite vários canais e vários atendentes no mesmo Point.
        location_id: claimed.location_id ?? null,
        status: "active",
      })
      .select("id")
      .single();

    if (error || !session) {
      await supabaseAdmin
        .from("support_requests")
        .update({ status: "WAITING" })
        .eq("id", claimed.id);
      throw new Error("Não foi possível iniciar a sessão. Tente novamente.");
    }

    await supabaseAdmin
      .from("support_requests")
      .update({
        status: "IN_SESSION",
        session_id: session.id,
        host_token: hostToken,
        guest_token: guestToken,
      })
      .eq("id", claimed.id);

    await bumpAttendantSessions(supabaseAdmin, claimed.merchant_id, context.userId, 1);
    await recordAuditEvent({
      action: "SESSION_CREATED",
      merchantId: claimed.merchant_id,
      actorUserId: context.userId,
      metadata: { requestId: claimed.id, sessionId: session.id, locationId: claimed.location_id },
    });
    await recordAuditEvent({
      action: "SESSION_ASSIGNED",
      merchantId: claimed.merchant_id,
      actorUserId: context.userId,
      metadata: { requestId: claimed.id, sessionId: session.id, locationId: claimed.location_id },
    });
    await recordAuditEvent({
      action: "SESSION_ACCEPTED",
      merchantId: claimed.merchant_id,
      actorUserId: context.userId,
      metadata: { requestId: claimed.id, sessionId: session.id },
    });
    logEvent("SESSION_ACCEPTED", { requestId: claimed.id, sessionId: session.id });

    return {
      requestId: claimed.id,
      sessionId: session.id,
      hostToken,
      sourceLanguage: claimed.merchant_language,
      targetLanguage: claimed.visitor_language,
    };
  });

export const declineOffer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { requestId: string }) => ({
    requestId: String(data?.requestId ?? "").slice(0, 64),
  }))
  .handler(async ({ data, context }) => {
    const { data: profile } = await context.supabase
      .from("attendant_profiles")
      .select("merchant_id")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!profile) throw new Error("Acesso negado.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { offerToNextAttendant } = await import("./dispatch.server");

    const { data: req } = await supabaseAdmin
      .from("support_requests")
      .select("id, declined_attendants")
      .eq("id", data.requestId)
      .eq("merchant_id", profile.merchant_id)
      .eq("offered_attendant_id", context.userId)
      .maybeSingle();
    if (!req) return { declined: false };

    const declined = [...(req.declined_attendants ?? []), context.userId];
    await supabaseAdmin
      .from("support_requests")
      .update({
        status: "WAITING",
        declined_attendants: declined,
        offered_attendant_id: null,
        offered_at: null,
        offer_expires_at: null,
      })
      .eq("id", req.id)
      .eq("status", "OFFERED");

    await offerToNextAttendant(supabaseAdmin, req.id);
    logEvent("SUPPORT_DECLINED", { requestId: req.id });
    return { declined: true };
  });

export const transferAttendance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { requestId: string; locationId?: string | null }) => ({
    requestId: String(data?.requestId ?? "").slice(0, 64),
    locationId: data?.locationId ? String(data.locationId).slice(0, 64) : null,
  }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { bumpAttendantSessions, offerToNextAttendant } = await import("./dispatch.server");
    const { recordAuditEvent } = await import("./core/audit.server");

    const { data: profile } = await context.supabase
      .from("attendant_profiles")
      .select("merchant_id")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!profile) throw new Error("Acesso negado.");

    if (data.locationId) {
      const { data: location } = await context.supabase
        .from("locations")
        .select("id")
        .eq("id", data.locationId)
        .eq("merchant_id", profile.merchant_id)
        .eq("active", true)
        .maybeSingle();
      if (!location) throw new Error("Ponto de atendimento inválido.");
    }

    // O pedido volta à fila, mas a sessão e os tokens continuam os mesmos.
    const { data: transferred } = await supabaseAdmin
      .from("support_requests")
      .update({
        status: "WAITING",
        location_id: data.locationId,
        assigned_attendant_id: null,
        accepted_at: null,
        offered_attendant_id: null,
        offered_at: null,
        offer_expires_at: null,
      })
      .eq("id", data.requestId)
      .eq("merchant_id", profile.merchant_id)
      .eq("assigned_attendant_id", context.userId)
      .in("status", ["ACCEPTED", "IN_SESSION"])
      .select("id, merchant_id, session_id, location_id")
      .maybeSingle();
    if (!transferred) throw new Error("Este atendimento não está mais sob sua responsabilidade.");
    if (!transferred.session_id) throw new Error("Esta sessão não pode ser transferida.");

    await supabaseAdmin
      .from("translation_sessions")
      .update({ attendant_user_id: null })
      .eq("id", transferred.session_id)
      .eq("merchant_id", transferred.merchant_id)
      .eq("support_request_id", transferred.id)
      .eq("attendant_user_id", context.userId)
      .eq("status", "active");
    await bumpAttendantSessions(supabaseAdmin, profile.merchant_id, context.userId, -1);
    await recordAuditEvent({
      action: "SESSION_TRANSFERRED",
      merchantId: profile.merchant_id,
      actorUserId: context.userId,
      metadata: {
        requestId: transferred.id,
        sessionId: transferred.session_id,
        locationId: transferred.location_id,
      },
    });
    logEvent("SESSION_TRANSFERRED", {
      requestId: transferred.id,
      sessionId: transferred.session_id,
    });

    await offerToNextAttendant(supabaseAdmin, transferred.id);
    return { transferred: true, requestId: transferred.id };
  });

export const completeAttendance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { requestId: string }) => ({
    requestId: String(data?.requestId ?? "").slice(0, 64),
  }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { bumpAttendantSessions } = await import("./dispatch.server");
    const { closeSession } = await import("./sessions.server");
    const { recordAuditEvent } = await import("./core/audit.server");

    const { data: req } = await supabaseAdmin
      .from("support_requests")
      .select("id, merchant_id, session_id, assigned_attendant_id, status")
      .eq("id", data.requestId)
      .maybeSingle();
    if (!req || req.assigned_attendant_id !== context.userId) throw new Error("Acesso negado.");

    if (req.session_id) {
      // Só encerra a sessão que pertence a este pedido, estabelecimento e atendente.
      const { data: owned } = await supabaseAdmin
        .from("translation_sessions")
        .select("id")
        .eq("id", req.session_id)
        .eq("merchant_id", req.merchant_id)
        .eq("support_request_id", req.id)
        .eq("attendant_user_id", context.userId)
        .maybeSingle();
      if (!owned) throw new Error("Acesso negado.");
      await closeSession(supabaseAdmin, req.session_id, "ended");
    }
    await supabaseAdmin
      .from("support_requests")
      .update({ status: "COMPLETED", ended_at: new Date().toISOString() })
      .eq("id", req.id);
    await bumpAttendantSessions(supabaseAdmin, req.merchant_id, context.userId, -1);
    await recordAuditEvent({
      action: "SESSION_COMPLETED",
      merchantId: req.merchant_id,
      actorUserId: context.userId,
      metadata: { requestId: req.id, sessionId: req.session_id },
    });
    logEvent("SESSION_COMPLETED", { requestId: req.id, sessionId: req.session_id });

    return { completed: true };
  });
