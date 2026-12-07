/**
 * ID Guardian SSO (OIDC Authorization Code + PKCE S256) — Servidor TouristTalk
 *
 * Rotas interceptadas diretamente em src/server.ts (sem alterar routeTree.gen.ts):
 *  - GET  /api/auth/id-guardian/status   -> indica se o SSO está ativo (ID_GUARDIAN_CLIENT_SECRET presente)
 *  - GET  /api/auth/id-guardian/login    -> gera state + nonce + PKCE S256 e redireciona para o ID Guardian
 *  - GET  /api/auth/id-guardian/callback -> valida state, troca code + code_verifier, valida id_token ES256 via JWKS,
 *                                           exige email_verified === true e emite sessão nativa Supabase
 *  - POST /api/auth/id-guardian/logout   -> limpa cookie transitório de SSO
 */

const DEFAULT_ISSUER = "https://id-guardian.abacatedossantos.workers.dev";
const DEFAULT_CLIENT_ID = "idg_app_bc37ce3161d6eca086e5f2e5594e7a2c";
const SSO_COOKIE = "tt_idg_sso";

function getEnvVar(name: string, env?: unknown): string {
  const fromWorkerEnv =
    env && typeof env === "object" && typeof (env as Record<string, unknown>)[name] === "string"
      ? String((env as Record<string, unknown>)[name]).trim()
      : "";
  if (fromWorkerEnv) return fromWorkerEnv;
  const fromProcess = typeof process !== "undefined" && process.env ? String(process.env[name] || "").trim() : "";
  return fromProcess;
}

