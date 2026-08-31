import { azureProvider } from "./azure.server";
import type { CommunicationProvider, ProviderHealth, RealtimeCredential } from "./types";
import { CircuitBreaker } from "../resilience";
import { AppError } from "../errors";
import { logEvent } from "../../logging";

const provider: CommunicationProvider = azureProvider;
const breaker = new CircuitBreaker({ failureThreshold: 5, cooldownMs: 30_000 });

/**
 * CommunicationService — ponto único de acesso a fala/tradução.
 * Nenhum componente, rota ou módulo de segmento fala com o Azure direto.
 */
export const CommunicationService = {
  providerId: provider.id,
  capabilities: provider.capabilities,

  isConfigured() {
    return provider.isConfigured();
  },

  /** Credencial temporária para o navegador. Protegida por circuit breaker. */
  async issueRealtimeCredential(): Promise<RealtimeCredential> {
    if (!breaker.canRequest()) {
      logEvent("AZURE_ERROR", { reason: "circuit_open", provider: provider.id });
      throw new AppError("provider_unavailable");
    }
    try {
      const credential = await provider.issueRealtimeCredential();
      breaker.recordSuccess();
      return credential;
    } catch (err) {
      breaker.recordFailure();
      logEvent("AZURE_ERROR", { reason: "credential_failed", provider: provider.id });
      void err;
      throw new AppError("provider_unavailable");
    }
  },

  async health(): Promise<ProviderHealth> {
    return provider.health();
  },
};
