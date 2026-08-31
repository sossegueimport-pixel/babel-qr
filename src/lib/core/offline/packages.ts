/**
 * CORE / Offline / LanguagePack — catálogo e instalação segura.
 *
 * O servidor da aplicação AUTORIZA e CATALOGA. Os binários pesados ficam em
 * object storage/CDN — nunca no repositório e nunca servidos pelo app server.
 *
 * Um pacote pode conter STT + tradução + TTS, dependendo do motor escolhido.
 * Nenhum motor está fixado ainda (ver docs/ARQUITETURA-OFFLINE.md).
 */

export type PackStatus = "active" | "deprecated" | "revoked";
export type PackPlatform = "android" | "ios" | "web" | "desktop";
export type PackComponent = "stt" | "translation" | "tts";

export interface OfflinePackManifest {
  languagePair: string; // "pt-BR:en-US"
  version: string;
  provider: string;
  platform: PackPlatform;
  architecture: string | null;
  sizeBytes: number;
  minimumAppVersion: string;
  components: PackComponent[];
  /** SHA-256 em hex do arquivo baixado. */
  checksum: string;
  /** Assinatura do manifesto (base64url), verificada com a chave do backend. */
  signature: string;
  downloadUrl: string;
  releaseDate: string;
  status: PackStatus;
}

export type InstallFailure =
  | "revoked"
  | "incompatible_platform"
  | "app_too_old"
  | "checksum_mismatch"
  | "bad_signature";

export type InstallCheck = { ok: true } | { ok: false; reason: InstallFailure };

function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split(".").map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d > 0 ? 1 : -1;
  }
  return 0;
}

export async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export interface InstallContext {
  platform: PackPlatform;
  appVersion: string;
  revokedVersions?: readonly string[];
  /** Verificador de assinatura do manifesto (injetado; usa a chave pública). */
  verifySignature: (manifest: OfflinePackManifest) => Promise<boolean>;
}

/**
 * Download → HTTPS → checksum → assinatura → compatibilidade → instalar.
 * Qualquer falha ABORTA a instalação e a versão anterior continua funcionando.
 */
export async function checkPackBeforeInstall(
  manifest: OfflinePackManifest,
  bytes: ArrayBuffer,
  ctx: InstallContext,
): Promise<InstallCheck> {
  if (manifest.status === "revoked" || ctx.revokedVersions?.includes(manifest.version)) {
    return { ok: false, reason: "revoked" };
  }
  if (manifest.platform !== ctx.platform) return { ok: false, reason: "incompatible_platform" };
  if (compareVersions(ctx.appVersion, manifest.minimumAppVersion) < 0) {
    return { ok: false, reason: "app_too_old" };
  }
  if ((await sha256Hex(bytes)) !== manifest.checksum) {
    return { ok: false, reason: "checksum_mismatch" };
  }
  if (!(await ctx.verifySignature(manifest))) return { ok: false, reason: "bad_signature" };
  return { ok: true };
}

/** Decide se vale atualizar; nunca substitui pacote válido por versão pior. */
export function shouldUpdate(installed: string | null, candidate: OfflinePackManifest): boolean {
  if (candidate.status !== "active") return false;
  if (!installed) return true;
  return compareVersions(candidate.version, installed) > 0;
}