function getIdGuardianConfig(origin: string, env?: unknown) {
  const issuer = (getEnvVar("ID_GUARDIAN_ISSUER", env) || DEFAULT_ISSUER).replace(/\/+$/, "");
  const clientId = getEnvVar("ID_GUARDIAN_CLIENT_ID", env) || DEFAULT_CLIENT_ID;
  const clientSecret = getEnvVar("ID_GUARDIAN_CLIENT_SECRET", env);
  const jwksUrl = getEnvVar("ID_GUARDIAN_JWKS_URL", env) || `${issuer}/api/v1/oauth/jwks.json`;
  const redirectUri = getEnvVar("ID_GUARDIAN_REDIRECT_URI", env) || `${origin}/api/auth/id-guardian/callback`;
  const enabled = Boolean(clientSecret) && getEnvVar("ID_GUARDIAN_SSO_ENABLED", env) !== "false";
  return { issuer, clientId, clientSecret, jwksUrl, redirectUri, enabled };
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64u: string): Uint8Array {
  const padded = b64u.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64u.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function randomBase64Url(byteLen = 32): string {
  const buf = new Uint8Array(byteLen);
  crypto.getRandomValues(buf);
  return toBase64Url(buf);
}

async function sha256Base64Url(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return toBase64Url(new Uint8Array(digest));
}

async function signCookiePayload(secret: string, payloadB64: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(`tt-idg-sso:${secret}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payloadB64));
  return toBase64Url(new Uint8Array(sig));
}

function timingSafeEq(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function parseCookies(cookieHeader: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

async function verifyIdTokenEs256(
  idToken: string,
  jwksUrl: string,
  expectedIssuer: string,
  expectedClientId: string,
  expectedNonce: string,
): Promise<Record<string, unknown>> {
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("id_token malformado.");
  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(new TextDecoder().decode(fromBase64Url(headerB64))) as { alg?: string; kid?: string };
  if (header.alg !== "ES256") throw new Error(`Algoritmo JWT não suportado: ${header.alg}`);

  const jwksResp = await fetch(jwksUrl, { headers: { Accept: "application/json" } });
  if (!jwksResp.ok) throw new Error(`Falha ao consultar JWKS (${jwksResp.status}).`);
  const jwks = (await jwksResp.json()) as { keys?: Array<JsonWebKey & { kid?: string; alg?: string }> };
  const jwk = (jwks.keys || []).find((k) => !header.kid || k.kid === header.kid);
  if (!jwk) throw new Error("Chave pública JWKS não encontrada para este kid.");

  const pubKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["verify"],
  );

  const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const signature = fromBase64Url(sigB64);
  const valid = await crypto.subtle.verify(
    { name: "ECDSA", hash: "SHA-256" },
    pubKey,
    signature as BufferSource,
    signingInput,
  );
  if (!valid) throw new Error("Assinatura ES256 do id_token inválida.");

  const claims = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64))) as Record<string, unknown>;
  const now = Math.floor(Date.now() / 1000);
  if (String(claims.iss || "").replace(/\/+$/, "") !== expectedIssuer) throw new Error("Issuer inválido.");
  if (claims.aud !== expectedClientId) throw new Error("Audience inválida.");
  if (typeof claims.exp !== "number" || claims.exp < now - 30) throw new Error("id_token expirado.");
  if (expectedNonce && claims.nonce !== expectedNonce) throw new Error("Nonce inválido.");
  return claims;
}

function redirectToAuthError(origin: string, code: string): Response {
  const clearCookie = `${SSO_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
  return new Response(null, {
    status: 302,
    headers: {
      Location: `${origin}/auth?idg_error=${encodeURIComponent(code)}`,
      "Set-Cookie": clearCookie,
      "Cache-Control": "no-store",
    },
  });
}

export async function handleIdGuardianSsoRequest(request: Request, env?: unknown): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/auth/id-guardian/")) return null;

  const cfg = getIdGuardianConfig(url.origin, env);

  if (url.pathname === "/api/auth/id-guardian/status" && request.method === "GET") {
    return Response.json(
      { ok: true, enabled: cfg.enabled, issuer: cfg.issuer },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (url.pathname === "/api/auth/id-guardian/logout" && request.method === "POST") {
    return Response.json(
      { ok: true },
      {
        headers: {
          "Set-Cookie": `${SSO_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
          "Cache-Control": "no-store",
        },
      },
    );
  }

  if (url.pathname === "/api/auth/id-guardian/login" && request.method === "GET") {
    if (!cfg.enabled) {
      return redirectToAuthError(url.origin, "sso_not_configured");
    }
    const nextParam = url.searchParams.get("next") || "/app";
    const safeNext = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/app";
    const state = randomBase64Url(24);
    const nonce = randomBase64Url(24);
    const codeVerifier = randomBase64Url(48);
    const codeChallenge = await sha256Base64Url(codeVerifier);

    const payloadB64 = toBase64Url(
      new TextEncoder().encode(
        JSON.stringify({ state, nonce, codeVerifier, next: safeNext, exp: Date.now() + 10 * 60_000 }),
      ),
    );
    const sig = await signCookiePayload(cfg.clientSecret, payloadB64);
    const secureFlag = url.protocol === "https:" ? "; Secure" : "";
    const cookieVal = `${SSO_COOKIE}=${payloadB64}.${sig}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${secureFlag}`;

    const authUrl = new URL(`${cfg.issuer}/oauth/authorize`);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("client_id", cfg.clientId);
    authUrl.searchParams.set("redirect_uri", cfg.redirectUri);
    authUrl.searchParams.set("scope", "openid profile email identity_level");
    authUrl.searchParams.set("state", state);
    authUrl.searchParams.set("nonce", nonce);
    authUrl.searchParams.set("code_challenge", codeChallenge);
    authUrl.searchParams.set("code_challenge_method", "S256");

    return new Response(null, {
      status: 302,
      headers: {
        Location: authUrl.toString(),
        "Set-Cookie": cookieVal,
        "Cache-Control": "no-store",
      },
    });
  }

  if (url.pathname === "/api/auth/id-guardian/callback" && request.method === "GET") {
    if (!cfg.enabled) return redirectToAuthError(url.origin, "sso_not_configured");

    const code = (url.searchParams.get("code") || "").trim();
    const state = (url.searchParams.get("state") || "").trim();
    if (!code || !state) return redirectToAuthError(url.origin, "missing_code_or_state");

    const cookies = parseCookies(request.headers.get("cookie"));
    const rawCookie = cookies[SSO_COOKIE] || "";
    const [payloadB64, sig] = rawCookie.split(".");
    if (!payloadB64 || !sig) return redirectToAuthError(url.origin, "missing_sso_state");

    const expectedSig = await signCookiePayload(cfg.clientSecret, payloadB64);
    if (!timingSafeEq(sig, expectedSig)) return redirectToAuthError(url.origin, "invalid_sso_signature");

    let saved: { state: string; nonce: string; codeVerifier: string; next: string; exp: number };
    try {
      saved = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64)));
    } catch {
      return redirectToAuthError(url.origin, "corrupted_sso_state");
    }

    if (!timingSafeEq(state, saved.state) || Date.now() > saved.exp) {
      return redirectToAuthError(url.origin, "expired_or_mismatched_state");
    }

    try {
      const tokenResp = await fetch(`${cfg.issuer}/api/v1/oauth/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          grant_type: "authorization_code",
          client_id: cfg.clientId,
          client_secret: cfg.clientSecret,
          code,
          redirect_uri: cfg.redirectUri,
          code_verifier: saved.codeVerifier,
        }),
      });
      const tokenJson = (await tokenResp.json().catch(() => ({}))) as { id_token?: string; error?: string };
      if (!tokenResp.ok || !tokenJson.id_token) {
        return redirectToAuthError(url.origin, "token_exchange_failed");
      }

      const claims = await verifyIdTokenEs256(
        tokenJson.id_token,
        cfg.jwksUrl,
        cfg.issuer,
        cfg.clientId,
        saved.nonce,
      );

      const email = typeof claims.email === "string" ? claims.email.trim().toLowerCase() : "";
      const emailVerified = claims.email_verified === true;
      if (!email || !emailVerified) {
        return redirectToAuthError(url.origin, "email_not_verified");
      }

      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const fullName = typeof claims.name === "string" ? claims.name.trim() : undefined;
      const idgSub = typeof claims.sub === "string" ? claims.sub : undefined;
      const idgLevel = typeof claims.identity_level === "string" ? claims.identity_level : undefined;

      // Garante existência da conta no Supabase Auth (idempotente se já existir)
      await supabaseAdmin.auth.admin
        .createUser({
          email,
          email_confirm: true,
          user_metadata: {
            ...(fullName ? { full_name: fullName } : {}),
            id_guardian_sub: idgSub,
            id_guardian_level: idgLevel,
            id_guardian_verified: Boolean(claims.has_active_id_guardian),
          },
        })
        .catch(() => {});

      const { data: linkData, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
        type: "magiclink",
        email,
      });

      const hashedToken = linkData?.properties?.hashed_token;
      if (linkErr || !hashedToken) {
        return redirectToAuthError(url.origin, "session_link_failed");
      }

      const clearCookie = `${SSO_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
      const dest = new URL(`${url.origin}/auth`);
      dest.searchParams.set("idg_token_hash", hashedToken);
      dest.searchParams.set("next", saved.next || "/app");

      return new Response(null, {
        status: 302,
        headers: {
          Location: dest.toString(),
          "Set-Cookie": clearCookie,
          "Cache-Control": "no-store",
        },
      });
    } catch {
      return redirectToAuthError(url.origin, "oidc_verification_failed");
    }
  }

  return null;
}
