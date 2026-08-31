import { describe, expect, it, vi } from "vitest";
import { AppError, httpStatusFor, toSafeMessage } from "@/lib/core/errors";
import { RATE_LIMITS, SlidingWindowLimiter } from "@/lib/core/rate-limit";
import { CircuitBreaker, withRetry, withTimeout } from "@/lib/core/resilience";

describe("Tratamento de erros", () => {
  it("nunca vaza SQL, caminho interno, stack ou credencial", () => {
    const leaky = [
      new Error("select * from public.merchants where id = 1"),
      new Error("at handler (/src/lib/billing/stripe.server.ts:42)"),
      new Error("Invalid key sk_live_51ABCdef"),
      new Error("whsec_abcdef inválido"),
      new Error("Ocp-Apim-Subscription-Key rejeitada"),
    ];
    for (const err of leaky) {
      const msg = toSafeMessage(err);
      expect(msg).toBe("Algo deu errado. Tente novamente em instantes.");
    }
  });

  it("mantém mensagens amigáveis já seguras", () => {
    expect(toSafeMessage(new AppError("rate_limited"))).toMatch(/Muitas tentativas/);
    expect(toSafeMessage(new Error("Idioma não suportado."))).toBe("Idioma não suportado.");
  });

  it("mapeia códigos para status HTTP corretos", () => {
    expect(httpStatusFor("unauthorized")).toBe(401);
    expect(httpStatusFor("forbidden")).toBe(403);
    expect(httpStatusFor("rate_limited")).toBe(429);
    expect(httpStatusFor("quota_exceeded")).toBe(402);
    expect(httpStatusFor("internal")).toBe(500);
  });
});

describe("Rate limiting central", () => {
  it("bloqueia após o limite e libera após a janela", () => {
    let t = 0;
    const limiter = new SlidingWindowLimiter(() => t);
    const rule = RATE_LIMITS["auth.login"];

    for (let i = 0; i < rule.limit; i++) {
      expect(limiter.check("auth.login", "ip-hash").allowed).toBe(true);
    }
    const blocked = limiter.check("auth.login", "ip-hash");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);

    t += rule.windowMs + 1;
    expect(limiter.check("auth.login", "ip-hash").allowed).toBe(true);
  });

  it("escopos diferentes não interferem (sem bloqueio cruzado entre tenants)", () => {
    const limiter = new SlidingWindowLimiter(() => 0);
    for (let i = 0; i < RATE_LIMITS["qr.create"].limit; i++) limiter.check("qr.create", "org-a");
    expect(limiter.check("qr.create", "org-a").allowed).toBe(false);
    expect(limiter.check("qr.create", "org-b").allowed).toBe(true);
  });

  it("ações distintas têm buckets distintos", () => {
    const limiter = new SlidingWindowLimiter(() => 0);
    for (let i = 0; i < RATE_LIMITS["demo.create"].limit; i++) limiter.check("demo.create", "x");
    expect(limiter.check("demo.create", "x").allowed).toBe(false);
    expect(limiter.check("session.create", "x").allowed).toBe(true);
  });
});

describe("Resiliência de provedores", () => {
  it("timeout aborta a chamada pendurada", async () => {
    await expect(
      withTimeout(
        (signal) =>
          new Promise((_resolve, reject) => {
            signal.addEventListener("abort", () => reject(new Error("aborted")));
          }),
        10,
      ),
    ).rejects.toThrow("aborted");
  });

  it("retry tenta novamente e depois desiste", async () => {
    const sleep = vi.fn(async () => {});
    let calls = 0;
    const ok = await withRetry(
      async () => {
        calls++;
        if (calls < 2) throw new Error("temporário");
        return "ok";
      },
      { attempts: 3, sleep },
    );
    expect(ok).toBe("ok");
    expect(calls).toBe(2);

    await expect(
      withRetry(async () => Promise.reject(new Error("sempre falha")), { attempts: 2, sleep }),
    ).rejects.toThrow("sempre falha");
  });

  it("circuit breaker abre e entra em half-open após o cooldown", () => {
    let t = 0;
    const breaker = new CircuitBreaker({ failureThreshold: 3, cooldownMs: 1000, now: () => t });
    expect(breaker.canRequest()).toBe(true);
    breaker.recordFailure();
    breaker.recordFailure();
    breaker.recordFailure();
    expect(breaker.state).toBe("open");
    expect(breaker.canRequest()).toBe(false);
    t += 1001;
    expect(breaker.state).toBe("half_open");
    breaker.recordSuccess();
    expect(breaker.state).toBe("closed");
  });
});
