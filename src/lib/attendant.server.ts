/**
 * Provisionamento automático do dono do estabelecimento como atendente.
 * Sem isso, um comerciante recém-cadastrado nunca recebe chamadas: a fila
 * fica em WAITING para sempre porque não existe nenhum attendant_profiles.
 */
type AnyClient = { from: (t: string) => any };

export async function ensureOwnerAttendant(db: AnyClient, userId: string) {
  const { data: existing } = await db
    .from("attendant_profiles")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();
  if (existing) return existing.id as string;

  const { data: merchant } = await db
    .from("merchants")
    .select("id, name, native_language, available_languages")
    .eq("owner_user_id", userId)
    .maybeSingle();
  if (!merchant) return null;

  const { data: member } = await db
    .from("merchant_members")
    .select("id")
    .eq("merchant_id", merchant.id)
    .eq("user_id", userId)
    .maybeSingle();

  if (!member) {
    await db.from("merchant_members").insert({
      merchant_id: merchant.id,
      user_id: userId,
      role: "owner",
      display_name: merchant.name,
    });
  }

  const languages = Array.from(
    new Set([merchant.native_language, ...(merchant.available_languages ?? [])]),
  );

  const { data: created } = await db
    .from("attendant_profiles")
    .insert({
      merchant_id: merchant.id,
      user_id: userId,
      display_name: merchant.name,
      languages,
      location_ids: [],
      status: "OFFLINE",
    })
    .select("id")
    .maybeSingle();

  return (created?.id as string) ?? null;
}
