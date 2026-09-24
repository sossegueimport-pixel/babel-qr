import { describe, expect, test } from "bun:test";
import {
  utteranceTransition as t,
  isLocalOnly,
  contiguousWatermark,
  billableSecondsForAudio,
  PlaybackQueue,
} from "@/lib/core/conversation/utterance-machine";

describe("utterance — ciclo do remetente", () => {
  test("gravar → parar → enviar → ACK → traduzir", () => {
    expect(t("RECORDING", "stop")).toBe("RECORDED");
    expect(t("RECORDED", "send")).toBe("SENDING");
    expect(t("SENDING", "ack")).toBe("SENT");
    expect(t("SENT", "process")).toBe("PROCESSING");
    expect(t("PROCESSING", "translated")).toBe("TRANSLATED");
  });
  test("tradução nunca começa antes do ACK do servidor", () => {
    expect(t("RECORDED", "process")).toBeNull();
    expect(t("SENDING", "process")).toBeNull();
    expect(t("RECORDING", "process")).toBeNull();
  });
  test("apagar só antes de enviar; gravação é local", () => {
    expect(t("RECORDED", "discard")).toBe("DISCARDED");
    expect(t("SENT", "discard")).toBeNull();
    expect(isLocalOnly("RECORDED")).toBe(true);
    expect(isLocalOnly("SENT")).toBe(false);
  });
  test("falha de envio permite retry com o mesmo id", () => {
    expect(t("SENDING", "send_error")).toBe("SEND_FAILED");
    expect(t("SEND_FAILED", "retry")).toBe("SENDING");
  });
});

describe("utterance — receptor", () => {
  test("READY → QUEUED → PLAYING → PLAYED", () => {
    expect(t("READY", "enqueue")).toBe("QUEUED");
    expect(t("QUEUED", "play")).toBe("PLAYING");
    expect(t("PLAYING", "played")).toBe("PLAYED");
    expect(t("QUEUED", "played")).toBeNull();
  });
});

describe("fila de reprodução — nunca sobrepõe", () => {
  test("A1, A2, A3 tocam um por vez, em ordem", () => {
    const played: string[] = [];
    let concurrent = 0;
    let maxConcurrent = 0;
    const q = new PlaybackQueue<{ id: string }>((i) => {
      played.push(i.id);
      concurrent++;
      maxConcurrent = Math.max(maxConcurrent, concurrent);
    });
    const finish = (id: string) => {
      concurrent--;
      q.finished(id);
    };
    q.enqueue({ id: "A1" });
    q.enqueue({ id: "A2" });
    q.enqueue({ id: "A3" });
    expect(q.current?.id).toBe("A1");
    expect(q.pending.map((p) => p.id)).toEqual(["A2", "A3"]);
    finish("A1");
    expect(q.current?.id).toBe("A2");
    finish("A2");
    finish("A3");
    expect(played).toEqual(["A1", "A2", "A3"]);
    expect(maxConcurrent).toBe(1);
  });
  test("duplicata não entra duas vezes", () => {
    const played: string[] = [];
    const q = new PlaybackQueue<{ id: string }>((i) => played.push(i.id));
    q.enqueue({ id: "A1" });
    q.enqueue({ id: "A1" });
    q.finished("A1");
    q.enqueue({ id: "A1" });
    expect(played).toEqual(["A1"]);
  });
  test("terminar item errado não avança", () => {
    const q = new PlaybackQueue<{ id: string }>(() => undefined);
    q.enqueue({ id: "A1" });
    q.enqueue({ id: "A2" });
    q.finished("A2");
    expect(q.current?.id).toBe("A1");
  });
  test("gravando segura a fila; autoplay bloqueado não perde item", () => {
    const played: string[] = [];
    const q = new PlaybackQueue<{ id: string }>((i) => played.push(i.id));
    q.hold(true);
    q.enqueue({ id: "B1" });
    expect(played).toEqual([]);
    q.hold(false);
    expect(q.current?.id).toBe("B1");
    q.requeueFront("B1");
    expect(q.current).toBeNull();
    expect(q.isDone("B1")).toBe(false);
    q.resume();
    expect(played).toEqual(["B1", "B1"]);
  });
});

describe("marca d'água contígua", () => {
  const at = new Date().toISOString();
  test("fala em tradução segura a ordem", () => {
    expect(
      contiguousWatermark(0, [
        { seq: 1, status: "SENT", confirmedAt: at },
        { seq: 2, status: "TRANSLATED", confirmedAt: at },
      ]),
    ).toBe(0);
    expect(
      contiguousWatermark(0, [
        { seq: 1, status: "TRANSLATED", confirmedAt: at },
        { seq: 2, status: "TRANSLATION_FAILED", confirmedAt: at },
        { seq: 3, status: "SENT", confirmedAt: at },
      ]),
    ).toBe(2);
  });
  test("fala presa não trava a conversa para sempre", () => {
    const old = new Date(Date.now() - 120_000).toISOString();
    expect(contiguousWatermark(0, [{ seq: 1, status: "SENT", confirmedAt: old }])).toBe(1);
  });
});

describe("consumo = uso do provedor", () => {
  test("segundos de áudio enviado, arredondados", () => {
    expect(billableSecondsForAudio(0)).toBe(0);
    expect(billableSecondsForAudio(1)).toBe(1);
    expect(billableSecondsForAudio(7200)).toBe(8);
    expect(billableSecondsForAudio(999_999)).toBe(120);
  });
});
