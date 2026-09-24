import { describe, expect, test } from "bun:test";
import { decidePaymentMode } from "../../src/lib/billing/payment-mode";
import { FEATURE_FLAG_DEFAULTS } from "../../src/lib/core/flags";

describe("modo controlado de cobrança", () => {
  test("pagamentos desligados bloqueiam tudo", () => {
    expect(decidePaymentMode({ paymentsEnabled: false, realPaymentsEnabled: true, environment: "homologation" }))
      .toEqual({ allowed: false, reason: "payments_disabled" });
  });
  test("homologação liberada sem autorização real", () => {
    expect(decidePaymentMode({ paymentsEnabled: true, realPaymentsEnabled: false, environment: "homologation" }))
      .toEqual({ allowed: true, environment: "homologation" });
  });
  test("produção exige autorização explícita", () => {
    expect(decidePaymentMode({ paymentsEnabled: true, realPaymentsEnabled: false, environment: "production" }))
      .toEqual({ allowed: false, reason: "real_payments_not_authorized" });
    expect(decidePaymentMode({ paymentsEnabled: true, realPaymentsEnabled: true, environment: "production" }))
      .toEqual({ allowed: true, environment: "production" });
  });
  test("pagamento real começa desligado", () => {
    expect(FEATURE_FLAG_DEFAULTS.REAL_PAYMENTS_ENABLED).toBe(false);
  });
});
