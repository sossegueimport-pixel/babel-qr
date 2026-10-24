/**
 * CORE / Communication / Intérprete de bolso (servidor).
 * Fala com o Lovable AI Gateway (Google Gemini). A chave nunca sai do servidor.
 */
import { AppError } from "../errors";
import { interpreterPrompt, parseInterpretation, type PocketInterpretation } from "./pocket";

const GATEWAY = "https://ai.gateway.lovable.dev/v1";
const UNDERSTAND_MODEL = "google/gemini-3.8-flash";
const SPEECH_MODEL = "google/gemini-3.1-flash-tts-preview";
const VOICE = "Kore";

function apiKey(): string {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) throw new AppError("provider_unavailable");
  return key;
}

function statusError(status: number): AppError {
  if (status === 429) return new AppError("rate_limited");
  if (status === 402 || status === 403) return new AppError("provider_unavailable", "Intérprete temporariamente indisponível.");
  return new AppError("provider_unavailable");
}

/** Entende a fala (quem falou, se terminou) e traduz. Streaming lido no servidor. */
export async function interpretClip(
  wavBase64: string,
  langA: string,
  langB: string,
): Promise<PocketInterpretation> {
  const res = await fetch(`${GATEWAY}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey()}`,
      "Content-Type": "application/json",
      "X-Lovable-AIG-SDK": "fetch",
    },
    body: JSON.stringify({
      model: UNDERSTAND_MODEL,
      stream: true,
      messages: [
        { role: "system", content: interpreterPrompt(langA, langB) },
        {
          role: "user",
          content: [{ type: "input_audio", input_audio: { data: wavBase64, format: "wav" } }],
        },
      ],
    }),
  });
  if (!res.ok || !res.body) {
    console.warn("[pocket] understand failed", res.status, (await res.text().catch(() => "")).slice(0, 200));
    throw statusError(res.status);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice(5).trim();
      if (payload === "[DONE]") continue;
      try {
        const j = JSON.parse(payload);
        text += j.choices?.[0]?.delta?.content ?? "";
      } catch {
        /* quadro parcial */
      }
    }
  }
  const parsed = parseInterpretation(text);
  if (!parsed) throw new AppError("provider_unavailable");
  return parsed;
}

/** Voz da tradução (WAV completo, base64). */
export async function synthesize(text: string): Promise<string | null> {
  if (!text) return null;
  const res = await fetch(`${GATEWAY}/audio/speech`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey()}`, "Content-Type": "application/json", "X-Lovable-AIG-SDK": "fetch" },
    body: JSON.stringify({
      model: SPEECH_MODEL,
      contents: [{ role: "user", parts: [{ text }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } },
      },
      stream_format: "audio",
    }),
  });
  if (!res.ok) {
    console.warn("[pocket] speech failed", res.status);
    return null; // texto continua na tela
  }
  const bytes = new Uint8Array(await res.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
