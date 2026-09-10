import { describe, expect, test } from "bun:test";
import {
  transition,
  TERMINAL_STATES,
  isCallPhase,
  isSearching,
  hasDestination,
  isConversationLive,
  isServerOnlyAction,
} from "@/lib/core/conversation/machine";

describe("máquina de conversa — ciclo feliz", () => {
  test("IDLE → SEARCHING → DESTINATION_FOUND → RINGING → ACK → ACCEPTED → ACTIVE → ENDED", () => {
    expect(transition("IDLE", "call", "caller")).toEqual({ next: "SEARCHING" });
    expect(transition("SEARCHING", "destination_found", "system")).toEqual({
      next: "DESTINATION_FOUND",
    });
    expect(transition("DESTINATION_FOUND", "ring", "system")).toEqual({ next: "RINGING" });
    expect(transition("RINGING", "ack", "callee")).toEqual({ next: "ACKNOWLEDGED" });
    expect(transition("ACKNOWLEDGED", "accept", "callee")).toEqual({ next: "ACCEPTED" });
    expect(transition("ACCEPTED", "activate", "caller")).toEqual({ next: "ACTIVE" });
    expect(transition("ACTIVE", "end", "callee")).toEqual({
      next: "ENDED",
      endReason: "ended_by_callee",
    });
  });

  test("pedir atendimento nunca chama ninguém diretamente", () => {
    // Não existe transição de IDLE para um estado de chamada.
    expect(transition("IDLE", "call", "caller")?.next).toBe("SEARCHING");
    expect(transition("IDLE", "ring", "system")).toBeNull();
    expect(transition("IDLE", "destination_found", "system")).toBeNull();
  });

  test("sem destinatário a busca volta a IDLE, sem encerrar nada", () => {
    expect(transition("SEARCHING", "no_destination", "system")).toEqual({ next: "IDLE" });
  });
});

describe("máquina de conversa — regras de papel", () => {
  test("só o caller pode iniciar e cancelar", () => {
    expect(transition("IDLE", "call", "callee")).toBeNull();
    expect(transition("SEARCHING", "cancel", "callee")).toBeNull();
    expect(transition("SEARCHING", "cancel", "caller")).toEqual({
      next: "CANCELED",
      endReason: "canceled",
    });
  });

  test("eleição e ring são exclusivos do servidor", () => {
    expect(transition("SEARCHING", "destination_found", "caller")).toBeNull();
    expect(transition("SEARCHING", "destination_found", "callee")).toBeNull();
    expect(transition("DESTINATION_FOUND", "ring", "caller")).toBeNull();
    expect(isServerOnlyAction("destination_found")).toBe(true);
    expect(isServerOnlyAction("ring")).toBe(true);
    expect(isServerOnlyAction("accept")).toBe(false);
  });

  test("só o callee pode ack/accept/reject", () => {
    expect(transition("RINGING", "ack", "caller")).toBeNull();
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
  test("isCallPhase cobre busca e chamada", () => {
    expect(isCallPhase("SEARCHING")).toBe(true);
    expect(isCallPhase("DESTINATION_FOUND")).toBe(true);
    expect(isCallPhase("RINGING")).toBe(true);
    expect(isCallPhase("ACTIVE")).toBe(false);
    expect(isCallPhase("IDLE")).toBe(false);
  });

  test("buscar não é ter destinatário", () => {
    expect(isSearching("SEARCHING")).toBe(true);
    expect(hasDestination("SEARCHING")).toBe(false);
    expect(hasDestination("RINGING")).toBe(true);
  });

  test("isConversationLive", () => {
    expect(isConversationLive("ACTIVE")).toBe(true);
    expect(isConversationLive("IDLE")).toBe(false);
    expect(isConversationLive("SEARCHING")).toBe(false);
  });
});
