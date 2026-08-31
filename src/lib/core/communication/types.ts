/**
 * CORE / Communication — contrato independente de fornecedor.
 * A aplicação fala com o CommunicationService; o CommunicationService fala
 * com um provider (hoje Azure). Trocar/adicionar provedor não deve exigir
 * mudança em componentes ou rotas.
 */

export interface RealtimeCredential {
  /** Token de vida curta. A chave permanente nunca sai do servidor. */
  token: string;
  region: string;
  expiresInSeconds: number;
}

export interface ProviderHealth {
  configured: boolean;
  connection: "ok" | "fail" | "unknown";
  api: string;
  regionMasked: string | null;
  endpointMasked: string | null;
}

export interface CommunicationProvider {
  readonly id: string;
  readonly api: string;
  /** Capacidades declaradas pelo provedor. */
  readonly capabilities: {
    speechRecognition: boolean;
    speechTranslation: boolean;
    textTranslation: boolean;
    speechSynthesis: boolean;
    languageDetection: boolean;
    streaming: boolean;
  };
  isConfigured(): boolean;
  issueRealtimeCredential(): Promise<RealtimeCredential>;
  health(): Promise<ProviderHealth>;
}
