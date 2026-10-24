/**
 * CORE / Communication / Intérprete de bolso — regras puras (sem rede).
 *
 * Bloco SEPARADO do atendimento por QR: não usa salas, filas nem sessões
 * de conversa. Reutiliza a mesma carteira (consumeSeconds por fala) e o
 * mesmo catálogo de idiomas.
 */
export const POCKET_MAX_AUDIO_MS = 30_000;
export const POCKET_MAX_AUDIO_BYTES = 1_200_000; // ~37 s de WAV 16 kHz mono
export const POCKET_MIN_AUDIO_MS = 400;

/** Cobrança: segundos reais de fala enviada, arredondados para cima. */
export function billableSecondsFor(durationMs: number): number {
  if (!Number.isFinite(durationMs) || durationMs <= 0) return 0;
  return Math.ceil(Math.min(durationMs, POCKET_MAX_AUDIO_MS) / 1000);
}

export interface PocketInterpretation {
  /** A frase parece terminada (entonação/sentido), ou a pessoa ainda vai continuar. */
  complete: boolean;
  /** Idioma em que a pessoa falou: "a" ou "b". */
  speaker: "a" | "b";
  original: string;
  translated: string;
}

/** Lê com segurança a resposta JSON do modelo. Nunca confia em formato livre. */
export function parseInterpretation(raw: string): PocketInterpretation | null {
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const j = JSON.parse(match[0]) as Record<string, unknown>;
    const original = typeof j["original"] === "string" ? j["original"].trim().slice(0, 2000) : "";
    const translated = typeof j["translated"] === "string" ? j["translated"].trim().slice(0, 2000) : "";
    const speaker = j["speaker"] === "b" ? "b" : "a";
    return { complete: j["complete"] !== false, speaker, original, translated };
  } catch {
    return null;
  }
}

export function interpreterPrompt(langA: string, langB: string): string {
  return [
    "You are a live in-person interpreter on a single phone between two people.",
    `Person A speaks ${langA}. Person B speaks ${langB}.`,
    "Listen to the audio. Decide which person spoke (language A or B).",
    "Decide if the utterance is COMPLETE (finished thought, final intonation) or the speaker paused mid-sentence and will continue (hesitation, trailing words like 'and', 'so', 'hum').",
    "Transcribe it exactly, then translate it naturally into the OTHER person's language, preserving meaning, numbers, names and politeness. Do not answer the question, do not add comments.",
    "If there is no intelligible speech, return original and translated as empty strings.",
    'Reply ONLY with JSON: {"speaker":"a"|"b","complete":true|false,"original":"...","translated":"..."}',
  ].join("\n");
}
