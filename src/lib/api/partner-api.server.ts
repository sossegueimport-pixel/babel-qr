/**
 * TouristTalk Partner API v1 — Integração B2B oficial com o Ecossistema ID Guardian
 *
 * Rotas interceptadas diretamente em src/server.ts (sem alterar routeTree.gen.ts):
 *  - GET  /api/v1/partner/status          -> status público da Partner API (27 idiomas)
 *  - POST /api/v1/partner/channels/list   -> lista pontos QR (merchant_qrcodes) da empresa parceira
 *  - POST /api/v1/partner/channels/create -> cria/provisiona merchant + ponto QR multilíngue real
 *
 * Autenticação Server-to-Server:
 *  Header `X-Partner-Key` validado em tempo constante contra `TOURISTTALK_PARTNER_API_KEY`
 *  (ou `ID_GUARDIAN_CLIENT_SECRET` como segredo compartilhado do ecossistema PagCar).
 */

function getEnvVar(name: string, env?: unknown): string {
  const fromWorker =
    env && typeof env === "object" && typeof (env as Record<string, unknown>)[name] === "string"
      ? String((env as Record<string, unknown>)[name]).trim()
      : "";
  if (fromWorker) return fromWorker;
  return typeof process !== "undefined" && process.env ? String(process.env[name] || "").trim() : "";
}

