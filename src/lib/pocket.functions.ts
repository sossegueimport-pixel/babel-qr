import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { AppError } from "./core/errors";
import { billableSecondsFor, POCKET_MAX_AUDIO_BYTES, POCKET_MAX_AUDIO_MS, POCKET_MIN_AUDIO_MS } from "./core/communication/pocket";

interface TurnInput {
  utteranceId: string;
  wavBase64: string;
  durationMs: number;
  langA: string;
  langB: string;
  /** Pausa longa depois de frase incompleta: traduz o que houver. */
  force?: boolean;
}

const LANG_RE = /^[a-z]{2,3}(-[A-Za-z]{2,4})?$/;

/**
 * Intérprete de bolso — um turno de fala.
 * Cadeia: AUTH → idiomas do catálogo → saldo da carteira única → rate limit →
 * entender/traduzir → débito idempotente por fala → voz.
 * Nada aqui toca salas, filas ou o atendimento por QR.
 */
export const pocketTurn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: TurnInput) => {
    const utteranceId = String(d?.utteranceId ?? "");
    const wavBase64 = String(d?.wavBase64 ?? "");
    const durationMs = Number(d?.durationMs ?? 0);
    if (!/^[A-Za-z0-9-]{16,64}$/.test(utteranceId)) throw new AppError("invalid_input");
    if (!LANG_RE.test(d?.langA ?? "") || !LANG_RE.test(d?.langB ?? "") || d.langA === d.langB) throw new AppError("invalid_input");
    if (durationMs < POCKET_MIN_AUDIO_MS || durationMs > POCKET_MAX_AUDIO_MS + 1000) throw new AppError("invalid_input");
    if (wavBase64.length < 100 || wavBase64.length > (POCKET_MAX_AUDIO_BYTES * 4) / 3) throw new AppError("invalid_input");
    return { utteranceId, wavBase64, durationMs, langA: d.langA, langB: d.langB, force: d.force === true };
  })
  .handler(async ({ data, context }) => {
    const { getLanguage } = await import("./languages");
    const a = getLanguage(data.langA);
    const b = getLanguage(data.langB);
    if (a.code !== data.langA || b.code !== data.langB || !a.enabled || !b.enabled) throw new AppError("invalid_input");

    const { rateLimiter } = await import("./core/rate-limit");
    if (!rateLimiter.check("pocket.turn", context.userId).allowed) throw new AppError("rate_limited");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { loadAccountMode } = await import("./core/account/mode.server");
    const { getWallet, consumeSeconds } = await import("./core/credits/credits.server");
    const account = await loadAccountMode(context.supabase, context.userId);
    const scope = { userId: context.userId, merchantId: account.merchantId };
    const wallet = await getWallet(supabaseAdmin, scope);
    if (wallet.remainingSeconds <= 0) throw new AppError("quota_exceeded", "Seus minutos acabaram. Recarregue para continuar.");

    const { interpretClip, synthesize } = await import("./core/communication/pocket.server");
    const result = await interpretClip(data.wavBase64, a.label + ` (${a.code})`, b.label + ` (${b.code})`);

    // Canal direto: sem espera por "frase incompleta" — traduz assim que a pessoa pausa.
    if (!result.original || !result.translated) {
      return { status: "silence" as const, remainingSeconds: wallet.remainingSeconds };
    }

    const debit = await consumeSeconds(supabaseAdmin, {
      ...scope,
      seconds: billableSecondsFor(data.durationMs),
      utteranceId: `pocket-${data.utteranceId}`,
    });

    const to = result.speaker === "a" ? b.code : a.code;
    const { recordActivity } = await import("./core/metrics/activity.server");
    await recordActivity({ kind: "pocket_turn", fromLanguage: a.code, toLanguage: b.code, merchantId: account.merchantId });
    const audio = await synthesize(result.translated);
    return {
      status: "ok" as const,
      speaker: result.speaker,
      original: result.original,
      translated: result.translated,
      to,
      audioWavBase64: audio,
      remainingSeconds: debit.remainingSeconds ?? wallet.remainingSeconds,
    };
  });

export const getPocketBalance = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { loadAccountMode } = await import("./core/account/mode.server");
    const { getWallet } = await import("./core/credits/credits.server");
    const account = await loadAccountMode(context.supabase, context.userId);
    const wallet = await getWallet(supabaseAdmin, {
      userId: context.userId,
      merchantId: account.merchantId,
    });
    return { remainingSeconds: wallet.remainingSeconds };
  });
