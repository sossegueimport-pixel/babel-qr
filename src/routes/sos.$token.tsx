import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getPublicEmergencyProfile } from "@/lib/emergency.functions";
import { LANGUAGES } from "@/lib/languages";

const sosQuery = (token: string) =>
  queryOptions({ queryKey: ["sos", token], queryFn: () => getPublicEmergencyProfile({ data: { token } }), staleTime: 0 });

export const Route = createFileRoute("/sos/$token")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow, noarchive" },
      { title: "SOS — Emergency information · TouristTalk" },
      { name: "description", content: "Emergency medical information shared by a traveler." },
      { property: "og:title", content: "SOS — Emergency information" },
      { property: "og:description", content: "Emergency medical information shared by a traveler." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(sosQuery(params.token)),
  component: SosPage,
});

const L = (pt: string, en: string, es: string) => `${pt} · ${en} · ${es}`;

function SosPage() {
  const { token } = Route.useParams();
  const { data } = useSuspenseQuery(sosQuery(token));

  if (!data) {
    return (
      <main className="mx-auto max-w-xl px-5 py-16 text-center">
        <h1 className="text-2xl font-black text-foreground">{L("Informação indisponível", "Information unavailable", "Información no disponible")}</h1>
        <p className="mt-3 text-muted-foreground">{L("Em emergência ligue 192 / 193 (Brasil).", "In an emergency call 192 / 193 (Brazil).", "En emergencia llame 192 / 193 (Brasil).")}</p>
      </main>
    );
  }
  const lang = LANGUAGES.find((l) => l.code === data.native_language);
  const rows: [string, string | null][] = [
    [L("Nome", "Name", "Nombre"), data.full_name],
    [L("Idioma", "Language", "Idioma"), lang ? `${lang.flag} ${lang.nativeLabel}` : data.native_language],
    [L("Tipo sanguíneo", "Blood type", "Tipo de sangre"), data.blood_type],
    [L("Alergias", "Allergies", "Alergias"), data.allergies],
    [L("Condições", "Conditions", "Condiciones"), data.conditions],
    [L("Medicamentos", "Medications", "Medicamentos"), data.medications],
    [L("Observações", "Notes", "Notas"), data.notes],
  ];
  const phone = data.contact_phone?.replace(/[^+0-9]/g, "");

  return (
    <main className="mx-auto max-w-xl px-5 py-10">
      <p className="rounded-lg bg-destructive px-4 py-2 text-center text-sm font-black uppercase tracking-wide text-destructive-foreground">
        SOS · {L("Informações de emergência", "Emergency information", "Información de emergencia")}
      </p>
      <dl className="mt-6 space-y-4">
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="rounded-xl border border-border bg-card p-4">
            <dt className="text-xs font-semibold text-muted-foreground">{k}</dt>
            <dd className="mt-1 whitespace-pre-wrap text-lg font-bold text-foreground">{v}</dd>
          </div>
        ))}
      </dl>
      {data.contact_name || phone ? (
        <div className="mt-6 rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-semibold text-muted-foreground">{L("Contato de emergência", "Emergency contact", "Contacto de emergencia")}</p>
          <p className="mt-1 text-lg font-bold text-foreground">{data.contact_name}</p>
          {phone ? (
            <a href={`tel:${phone}`} className="mt-3 inline-flex rounded-lg bg-primary px-4 py-2.5 font-bold text-primary-foreground">
              📞 {data.contact_phone}
            </a>
          ) : null}
        </div>
      ) : null}
      <p className="mt-8 text-center text-sm text-muted-foreground">
        {L("Brasil: SAMU 192 · Bombeiros 193 · Polícia 190", "Brazil: Ambulance 192 · Fire 193 · Police 190", "Brasil: Ambulancia 192 · Bomberos 193 · Policía 190")}
      </p>
    </main>
  );
}
