/** Validate link tokens/short codes before any privileged invite lookup. */
export function parseInviteKey(raw: unknown): { column: "token" | "code"; value: string } | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (/^TT-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/i.test(value)) {
    return { column: "code", value: value.toUpperCase() };
  }
  // Opaque tokens, including existing hex/UUID tokens; never truncate input.
  if (/^[A-Za-z0-9_-]{16,64}$/.test(value)) return { column: "token", value };
  return null;
}