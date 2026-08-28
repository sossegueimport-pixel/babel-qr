export type SessionStatus = "active" | "ended" | "timeout" | "error";

export interface PublicMerchant {
  id: string;
  name: string;
  slug: string;
  category: string;
  nativeLanguage: string;
  availableLanguages: string[];
}

export interface SessionInfo {
  sessionId: string;
  publicRoomId: string;
  merchantId: string | null;
  sourceLanguage: string;
  targetLanguage: string;
  status: SessionStatus;
  maxSessionMinutes: number;
}

export type ConnectionState =
  | "idle"
  | "requesting-mic"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "ended"
  | "error";

export interface TranscriptLine {
  id: string;
  fromLanguage: string;
  toLanguage: string;
  original: string;
  translated: string;
}
