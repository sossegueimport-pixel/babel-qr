import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";

/**
 * Auditoria operacional sem conteúdo de conversa, tokens ou dados pessoais.
 * Chamado somente de handlers server-side.
 */
export async function recordAuditEvent({
  action,
  merchantId,
  actorUserId = null,
  metadata = {},
}: {
  action: string;
  merchantId: string | null;
  actorUserId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  const safeMetadata: Record<string, Json> = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (/(key|token|secret|password|authorization|email|cpf)/i.test(key)) continue;
    if (typeof value === "string" && value.length <= 120) safeMetadata[key] = value;
    else if (typeof value === "number" && Number.isFinite(value)) safeMetadata[key] = value;
    else if (typeof value === "boolean" || value === null) safeMetadata[key] = value;
  }

  await supabaseAdmin.from("audit_logs").insert({
    action,
    actor_user_id: actorUserId,
    merchant_id: merchantId,
    metadata: safeMetadata,
  });
}

