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
  /** Código exigido pelo tradutor Azure (ex.: zh-Hans). */
  targetCode?: string;
}

export const NATIVE_LANGUAGE = "pt-BR";

export const LANGUAGES: LanguageOption[] = [
  { code: "pt-BR", label: "Português", nativeLabel: "Português (Brasil)", flag: "🇧🇷", voice: "pt-BR-FranciscaNeural", targetCode: "pt", enabled: true },
  { code: "en-US", label: "Inglês", nativeLabel: "English", flag: "🇺🇸", voice: "en-US-JennyNeural", targetCode: "en", enabled: true },
  { code: "es-ES", label: "Espanhol", nativeLabel: "Español", flag: "🇪🇸", voice: "es-ES-ElviraNeural", targetCode: "es", enabled: true },
  { code: "fr-FR", label: "Francês", nativeLabel: "Français", flag: "🇫🇷", voice: "fr-FR-DeniseNeural", targetCode: "fr", enabled: true },
  { code: "de-DE", label: "Alemão", nativeLabel: "Deutsch", flag: "🇩🇪", voice: "de-DE-KatjaNeural", targetCode: "de", enabled: true },
  { code: "it-IT", label: "Italiano", nativeLabel: "Italiano", flag: "🇮🇹", voice: "it-IT-ElsaNeural", targetCode: "it", enabled: true },
  { code: "ja-JP", label: "Japonês", nativeLabel: "日本語", flag: "🇯🇵", voice: "ja-JP-NanamiNeural", targetCode: "ja", enabled: true },
  { code: "zh-CN", label: "Chinês (Simplificado)", nativeLabel: "中文（简体）", flag: "🇨🇳", voice: "zh-CN-XiaoxiaoNeural", targetCode: "zh-Hans", enabled: true },
  { code: "zh-TW", label: "Chinês (Tradicional)", nativeLabel: "中文（繁體）", flag: "🇹🇼", voice: "zh-TW-HsiaoChenNeural", targetCode: "zh-Hant", enabled: true },
  { code: "zh-HK", label: "Cantonês", nativeLabel: "粵語", flag: "🇭🇰", voice: "zh-HK-HiuMaanNeural", targetCode: "yue", enabled: true },
  { code: "ko-KR", label: "Coreano", nativeLabel: "한국어", flag: "🇰🇷", voice: "ko-KR-SunHiNeural", targetCode: "ko", enabled: true },
  { code: "th-TH", label: "Tailandês", nativeLabel: "ภาษาไทย", flag: "🇹🇭", voice: "th-TH-PremwadeeNeural", targetCode: "th", enabled: true },
  { code: "vi-VN", label: "Vietnamita", nativeLabel: "Tiếng Việt", flag: "🇻🇳", voice: "vi-VN-HoaiMyNeural", targetCode: "vi", enabled: true },
  { code: "id-ID", label: "Indonésio", nativeLabel: "Bahasa Indonesia", flag: "🇮🇩", voice: "id-ID-GadisNeural", targetCode: "id", enabled: true },
  { code: "hi-IN", label: "Hindi", nativeLabel: "हिन्दी", flag: "🇮🇳", voice: "hi-IN-SwaraNeural", targetCode: "hi", enabled: true },
  { code: "ru-RU", label: "Russo", nativeLabel: "Русский", flag: "🇷🇺", voice: "ru-RU-SvetlanaNeural", targetCode: "ru", enabled: true },
  { code: "uk-UA", label: "Ucraniano", nativeLabel: "Українська", flag: "🇺🇦", voice: "uk-UA-PolinaNeural", targetCode: "uk", enabled: true },
  { code: "pl-PL", label: "Polonês", nativeLabel: "Polski", flag: "🇵🇱", voice: "pl-PL-ZofiaNeural", targetCode: "pl", enabled: true },
  { code: "nl-NL", label: "Holandês", nativeLabel: "Nederlands", flag: "🇳🇱", voice: "nl-NL-ColetteNeural", targetCode: "nl", enabled: true },
  { code: "sv-SE", label: "Sueco", nativeLabel: "Svenska", flag: "🇸🇪", voice: "sv-SE-SofieNeural", targetCode: "sv", enabled: true },
  { code: "el-GR", label: "Grego", nativeLabel: "Ελληνικά", flag: "🇬🇷", voice: "el-GR-AthinaNeural", targetCode: "el", enabled: true },
  { code: "tr-TR", label: "Turco", nativeLabel: "Türkçe", flag: "🇹🇷", voice: "tr-TR-EmelNeural", targetCode: "tr", enabled: true },
  { code: "ar-SA", label: "Árabe", nativeLabel: "العربية", flag: "🇸🇦", voice: "ar-SA-ZariyahNeural", targetCode: "ar", enabled: true },
  { code: "he-IL", label: "Hebraico", nativeLabel: "עברית", flag: "🇮🇱", voice: "he-IL-HilaNeural", targetCode: "he", enabled: true },
  { code: "af-ZA", label: "Africâner", nativeLabel: "Afrikaans", flag: "🇿🇦", voice: "af-ZA-AdriNeural", targetCode: "af", enabled: true },
  { code: "sw-KE", label: "Suaíli", nativeLabel: "Kiswahili", flag: "🇰🇪", voice: "sw-KE-ZuriNeural", targetCode: "sw", enabled: true },
  { code: "zu-ZA", label: "Zulu", nativeLabel: "isiZulu", flag: "🇿🇦", voice: "zu-ZA-ThandoNeural", targetCode: "zu", enabled: true },
];

export const ENABLED_LANGUAGES = LANGUAGES.filter((l) => l.enabled);

export function getLanguage(code: string): LanguageOption {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0]!;
}

/** "en-US" -> "en" (código curto usado pelo serviço de tradução) */
export function shortCode(code: string): string {
  const l = LANGUAGES.find((x) => x.code === code);
  return l?.targetCode ?? code.split("-")[0]!;
}

export const DEFAULT_MAX_SESSION_MINUTES = 10;

/** Módulo de teste: único lugar com trava de idiomas (2 min, só inglês e espanhol). */
export const DEMO_GUEST_LANGUAGES: readonly string[] = ["en-US", "es-ES"];
