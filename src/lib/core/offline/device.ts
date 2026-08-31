/**
 * CORE / Offline / DeviceBinding — identificador local do aparelho.
 * Não é identidade de usuário e não contém dado pessoal: é um id aleatório
 * guardado no próprio aparelho, usado apenas para vincular a licença offline.
 */
const STORAGE_KEY = "tt.device.id";

export function getDeviceId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const existing = window.localStorage.getItem(STORAGE_KEY);
    if (existing) return existing;
    const id = crypto.randomUUID();
    window.localStorage.setItem(STORAGE_KEY, id);
    return id;
  } catch {
    return null;
  }
}
