import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  EMERGENCY_FIELDS,
  isValidEmergencyToken,
  sanitizeEmergencyInput,
  toPublicEmergency,
  type EmergencyInput,
  type EmergencyRecord,
} from "./core/emergency/profile";

const COLS = ["enabled", "native_language", "public_token", ...EMERGENCY_FIELDS].join(", ");

export const getMyEmergencyProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("emergency_profiles")
      .select(COLS)
      .eq("user_id", context.userId)
      .maybeSingle();
    return (data as unknown as (EmergencyRecord & { public_token: string }) | null) ?? null;
  });

export const saveMyEmergencyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: EmergencyInput) => input)
  .handler(async ({ data, context }) => {
    const clean = sanitizeEmergencyInput(data);
    const { data: row, error } = await context.supabase
      .from("emergency_profiles")
      .upsert({ user_id: context.userId, ...clean })
      .select(COLS)
      .single();
    if (error) throw new Error("Não foi possível salvar a ficha.");
    return row as unknown as EmergencyRecord & { public_token: string };
  });

/** Gera um novo link (o antigo deixa de funcionar na hora). */
export const rotateEmergencyToken = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const bytes = crypto.getRandomValues(new Uint8Array(18));
    const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    const { error } = await context.supabase
      .from("emergency_profiles")
      .update({ public_token: token })
      .eq("user_id", context.userId);
    if (error) throw new Error("Não foi possível gerar novo link.");
    return { public_token: token };
  });

/** Público: só devolve a ficha se o dono a ativou. Desativada = mesma resposta que inexistente. */
export const getPublicEmergencyProfile = createServerFn({ method: "GET" })
  .inputValidator((input: { token: string }) => input)
  .handler(async ({ data }) => {
    if (!isValidEmergencyToken(data.token)) return null;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("emergency_profiles")
      .select(["enabled", "native_language", ...EMERGENCY_FIELDS].join(", "))
      .eq("public_token", data.token)
      .eq("enabled", true)
      .maybeSingle();
    return toPublicEmergency((row as unknown as EmergencyRecord) ?? null);
  });
