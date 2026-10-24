import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMyEmergencyProfile, rotateEmergencyToken, saveMyEmergencyProfile } from "@/lib/emergency.functions";
import { BLOOD_TYPES, FIELD_MAX, type EmergencyField } from "@/lib/core/emergency/profile";
import { LANGUAGES } from "@/lib/languages";
import { QRCodeDisplay } from "@/components/QRCodeDisplay";

export const Route = createFileRoute("/_authenticated/app/emergencia")({
  head: () => ({
    meta: [
      { title: "Ficha de emergência — TouristTalk" },
      { name: "description", content: "Dados médicos e contato de emergência que você decide mostrar." },
      { property: "og:title", content: "Ficha de emergência — TouristTalk" },
      { property: "og:description", content: "Ficha médica SOS com controle total de privacidade." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EmergencyPage,
});

const TEXT_FIELDS: { key: EmergencyField; label: string; long?: boolean }[] = [
  { key: "full_name", label: "Nome completo" },
  { key: "allergies", label: "Alergias (remédios, alimentos)", long: true },
  { key: "conditions", label: "Condições de saúde", long: true },
  { key: "medications", label: "Remédios de uso contínuo", long: true },
  { key: "contact_name", label: "Contato de emergência — nome" },
  { key: "contact_phone", label: "Contato de emergência — telefone (com DDI, ex.: +55 11 99999-0000)" },
  { key: "notes", label: "Outras informações", long: true },
];

function EmergencyPage() {
  const qc = useQueryClient();
  const load = useServerFn(getMyEmergencyProfile);
  const save = useServerFn(saveMyEmergencyProfile);
  const rotate = useServerFn(rotateEmergencyToken);
  const { data, isPending } = useQuery({ queryKey: ["my-emergency"], queryFn: () => load() });

  const [enabled, setEnabled] = useState(false);
  const [lang, setLang] = useState("pt-BR");
  const [values, setValues] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  useEffect(() => {
    if (!data) return;
    setEnabled(data.enabled);
    setLang(data.native_language);
    const v: Record<string, string> = {};
    for (const f of [...TEXT_FIELDS.map((t) => t.key), "blood_type"] as EmergencyField[]) v[f] = data[f] ?? "";
    setValues(v);
  }, [data]);

  const saveMut = useMutation({
    mutationFn: (next: boolean) => save({ data: { enabled: next, native_language: lang, values } }),
    onSuccess: (_r, next) => {
      setEnabled(next);
      setMsg(next ? "Ficha salva e VISÍVEL para quem escanear seu QR." : "Ficha salva e OCULTA. Ninguém consegue ver.");
      qc.invalidateQueries({ queryKey: ["my-emergency"] });
    },
    onError: () => setMsg("Não foi possível salvar. Tente novamente."),
  });
  const rotateMut = useMutation({
    mutationFn: () => rotate(),
    onSuccess: () => {
      setMsg("Novo link gerado. O QR antigo parou de funcionar.");
      qc.invalidateQueries({ queryKey: ["my-emergency"] });
    },
  });

  if (isPending) return <main className="mx-auto max-w-3xl px-5 py-16 text-muted-foreground">Carregando…</main>;
  const link = data?.public_token && origin ? `${origin}/sos/${data.public_token}` : null;

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <p className="text-sm font-semibold uppercase tracking-[0.12em] text-primary">SOS · Emergência</p>
      <h1 className="mt-2 text-3xl font-black text-foreground sm:text-4xl">Minha ficha de emergência</h1>
      <p className="mt-3 text-muted-foreground">
        Você decide o que mostrar e quando. Com a ficha ligada, quem escanear seu QR de emergência vê estes dados.
        Desligada, ninguém vê nada. Consultar a ficha não gasta minutos.
      </p>

      <div className={`mt-6 rounded-xl border p-5 ${enabled ? "border-destructive bg-destructive/10" : "border-border bg-card"}`}>
        <p className="font-bold text-foreground">{enabled ? "🔓 Ficha VISÍVEL" : "🔒 Ficha OCULTA"}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {enabled ? "Qualquer pessoa com seu QR/link pode ver." : "Seus dados estão guardados só para você."}
        </p>
        <button
          type="button"
          disabled={saveMut.isPending}
          onClick={() => saveMut.mutate(!enabled)}
          className="mt-4 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-60"
        >
          {enabled ? "Ocultar ficha agora" : "Salvar e tornar visível"}
        </button>
      </div>

      <form
        className="mt-8 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          saveMut.mutate(enabled);
        }}
      >
        <label className="block text-sm font-semibold text-foreground">
          Meu idioma
          <select value={lang} onChange={(e) => setLang(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2">
            {LANGUAGES.filter((l) => l.enabled).map((l) => (
              <option key={l.code} value={l.code}>{l.flag} {l.nativeLabel}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold text-foreground">
          Tipo sanguíneo
          <select
            value={values["blood_type"] ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, blood_type: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2"
          >
            <option value="">Não informar</option>
            {BLOOD_TYPES.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </label>
        {TEXT_FIELDS.map((f) => (
          <label key={f.key} className="block text-sm font-semibold text-foreground">
            {f.label}
            {f.long ? (
              <textarea
                rows={3}
                maxLength={FIELD_MAX[f.key]}
                value={values[f.key] ?? ""}
                onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 font-normal"
              />
            ) : (
              <input
                maxLength={FIELD_MAX[f.key]}
                value={values[f.key] ?? ""}
                onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 font-normal"
              />
            )}
          </label>
        ))}
        <button type="submit" disabled={saveMut.isPending} className="rounded-lg border border-border px-4 py-2.5 text-sm font-bold">
          Salvar alterações
        </button>
      </form>
      {msg ? <p role="status" className="mt-4 text-sm font-semibold text-foreground">{msg}</p> : null}

      {link ? (
        <section className="mt-10 rounded-xl border border-border bg-card p-5">
          <h2 className="text-lg font-bold text-foreground">Meu QR de emergência</h2>
          <p className="mt-1 text-sm text-muted-foreground">Salve como fundo de tela ou imprima e leve na carteira.</p>
          <div className="mt-4"><QRCodeDisplay url={link} merchantName="SOS TouristTalk" /></div>
          <button
            type="button"
            onClick={() => rotateMut.mutate()}
            className="mt-4 text-sm font-semibold text-destructive underline"
          >
            Perdi meu QR — gerar novo link (o antigo deixa de funcionar)
          </button>
        </section>
      ) : null}
    </main>
  );
}
