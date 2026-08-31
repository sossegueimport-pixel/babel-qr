/**
 * CORE / Translation — contrato independente de motor.
 * Hoje o motor online é o Azure. O slot offline existe, mas NENHUM motor
 * offline está fixado: a escolha depende de licença comercial, tamanho,
 * qualidade e suporte a Android/iOS/PWA (ver docs/ARQUITETURA-OFFLINE.md).
 */

export type TranslationMode = "online" | "offline";

export interface TranslationRequest {
  text: string;
  fromLanguage: string;
  toLanguage: string;
}

export interface TranslationResult {
  translated: string;
  fromLanguage: string;
  toLanguage: string;
  mode: TranslationMode;
  providerId: string;
}

export interface TranslationCapabilities {
  speechToText: boolean;
  textTranslation: boolean;
  textToSpeech: boolean;
  streaming: boolean;
  requiresInternet: boolean;
}

export interface TranslationProvider {
  readonly id: string;
  readonly mode: TranslationMode;
  readonly capabilities: TranslationCapabilities;
  /** Pares de idiomas suportados agora neste aparelho ("*" = todos). */
  supportedPairs(): Promise<string[]>;
  isReady(): Promise<boolean>;
  translate(req: TranslationRequest): Promise<TranslationResult>;
}

/** Motor offline: mesma interface, mais o ciclo de vida dos pacotes. */
export interface OfflineTranslationProvider extends TranslationProvider {
  readonly mode: "offline";
  /** Pacotes instalados neste aparelho. */
  installedPacks(): Promise<string[]>;
  /** Instala um pacote já baixado, verificado e autorizado. */
  installPack(languagePair: string, bytes: ArrayBuffer): Promise<void>;
  removePack(languagePair: string): Promise<void>;
}
