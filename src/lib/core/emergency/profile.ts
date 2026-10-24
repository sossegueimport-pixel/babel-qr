/**
 * CORE / EmergencyProfile — ficha médica e contato de emergência do turista.
 *
 * Regras (privacidade por padrão):
 * - Ficha nasce DESATIVADA; só o dono liga/desliga.
 * - A página pública usa um token aleatório (nunca o id do usuário).
 * - Desativada => a página pública não revela nada, nem que a ficha existe.
 * - Ler a ficha não consome minutos (dado estático, sem tradução por voz).
 */
export const EMERGENCY_FIELDS = [
  "full_name",
  "blood_type",
  "allergies",
  "conditions",
  "medications",
  "contact_name",
  "contact_phone",
  "notes",
] as const;
export type EmergencyField = (typeof EMERGENCY_FIELDS)[number];

export const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

export const FIELD_MAX: Record<EmergencyField, number> = {
  full_name: 120,
  blood_type: 3,
  allergies: 600,
  conditions: 600,
  medications: 600,
  contact_name: 120,
  contact_phone: 32,
  notes: 600,
};

export interface EmergencyInput {
  enabled: boolean;
  native_language: string;
  values: Partial<Record<EmergencyField, string | null>>;
}

export type EmergencyRecord = { enabled: boolean; native_language: string } & Record<EmergencyField, string | null>;

/** Limpa entrada: corta tamanho, remove controles, valida tipo sanguíneo e telefone. */
export function sanitizeEmergencyInput(input: EmergencyInput): EmergencyRecord {
  const out = { enabled: input.enabled === true, native_language: cleanLang(input.native_language) } as EmergencyRecord;
  for (const f of EMERGENCY_FIELDS) {
    const raw = input.values?.[f];
    let v = typeof raw === "string" ? raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim() : "";
    v = v.slice(0, FIELD_MAX[f]);
    if (f === "blood_type" && v && !(BLOOD_TYPES as readonly string[]).includes(v)) v = "";
    if (f === "contact_phone" && v && !/^\+?[0-9 ()-]{6,32}$/.test(v)) v = "";
    out[f] = v || null;
  }
  return out;
}

function cleanLang(l: string): string {
  return /^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(l ?? "") ? l : "pt-BR";
}

/** Projeção pública: null quando desativada (nada vaza). */
export function toPublicEmergency(row: EmergencyRecord | null) {
  if (!row || row.enabled !== true) return null;
  const pub: Partial<EmergencyRecord> = { native_language: row.native_language };
  for (const f of EMERGENCY_FIELDS) pub[f] = row[f] ?? null;
  return pub as Omit<EmergencyRecord, "enabled">;
}

export function isValidEmergencyToken(t: unknown): t is string {
  return typeof t === "string" && /^[a-f0-9]{36}$/.test(t);
}
