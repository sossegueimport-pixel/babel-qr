---
name: touristtalk-id-guardian-sso
description: Mantém, valida e diagnostica a integração oficial de login único (SSO) entre o TouristTalk e o ID Guardian via OIDC Authorization Code + PKCE S256.
---

# Skill: TouristTalk — Integração Oficial ID Guardian SSO (OIDC + PKCE)

## Parâmetros Oficiais de Produção
- **Issuer:** `https://id-guardian.abacatedossantos.workers.dev`
- **Discovery:** `https://id-guardian.abacatedossantos.workers.dev/.well-known/openid-configuration`
- **JWKS (ES256):** `https://id-guardian.abacatedossantos.workers.dev/api/v1/oauth/jwks.json`
- **Client ID:** `idg_app_bc37ce3161d6eca086e5f2e5594e7a2c`
- **Secret obrigatório no servidor (Lovable Secrets):** `ID_GUARDIAN_CLIENT_SECRET` (nunca expor com `VITE_`)
- **Callback produção:** `https://touristtalk.com.br/api/auth/id-guardian/callback`

## Arquitetura Implementada
- `src/lib/auth/id-guardian-sso.server.ts`: gerencia `/api/auth/id-guardian/{status,login,callback,logout}` com PKCE `S256`, `state`, `nonce`, validação `ES256` via JWKS e emissão de sessão nativa Supabase Auth.
- `src/server.ts`: intercepta `/api/auth/id-guardian/*` antes do TanStack Start (zero alteração em `routeTree.gen.ts`).
- `src/routes/auth.tsx`: consulta `/api/auth/id-guardian/status` e exibe o botão **🛡️ Continuar com ID Guardian** somente quando `ID_GUARDIAN_CLIENT_SECRET` está ativo.

## Validação ao Vivo
1. Testar `GET https://id-guardian.abacatedossantos.workers.dev/.well-known/openid-configuration` e confirmar `code_challenge_methods_supported: ["S256"]`.
2. Testar `GET https://touristtalk.com.br/api/auth/id-guardian/status` e confirmar `{ ok: true, enabled: true }` após cadastrar `ID_GUARDIAN_CLIENT_SECRET` no Lovable.
3. Em caso de erro no callback (`?idg_error=...`), conferir se a URL atual está na allowlist `redirect_uris` do cliente `idg_app_bc37ce3161d6eca086e5f2e5594e7a2c` no banco do ID Guardian (`qrwlhahlujqmqcoduocd`).
