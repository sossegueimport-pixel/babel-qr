import type { CommunicationProvider, ProviderHealth, RealtimeCredential } from "./types";
import { withRetry, withTimeout } from "../resilience";
import { AppError } from "../errors";

/** Provedor Azure Speech (Live Interpreter / Speech Translation). Server-only. */
export const azureProvider: CommunicationProvider = {
  id: "azure",
  api: "Live Interpreter (Speech Translation)",
  capabilities: {
    speechRecognition: true,
    speechTranslation: true,
    textTranslation: true,
    speechSynthesis: true,
    languageDetection: true,
    streaming: true,
  },

  isConfigured() {
    return Boolean(process.env["AZURE_SPEECH_KEY"] && process.env["AZURE_SPEECH_REGION"]);
  },

  async issueRealtimeCredential(): Promise<RealtimeCredential> {
    const key = process.env["AZURE_SPEECH_KEY"];
    const region = process.env["AZURE_SPEECH_REGION"];
    if (!key || !region) throw new AppError("provider_unavailable");

    const token = await withRetry(
      () =>
        withTimeout(async (signal) => {
          const res = await fetch(
            `https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`,
            {
              method: "POST",
              headers: { "Ocp-Apim-Subscription-Key": key, "Content-Length": "0" },
              signal,
            },
          );
          if (!res.ok) throw new AppError("provider_unavailable");
          return res.text();
        }, 8_000),
      { attempts: 2, baseDelayMs: 250 },
    );

    return { token, region, expiresInSeconds: 540 };
  },

  async health(): Promise<ProviderHealth> {
    const key = process.env["AZURE_SPEECH_KEY"];
    const region = process.env["AZURE_SPEECH_REGION"];
    const endpoint = process.env["AZURE_SPEECH_ENDPOINT"];
    const configured = Boolean(key && region);
    let connection: ProviderHealth["connection"] = "unknown";

    if (configured) {
      try {
        const res = await withTimeout(
          (signal) =>
            fetch(`https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, {
              method: "POST",
              headers: { "Ocp-Apim-Subscription-Key": key!, "Content-Length": "0" },
              signal,
            }),
          8_000,
        );
        connection = res.ok ? "ok" : "fail";
      } catch {
        connection = "fail";
      }
    }

    const mask = (v?: string) =>
      v ? `${v.slice(0, 2)}${"*".repeat(Math.max(3, v.length - 2))}` : null;

    return {
      configured,
      connection,
      api: azureProvider.api,
      regionMasked: mask(region),
      endpointMasked: endpoint ? "*****" : null,
    };
  },
};
