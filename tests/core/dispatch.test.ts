import { describe, expect, it } from "vitest";
import { getDispatchTimeouts, rankAttendants, type AttendantRow } from "@/lib/dispatch.server";

const attendant = (overrides: Partial<AttendantRow>): AttendantRow => ({
  id: "profile",
  user_id: "user",
  merchant_id: "merchant-a",
  display_name: "Atendente",
  department: null,
  languages: ["pt-BR"],
  location_ids: ["reception"],
  status: "ONLINE_AVAILABLE",
  available_since: "2026-01-01T10:00:00Z",
  active_sessions: 0,
  last_seen_at: "2026-01-01T10:00:00Z",
  ...overrides,
});

describe("DispatchService — distribuição", () => {
  it("prioriza o ponto, depois menor carga e depois round-robin", () => {
    const ranked = rankAttendants(
      [
        attendant({ user_id: "busy-at-point", active_sessions: 2 }),
        attendant({ user_id: "free-elsewhere", location_ids: ["concierge"], active_sessions: 0 }),
        attendant({
          user_id: "free-at-point",
          active_sessions: 0,
          available_since: "2026-01-01T11:00:00Z",
        }),
      ],
      { locationId: "reception", language: "en-US", exclude: [] },
    );

    expect(ranked.map((a) => a.user_id)).toEqual([
      "free-at-point",
      "busy-at-point",
      "free-elsewhere",
    ]);
  });

  it("exclui quem recusou sem bloquear o próximo atendente", () => {
    const ranked = rankAttendants(
      [attendant({ user_id: "declined" }), attendant({ user_id: "next" })],
      { locationId: "reception", language: "pt-BR", exclude: ["declined"] },
    );
    expect(ranked.map((a) => a.user_id)).toEqual(["next"]);
  });

  it("usa os timeouts administrativos e mantém fallback seguro", async () => {
    const db = {
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: { value: { offer_timeout_seconds: 40 } } }),
          }),
        }),
      }),
    };

    await expect(getDispatchTimeouts(db)).resolves.toEqual({
      queueTimeoutSeconds: 180,
      offerTimeoutSeconds: 40,
      sessionTimeoutMinutes: 15,
      idleTimeoutSeconds: 90,
    });
  });
});
