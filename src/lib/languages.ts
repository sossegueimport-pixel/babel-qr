// Configuração central de idiomas. Alterar somente aqui.
export type LanguageCode = string;

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  flag: string;
  voice: string;
  /** Habilitado nesta fase do MVP */
  enabled: boolean;
}

export const NATIVE_LANGUAGE = "pt-BR";

export const LANGUAGES: LanguageOption[] = [
  {
    code: "pt-BR",
    label: "Português",
    nativeLabel: "Português (Brasil)",
    flag: "🇧🇷",
    voice: "pt-BR-FranciscaNeural",
    enabled: true,
  },
  {
    code: "en-US",
    label: "Inglês",
    nativeLabel: "English",
    flag: "🇺🇸",
    voice: "en-US-JennyNeural",
    enabled: true,
  },
  {
    code: "es-ES",
    label: "Espanhol",
    nativeLabel: "Español",
    flag: "🇪🇸",
    voice: "es-ES-ElviraNeural",
    enabled: true,
  },
  {
    code: "fr-FR",
    label: "Francês",
    nativeLabel: "Français",
    flag: "🇫🇷",
    voice: "fr-FR-DeniseNeural",
    enabled: false,
  },
  {
    code: "de-DE",
    label: "Alemão",
    nativeLabel: "Deutsch",
    flag: "🇩🇪",
    voice: "de-DE-KatjaNeural",
    enabled: false,
  },
  {
    code: "it-IT",
    label: "Italiano",
    nativeLabel: "Italiano",
    flag: "🇮🇹",
    voice: "it-IT-ElsaNeural",
    enabled: false,
  },
  {
    code: "ja-JP",
    label: "Japonês",
    nativeLabel: "日本語",
    flag: "🇯🇵",
    voice: "ja-JP-NanamiNeural",
    enabled: false,
  },
];

export const ENABLED_LANGUAGES = LANGUAGES.filter((l) => l.enabled);

export function getLanguage(code: string): LanguageOption {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0]!;
}

/** "en-US" -> "en" (código curto usado pelo serviço de tradução) */
export function shortCode(code: string): string {
  return code.split("-")[0]!;
}

export const DEFAULT_MAX_SESSION_MINUTES = 10;
