import { describe, expect, test } from "bun:test";
import {
  transition,
  TERMINAL_STATES,
  isCallPhase,
  isConversationLive,
} from "@/lib/core/conversation/machine";

describe("máquina de conversa — ciclo feliz", () => {
  test("IDLE → CALLING → ACK → RINGING → ACCEPTED → ACTIVE → ENDED", () => {
    expect(transition("IDLE", "call", "caller")).toEqual({ next: "CALLING" });
    expect(transition("CALLING", "ack", "callee")).toEqual({ next: "ACKNOWLEDGED" });
    expect(transition("ACKNOWLEDGED", "ring", "callee")).toEqual({ next: "RINGING" });
    expect(transition("RINGING", "accept", "callee")).toEqual({ next: "ACCEPTED" });
    expect(transition("ACCEPTED", "activate", "caller")).toEqual({ next: "ACTIVE" });
    expect(transition("ACTIVE", "end", "callee")).toEqual({
      next: "ENDED",
      endReason: "ended_by_callee",
    });
  });
});

describe("máquina de conversa — regras de papel", () => {
  test("só o caller pode iniciar e cancelar", () => {
    expect(transition("IDLE", "call", "callee")).toBeNull();
    expect(transition("CALLING", "cancel", "callee")).toBeNull();
    expect(transition("CALLING", "cancel", "caller")).toEqual({
      next: "CANCELED",
      endReason: "canceled",
    });
  });

  test("só o callee pode ack/ring/accept/reject", () => {
    expect(transition("CALLING", "ack", "caller")).toBeNull();
    expect(transition("CALLING", "ring", "caller")).toBeNull();
    expect(transition("RINGING", "accept", "caller")).toBeNull();
    expect(transition("RINGING", "reject", "caller")).toBeNull();
    expect(transition("RINGING", "reject", "callee")).toEqual({
      next: "REJECTED",
      endReason: "rejected",
    });
  });

  test("timeout/disconnect são do sistema", () => {
    expect(transition("RINGING", "timeout", "caller")).toBeNull();
    expect(transition("ACTIVE", "disconnect", "callee")).toBeNull();
    expect(transition("ACTIVE", "disconnect", "system")).toEqual({ next: "DISCONNECTED" });
    // O motivo final é gravado na saída definitiva.
    expect(transition("DISCONNECTED", "timeout", "system")).toEqual({
      next: "TIMEOUT",
      endReason: "timeout",
    });
  });

  test("estados terminais não transicionam", () => {
    for (const s of TERMINAL_STATES) {
      expect(transition(s, "call", "caller")).toBeNull();
      expect(transition(s, "end", "caller")).toBeNull();
    }
  });

  test("reconexão retoma a conversa (DISCONNECTED → ACTIVE)", () => {
    expect(transition("DISCONNECTED", "reconnect", "caller")).toEqual({ next: "ACTIVE" });
  });

  test("endReason registra o lado que encerrou", () => {
    expect(transition("ACTIVE", "end", "caller")?.endReason).toBe("ended_by_caller");
    expect(transition("ACCEPTED", "end", "callee")?.endReason).toBe("ended_by_callee");
  });
});

describe("máquina de conversa — predicados", () => {
  test("isCallPhase e isConversationLive", () => {
    expect(isCallPhase("CALLING")).toBe(true);
    expect(isCallPhase("ACTIVE")).toBe(false);
    expect(isConversationLive("ACTIVE")).toBe(true);
    expect(isConversationLive("IDLE")).toBe(false);
  });
});
