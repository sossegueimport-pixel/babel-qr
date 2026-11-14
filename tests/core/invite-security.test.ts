import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parseInviteKey } from "../../src/lib/core/invites";

describe("invite capability input", () => {
  it("preserves opaque link tokens and normalizes short codes", () => {
    const token = "a1".repeat(18);
    expect(parseInviteKey(token)).toEqual({ column: "token", value: token });
    expect(parseInviteKey(" tt-abc234 ")).toEqual({ column: "code", value: "TT-ABC234" });
    const uuid = "11111111-1111-4111-8111-111111111111";
    expect(parseInviteKey(uuid)).toEqual({ column: "token", value: uuid });
  });

  it("rejects filter injection, encoding, non-strings and overlong input", () => {
    for (const value of [null, {}, 123, "", "short", "TT-ABC12I", "x, status.eq.pending", "x),or(id.neq.null", "x.eq.y", "%2Cstatus.eq.pending", '"token"', "a".repeat(65)]) {
      expect(parseInviteKey(value)).toBeNull();
    }
  });

  it("both privileged lookups use validated equality, not raw OR syntax", () => {
    const source = readFileSync(new URL("../../src/lib/team.functions.ts", import.meta.url), "utf8");
    expect(source).toContain('.eq(data.key.column, data.key.value)');
    expect(source).toContain('.eq(data.token.column, data.token.value)');
    expect(source).not.toContain('.or(');
    expect(source).toContain('parseInviteKey(data?.key)');
    expect(source).toContain('parseInviteKey(data?.token)');
  });
});