function timingSafeEq(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function randomCode(prefix = "tt"): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${prefix}-${hex}`;
}

function slugify(raw: string): string {
  return String(raw || "empresa")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "empresa";
}

async function resolveOrCreateMerchant(
  supabaseAdmin: any,
  input: { orgSlug: string; orgName: string; category?: string; ownerEmail?: string },
) {
  const cleanSlug = slugify(input.orgSlug);
  const { data: existing } = await supabaseAdmin
    .from("merchants")
    .select("id, name, slug, category, active, owner_user_id")
    .eq("slug", cleanSlug)
    .maybeSingle();

  if (existing) return existing;

  let ownerUserId: string | null = null;
  if (input.ownerEmail && input.ownerEmail.includes("@")) {
    const cleanEmail = input.ownerEmail.trim().toLowerCase();
    try {
      const { data: createdUser } = await supabaseAdmin.auth.admin.createUser({
        email: cleanEmail,
        email_confirm: true,
      });
      if (createdUser?.user?.id) {
        ownerUserId = createdUser.user.id;
      }
    } catch {}
    if (!ownerUserId) {
      try {
        const { data: listRes } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });
        const found = (listRes?.users || []).find((u: any) => String(u.email || "").toLowerCase() === cleanEmail);
        if (found?.id) ownerUserId = found.id;
      } catch {}
    }
  }

  const { data: created, error } = await supabaseAdmin
    .from("merchants")
    .insert({
      slug: cleanSlug,
      name: String(input.orgName || "Empresa Parceira ID Guardian").trim().slice(0, 100),
      category: String(input.category || "hotelaria").trim().slice(0, 40),
      owner_user_id: ownerUserId,
      active: true,
    })
    .select("id, name, slug, category, active, owner_user_id")
    .single();

  if (error || !created) {
    throw new Error(error?.message || "Falha ao provisionar merchant no TouristTalk.");
  }

  if (ownerUserId) {
    try {
      await supabaseAdmin
        .from("merchant_members")
        .upsert(
          { merchant_id: created.id, user_id: ownerUserId, role: "owner" },
          { onConflict: "merchant_id,user_id" },
        );
    } catch {}
  }

  return created;
}

export async function handleTouristTalkPartnerApiRequest(request: Request, env?: unknown): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/v1/partner/")) return null;

  const expectedKey =
    getEnvVar("TOURISTTALK_PARTNER_API_KEY", env) || getEnvVar("ID_GUARDIAN_CLIENT_SECRET", env);

  if (url.pathname === "/api/v1/partner/status" && request.method === "GET") {
    return Response.json(
      {
        ok: true,
        service: "TouristTalk Partner API v1",
        languagesCount: 27,
        partnerAuthConfigured: Boolean(expectedKey),
        ssoIssuer: "https://id-guardian.abacatedossantos.workers.dev",
      },
      { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" } },
    );
  }

  if (request.method !== "POST") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const providedKey = (request.headers.get("x-partner-key") || "").trim();
  if (!expectedKey || !timingSafeEq(providedKey, expectedKey)) {
    return Response.json({ ok: false, error: "X-Partner-Key inválida ou ausente." }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, any>;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const origin = "https://touristtalk.com.br";

    if (url.pathname === "/api/v1/partner/channels/list") {
      const orgSlug = slugify(String(body.orgSlug || body.orgId || ""));
      if (!orgSlug) {
        return Response.json({ ok: false, error: "orgSlug obrigatório." }, { status: 400 });
      }
      const { data: merchant } = await (supabaseAdmin as any)
        .from("merchants")
        .select("id, name, slug, category, active")
        .eq("slug", orgSlug)
        .maybeSingle();

      if (!merchant) {
        return Response.json({ ok: true, provisioned: false, channels: [] });
      }

      const { data: qrs } = await (supabaseAdmin as any)
        .from("merchant_qrcodes")
        .select("id, public_code, label, headline, subline, active, created_at")
        .eq("merchant_id", merchant.id)
        .order("created_at", { ascending: false })
        .limit(50);

      return Response.json({
        ok: true,
        provisioned: true,
        merchant,
        channels: (Array.isArray(qrs) ? qrs : []).map((q: any) => ({
          id: q.id,
          publicCode: q.public_code,
          label: q.label,
          headline: q.headline,
          subline: q.subline,
          active: q.active,
          qrUrl: `${origin}/q/${encodeURIComponent(q.public_code)}`,
          staffUrl: `${origin}/app`,
          createdAt: q.created_at,
        })),
      });
    }

    if (url.pathname === "/api/v1/partner/channels/create") {
      const orgSlug = String(body.orgSlug || body.orgId || "").trim();
      const orgName = String(body.orgName || "Empresa Parceira").trim();
      const label = String(body.label || "Recepção Multilíngue").trim().slice(0, 80);
      const headline = String(body.headline || `Atendimento em 27 idiomas — ${orgName}`).trim().slice(0, 120);
      const subline = String(
        body.subline || "Escaneie o QR Code, escolha seu idioma e converse sem instalar aplicativo.",
      )
        .trim()
        .slice(0, 180);

      if (!orgSlug) {
        return Response.json({ ok: false, error: "orgSlug obrigatório." }, { status: 400 });
      }

      const merchant = await resolveOrCreateMerchant(supabaseAdmin, {
        orgSlug,
        orgName,
        category: body.category ? String(body.category) : "hotelaria",
        ownerEmail: body.ownerEmail ? String(body.ownerEmail) : undefined,
      });

      const publicCode = randomCode("idg");
      const { data: qr, error: qrErr } = await (supabaseAdmin as any)
        .from("merchant_qrcodes")
        .insert({
          merchant_id: merchant.id,
          public_code: publicCode,
          label,
          headline,
          subline,
          active: true,
        })
        .select("id, public_code, label, headline, subline, active, created_at")
        .single();

      if (qrErr || !qr) {
        return Response.json({ ok: false, error: qrErr?.message || "Erro ao criar ponto QR." }, { status: 500 });
      }

      return Response.json({
        ok: true,
        merchant,
        channel: {
          id: qr.id,
          publicCode: qr.public_code,
          label: qr.label,
          headline: qr.headline,
          subline: qr.subline,
          active: qr.active,
          qrUrl: `${origin}/q/${encodeURIComponent(qr.public_code)}`,
          staffUrl: `${origin}/app`,
          createdAt: qr.created_at,
        },
      });
    }

    return Response.json({ ok: false, error: "Endpoint Partner API não encontrado." }, { status: 404 });
  } catch (err) {
    return Response.json(
      { ok: false, error: err instanceof Error ? err.message : "Erro interno na Partner API TouristTalk." },
      { status: 500 },
    );
  }
}
