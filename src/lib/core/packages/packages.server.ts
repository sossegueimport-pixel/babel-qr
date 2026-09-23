/**
 * CORE / Packages (servidor) — leitura canônica dos pacotes de minutos.
 *
 * Fonte única: `plans` (kind = 'pass') + `plan_prices`. Não existe tabela
 * paralela de pacotes; o administrador cria, edita, ordena e destaca planos
 * do tipo passe e o preço por país vive em `plan_prices`.
 */
import type { MinutePackage } from "./packages";
import { resolvePackage, showcase } from "./packages";

type AnyClient = { from: (t: string) => any };

const PLAN_COLUMNS =
  "id, code, name, kind, duration_hours, monthly_minutes, sort_order, active, featured, estimated_provider_cost_cents";

export async function listMinutePackages(
  db: AnyClient,
  priceRegion: string,
  currency: string,
): Promise<MinutePackage[]> {
  const { data: plans } = await db
    .from("plans")
    .select(PLAN_COLUMNS)
    .eq("kind", "pass")
    .eq("active", true)
    .order("sort_order");

  const { data: prices } = await db
    .from("plan_prices")
    .select("plan_id, country, currency, amount_cents, provider, stripe_price_id")
    .eq("active", true)
    .eq("country", priceRegion);

  const packages = (plans ?? []).map((p: any): MinutePackage => {
    const price =
      (prices ?? []).find((pr: any) => pr.plan_id === p.id && pr.currency === currency) ??
      (prices ?? []).find((pr: any) => pr.plan_id === p.id);
    return {
      id: p.id as string,
      code: p.code as string,
      name: p.name as string,
      minutes: Number(p.monthly_minutes ?? 0),
      validityHours: Number(p.duration_hours ?? 24),
      currency: (price?.currency as string) ?? currency,
      amountCents: Number(price?.amount_cents ?? 0),
      provider: (price?.provider as string) ?? "efi",
      externalPriceId: (price?.stripe_price_id as string) || null,
      estimatedProviderCostCents:
        p.estimated_provider_cost_cents == null ? null : Number(p.estimated_provider_cost_cents),
      featured: Boolean(p.featured),
      sortOrder: Number(p.sort_order ?? 0),
      active: Boolean(p.active),
    };
  });

  return showcase(packages);
}

/** Preço e minutos determinados pelo servidor a partir do código do pacote. */
export async function resolveMinutePackage(
  db: AnyClient,
  args: { code: string; priceRegion: string; currency: string },
): Promise<MinutePackage | null> {
  const packages = await listMinutePackages(db, args.priceRegion, args.currency);
  return resolvePackage(packages, args.code);
}
