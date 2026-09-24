import { decideAttribution, generateReferralCode, normalizeReferralCode } from "./referrals";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClient = any;

/** Garante um código por pessoa (idempotente; tenta de novo em colisão). */
export async function ensureReferralCode(db: AnyClient, userId: string): Promise<string> {
  const { data: existing } = await db.from("referral_codes").select("code").eq("user_id", userId).maybeSingle();
  if (existing?.code) return existing.code as string;
  for (let i = 0; i < 5; i++) {
    const code = generateReferralCode();
    const { error } = await db.from("referral_codes").insert({ user_id: userId, code });
    if (!error) return code;
    const { data: again } = await db.from("referral_codes").select("code").eq("user_id", userId).maybeSingle();
    if (again?.code) return again.code as string;
  }
  throw new Error("referral_code_generation_failed");
}

/** Registra a relação (PENDING). Entrar pelo link não concede bônus. */
export async function attributeReferral(
  db: AnyClient,
  args: { referredUserId: string; referredCreatedAt: Date; rawCode: unknown },
) {
  const code = normalizeReferralCode(args.rawCode);
  let referrerUserId: string | null = null;
  if (code) {
    const { data } = await db.from("referral_codes").select("user_id").eq("code", code).maybeSingle();
    referrerUserId = (data?.user_id as string) ?? null;
  }
  const { data: prior } = await db
    .from("referrals").select("id").eq("referred_user_id", args.referredUserId).maybeSingle();
  const decision = decideAttribution({
    referrerUserId,
    referredUserId: args.referredUserId,
    alreadyReferred: Boolean(prior),
    referredCreatedAt: args.referredCreatedAt,
  });
  if (!decision.ok) return decision;
  const { error } = await db.from("referrals").insert({
    referrer_user_id: referrerUserId,
    referred_user_id: args.referredUserId,
    code,
  });
  if (error) return { ok: false as const, reason: "already_referred" as const };
  await db.from("audit_logs").insert({
    actor_user_id: args.referredUserId,
    action: "REFERRAL_CREATED",
    metadata: { code },
  });
  return { ok: true as const };
}

export async function summarizeReferrals(db: AnyClient, userId: string) {
  const { data } = await db.from("referrals").select("status").eq("referrer_user_id", userId);
  const rows = (data ?? []) as { status: string }[];
  const count = (s: string) => rows.filter((r) => r.status === s).length;
  return {
    invited: rows.length,
    pending: count("PENDING"),
    qualified: count("QUALIFIED") + count("REWARDED"),
    rewarded: count("REWARDED"),
  };
}
