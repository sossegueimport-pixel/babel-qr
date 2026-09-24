import { describe, expect, it } from "bun:test";
import { FEATURE_FLAG_DEFAULTS, resolveFlags } from "@/lib/core/flags";

describe("flags de monetização", () => {
  it("pagamento real nasce desligado", () => {
    expect(FEATURE_FLAG_DEFAULTS.PAYMENTS_ENABLED).toBe(false);
    expect(FEATURE_FLAG_DEFAULTS.REFERRALS_ENABLED).toBe(false);
  });

  it("mantém o padrão desligado quando a configuração não diz nada", () => {
    expect(resolveFlags({}).PAYMENTS_ENABLED).toBe(false);
    expect(resolveFlags({ PAYMENTS_ENABLED: "true" }).PAYMENTS_ENABLED).toBe(false);
    expect(resolveFlags({ PAYMENTS_ENABLED: true }).PAYMENTS_ENABLED).toBe(true);
  });
});
