import { computeCoverageEnd, remainingCoverageDays, type CoverageSource } from "./coverage";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClient = any;

/** Idempotente pela referência única (pedido ou indicação). Só servidor. */
export async function grantOfflineDays(
  db: AnyClient,
  args: { userId: string; days: number; source: CoverageSource; reference: string },
) {
  if (args.days <= 0) return { granted: false };
  const { error } = await db.from("offline_coverage_grants").insert({
    user_id: args.userId, days: args.days, source: args.source, reference: args.reference,
  });
  if (error) return { granted: false };
  await db.from("audit_logs").insert({
    actor_user_id: args.userId,
    action: "OFFLINE_DAYS_GRANTED",
    metadata: { days: args.days, source: args.source, reference: args.reference },
  });
  return { granted: true };
}

export async function readOfflineCoverage(db: AnyClient, userId: string) {
  const { data } = await db
    .from("offline_coverage_grants").select("days, created_at").eq("user_id", userId);
  const end = computeCoverageEnd(
    ((data ?? []) as { days: number; created_at: string }[]).map((r) => ({ days: r.days, createdAt: r.created_at })),
  );
  return { validUntil: end?.toISOString() ?? null, remainingDays: remainingCoverageDays(end) };
}

export async function readUsageDays(db: AnyClient, userId: string) {
  const { computeUsageDays } = await import("./coverage");
  const [{ data: grants }, { data: used }] = await Promise.all([
    db.from("offline_coverage_grants").select("days, created_at").eq("user_id", userId),
    db.from("offline_usage_days").select("usage_date").eq("user_id", userId),
  ]);
  return computeUsageDays(
    ((grants ?? []) as { days: number; created_at: string }[]).map((r) => ({ days: r.days, createdAt: r.created_at })),
    ((used ?? []) as { usage_date: string }[]).map((r) => r.usage_date),
  );
}

/** Registra dias de conversa offline (idempotente por dia). Só debita se houver saldo. */
export async function recordUsageDays(db: AnyClient, userId: string, dates: string[]) {
  for (const day of dates) {
    const bal = await readUsageDays(db, userId);
    if (bal.availableDays <= 0) break;
    await db.from("offline_usage_days").upsert(
      { user_id: userId, usage_date: day },
      { onConflict: "user_id,usage_date", ignoreDuplicates: true },
    );
  }
  return readUsageDays(db, userId);
}
