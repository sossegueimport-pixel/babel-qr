---
name: touristtalk-auditoria-seguranca
description: Executa varredura de segurança no código do TouristTalk (segredos vazados, RLS, XSS, OIDC/PKCE, exposição de rotas privadas e validação de headers de indexação).
---

# Skill: TouristTalk — Auditoria Contínua de Segurança

## Quando usar
- Antes de publicar qualquer mudança em autenticação, pagamentos, QR Codes, rotas de servidor (`src/server.ts`) ou migrações SQL.
- Quando o usuário solicitar uma varredura geral de segurança no repositório.

## Checklist de Varredura
1. **Zero segredos hardcoded no código-fonte (`src/`):**
   - Buscar padrões de chaves (`sk_live_`, `re_`, `idg_sec_`, `SUPABASE_SERVICE_ROLE_KEY` com valor literal) e garantir que nenhum segredo use prefixo `VITE_`.
2. **Isolamento de banco (Supabase RLS):**
   - Conferir em `supabase/migrations/*.sql` que toda tabela nova tenha `ENABLE ROW LEVEL SECURITY` e políticas restritivas explícitas.
   - Nunca modificar migrações antigas já aplicadas; sempre criar migração aditiva.
3. **Proteção XSS / SSR:**
   - Auditar ocorrências de `dangerouslySetInnerHTML`, `eval(`, `new Function(` garantindo que nunca recebam input de usuário ou query string.
4. **Blindagem de rotas privadas e SSO:**
   - Garantir `noindex, nofollow` em `/auth`, `/app`, `/q/*`, `/sos/*`, `/convite/*`, `/demo/*`.
   - Em `src/lib/auth/id-guardian-sso.server.ts`: confirmar cookie `HttpOnly; SameSite=Lax`, verificação de assinatura HMAC do `state`, validação PKCE `S256`, validação `ES256` contra JWKS do ID Guardian e exigência estrita de `email_verified === true`.
5. **Regra de ouro:**
   - Nunca editar `src/routeTree.gen.ts` manualmente.
   - Nunca expor credenciais reais em logs, commits ou respostas ao cliente.
