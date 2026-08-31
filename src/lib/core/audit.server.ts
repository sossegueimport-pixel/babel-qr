import { supabaseAdmin } from "@/integrations/supabase/client.server";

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
  const safeMetadata = Object.fromEntries(
    Object.entries(metadata).filter(([key, value]) => {
      if (/(key|token|secret|password|authorization|email|cpf)/i.test(key)) return false;
      return typeof value !== "string" || value.length <= 120;
    }),
  );

  await supabaseAdmin.from("audit_logs").insert({
    action,
    actor_user_id: actorUserId,
    merchant_id: merchantId,
    metadata: safeMetadata,
  });
}
