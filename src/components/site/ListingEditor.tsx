import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getMyListing, saveMyListing } from "@/lib/directory.functions";
import { SEGMENTS } from "@/lib/directory/destinations";
import { AMENITIES } from "@/lib/directory/listing";
import { listingBalanceState, listingLang, listingTexts } from "@/lib/directory/visibility";

const AMENITY_LABEL: Record<string, string> = {
  wifi: "Wi-Fi grátis",
  pix: "Aceita Pix",
  cartao_internacional: "Cartão internacional",
  acessibilidade: "Acessibilidade",
};

type Form = Record<string, string | boolean | string[]>;

/** Ficha da vitrine no painel do comerciante. */
export function ListingEditor() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["my-listing"], queryFn: () => getMyListing() });
  const [form, setForm] = useState<Form>({ published: false, segment: "comercio", amenities: [] });

  useEffect(() => {
    const l = q.data?.listing;
    const m = q.data?.merchant;
    if (!m) return;
    setForm({
      published: l?.published ?? false,
      display_name: l?.display_name || m.name,
      segment: l?.segment ?? "comercio",
      description: l?.description ?? "",
      country: l?.country ?? m.country,
      region: l?.region ?? "",
      city: l?.city ?? "",
      neighborhood: l?.neighborhood ?? "",
      address: l?.address ?? "",
      phone: l?.phone ?? "",
      whatsapp: l?.whatsapp ?? "",
      wechat: l?.wechat ?? "",
      website: l?.website ?? "",
      instagram: l?.instagram ?? "",
      amenities: l?.amenities ?? [],
    });
  }, [q.data]);

  const save = useMutation({
    mutationFn: () => saveMyListing({ data: form }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-listing"] }),
  });

  if (q.isLoading) return <p className="text-sm text-muted-foreground">Carregando ficha…</p>;
  if (!q.data) return <p className="text-sm text-muted-foreground">Crie seu estabelecimento primeiro.</p>;

  const set = (k: string, v: string | boolean | string[]) => setForm((f) => ({ ...f, [k]: v }));
  const text = (k: string, label: string, ph = "") => (
    <label className="grid gap-1 text-sm">
      <span className="font-semibold text-muted-foreground">{label}</span>
      <input
        value={String(form[k] ?? "")}
        placeholder={ph}
        onChange={(e) => set(k, e.target.value)}
        className="min-h-11 rounded-xl border border-input bg-background px-3"
      />
    </label>
  );
  const amenities = (form["amenities"] as string[]) ?? [];
  const moderated = q.data.listing && q.data.listing.moderation_status !== "ok";
  const minutes = q.data.remainingMinutes;
  const balance = listingBalanceState(minutes);
  const tx = listingTexts(listingLang(q.data.merchant.native_language));
  const termsDone = Boolean(q.data.listing?.terms_accepted_at);

  return (
    <div className="grid gap-4 rounded-2xl border border-border p-5">
      <div>
        <h2 className="text-lg font-bold">Minha vitrine TouristTalk</h2>
        <p className="text-sm text-muted-foreground">
          Apareça para turistas que procuram quem atende no idioma deles, perto deles ou no destino da viagem.
        </p>
        <a href="/vitrine" target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold text-primary underline">
          Ver a vitrine pública →
        </a>
      </div>
      {balance !== "ok" ? (
        <div className={`rounded-xl p-3 text-sm ${balance === "paused" ? "bg-destructive/10 text-destructive" : "bg-accent text-accent-foreground"}`}>
          <p>{balance === "paused" ? tx.paused(minutes) : tx.low(minutes)}</p>
          <a href="/pricing" className="mt-2 inline-block font-semibold underline">{tx.recharge} →</a>
        </div>
      ) : null}
      {moderated ? (
        <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
          Sua ficha está em revisão pela administração e não aparece na vitrine no momento.
        </p>
      ) : null}
      <label className="flex items-center gap-3 rounded-xl bg-muted p-3 text-sm font-semibold">
        <input type="checkbox" checked={Boolean(form["published"])} onChange={(e) => set("published", e.target.checked)} />
        Desejo exibir meu comércio na vitrine pública TouristTalk
      </label>
      {!termsDone ? (
        <label className="flex items-start gap-3 rounded-xl border border-border p-3 text-sm">
          <input type="checkbox" className="mt-1" checked={Boolean(form["acceptTerms"])} onChange={(e) => set("acceptTerms", e.target.checked)} />
          <span>
            {tx.terms}{" "}
            <a href="/terms" target="_blank" rel="noopener noreferrer" className="font-semibold underline">{tx.termsLink}</a>
          </span>
        </label>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        {text("display_name", "Nome na vitrine")}
        <label className="grid gap-1 text-sm">
          <span className="font-semibold text-muted-foreground">Tipo de negócio</span>
          <select
            value={String(form["segment"])}
            onChange={(e) => set("segment", e.target.value)}
            className="min-h-11 rounded-xl border border-input bg-background px-3"
          >
            {SEGMENTS.map((s) => (
              <option key={s.id} value={s.id}>{s.pt}</option>
            ))}
          </select>
        </label>
        {text("city", "Cidade *", "Ex.: Foz do Iguaçu")}
        {text("region", "Estado / região", "Ex.: PR")}
        {text("neighborhood", "Bairro")}
        {text("address", "Endereço", "Rua, número")}
        {text("whatsapp", "WhatsApp", "+55 45 99999-9999")}
        {text("phone", "Telefone")}
        {text("wechat", "WeChat ID")}
        {text("instagram", "Instagram", "@seunegocio")}
        {text("website", "Site")}
      </div>
      <label className="grid gap-1 text-sm">
        <span className="font-semibold text-muted-foreground">Descrição curta</span>
        <textarea
          value={String(form["description"] ?? "")}
          maxLength={500}
          onChange={(e) => set("description", e.target.value)}
          className="min-h-20 rounded-xl border border-input bg-background p-3"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {AMENITIES.map((a) => (
          <label key={a} className="flex items-center gap-2 rounded-full border border-border px-3 py-1 text-sm">
            <input
              type="checkbox"
              checked={amenities.includes(a)}
              onChange={(e) => set("amenities", e.target.checked ? [...amenities, a] : amenities.filter((x) => x !== a))}
            />
            {AMENITY_LABEL[a]}
          </label>
        ))}
      </div>
      <button type="button" onClick={() => save.mutate()} disabled={save.isPending} className="btn-base btn-primary">
        {save.isPending ? "Salvando…" : "SALVAR FICHA"}
      </button>
      {save.isError ? <p className="text-sm text-destructive">{(save.error as Error).message}</p> : null}
      {save.data ? (
        <p className="text-sm text-muted-foreground">
          Ficha salva. {save.data.located ? "Localização encontrada no mapa." : "Não encontramos o endereço no mapa; confira cidade e endereço."}
        </p>
      ) : null}
    </div>
  );
}
