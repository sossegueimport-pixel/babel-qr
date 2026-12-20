import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listTeam,
  inviteMember,
  revokeInvite,
  removeMember,
  listLocations,
  createLocation,
  setLocationActive,
} from "@/lib/team.functions";
import { getLanguage, LANGUAGES } from "@/lib/languages";
import { InviteShare } from "@/components/InviteShare";

type Invite = {
  id: string;
  email: string | null;
  display_name: string;
  role: string;
  token: string;
  code: string | null;
};

type Location = {
  id: string;
  name: string;
  description: string | null;
  primary_language: string;
  capacity: number;
  active: boolean;
};

const ROLES = [
  { value: "attendant", label: "Atendente" },
  { value: "manager", label: "Gerente" },
  { value: "admin", label: "Administrador" },
] as const;

/** Equipe e pontos de atendimento: o QR identifica o ponto, nunca a pessoa. */
export function TeamPanel({
  merchantName = "seu estabelecimento",
  hasMinutes = true,
  onSeePlans,
}: {
  merchantName?: string;
  hasMinutes?: boolean;
  onSeePlans?: () => void;
}) {
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [department, setDepartment] = useState("");
  const [role, setRole] = useState<string>("attendant");
  const [locationId, setLocationId] = useState("");
  const [locationName, setLocationName] = useState("");
  const [locationDescription, setLocationDescription] = useState("");
  const [locationLanguage, setLocationLanguage] = useState("pt-BR");
  const [locationCapacity, setLocationCapacity] = useState(1);
  const [locationSavedMsg, setLocationSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastInvite, setLastInvite] = useState<Invite | null>(null);

  const { data: team } = useQuery({ queryKey: ["team"], queryFn: () => listTeam() });
  const { data: locations } = useQuery({ queryKey: ["locations"], queryFn: () => listLocations() });

  const origin = typeof window === "undefined" ? "" : window.location.origin;

  const invite = useMutation({
    mutationFn: () =>
      inviteMember({
        data: {
          email: email.trim() || null,
          displayName,
          role: role as "attendant",
          department,
          locationId: locationId || null,
        },
      }),
    onSuccess: (created) => {
      setEmail("");
      setDisplayName("");
      setDepartment("");
      setError(null);
      setLastInvite(created as Invite);
      void qc.invalidateQueries({ queryKey: ["team"] });
    },
    onError: (e: unknown) => setError(e instanceof Error ? e.message : "Não foi possível convidar."),
  });

  const addLocation = useMutation({
    mutationFn: () =>
      createLocation({
        data: {
          name: locationName,
          description: locationDescription || null,
          primaryLanguage: locationLanguage,
          capacity: locationCapacity,
        },
      }),
    onSuccess: () => {
      const createdName = locationName.trim();
      setLocationName("");
      setLocationDescription("");
      setLocationSavedMsg(`Ponto "${createdName || "de atendimento"}" adicionado com sucesso!`);
      setError(null);
      void qc.invalidateQueries({ queryKey: ["locations"] });
    },
    onError: (e: unknown) => setError(e instanceof Error ? e.message : "Não foi possível criar o ponto."),
  });

  const toggleLocation = useMutation({
    mutationFn: (v: { id: string; active: boolean }) => setLocationActive({ data: v }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["locations"] }),
  });

  const drop = useMutation({
    mutationFn: (userId: string) => removeMember({ data: { userId } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["team"] }),
  });

  const kill = useMutation({
    mutationFn: (id: string) => revokeInvite({ data: { id } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["team"] }),
  });

  const locationList = (locations ?? []) as Location[];

  return (
    <div className="grid gap-5 print:hidden">
      <section className="card-soft p-5">
        <h2 className="text-base font-semibold text-muted-foreground">Pontos de atendimento</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          O ponto é o destino do chamado: Recepção, Concierge, Restaurante, Piscina, Van 01…
        </p>
        <ul className="mt-3 grid gap-2">
          {locationList.map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-3 rounded-2xl bg-secondary p-3">
              <div>
                <p className="font-semibold">{l.name}</p>
                <p className="text-sm text-muted-foreground">
                  {l.description ? `${l.description} · ` : ""}
                  {getLanguage(l.primary_language).flag} · até {l.capacity} atendimento(s)
                </p>
              </div>
              <button
                type="button"
                className="btn-base btn-secondary px-3 py-1 text-sm"
                onClick={() => toggleLocation.mutate({ id: l.id, active: !l.active })}
              >
                {l.active ? "Ativo" : "Inativo"}
              </button>
            </li>
          ))}
          {!locationList.length ? (
            <li className="text-sm text-muted-foreground">Nenhum ponto cadastrado ainda.</li>
          ) : null}
        </ul>
        <div className="mt-4 grid gap-2">
          <input
            value={locationName}
            onChange={(e) => setLocationName(e.target.value)}
            placeholder="Recepção, Quiosque 3, Van 01…"
            className="min-h-12 rounded-2xl border border-input bg-background px-4"
          />
          <input
            value={locationDescription}
            onChange={(e) => setLocationDescription(e.target.value)}
            placeholder="Descrição (opcional)"
            className="min-h-12 rounded-2xl border border-input bg-background px-4"
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <select
              value={locationLanguage}
              onChange={(e) => setLocationLanguage(e.target.value)}
              className="min-h-12 rounded-2xl border border-input bg-background px-4"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.flag} {l.label}
                </option>
              ))}
            </select>
            <div className="grid gap-1">
              <label htmlFor="location-capacity" className="text-xs font-medium text-muted-foreground">
                Capacidade simultânea (atendimentos)
              </label>
              <input
                id="location-capacity"
                type="number"
                min={1}
                max={50}
                value={locationCapacity}
                onChange={(e) => setLocationCapacity(Number(e.target.value) || 1)}
                className="min-h-12 rounded-2xl border border-input bg-background px-4"
              />
            </div>
          </div>
          {locationSavedMsg ? (
            <p className="rounded-xl bg-primary/10 px-3 py-2 text-xs font-medium text-primary">
              ✓ {locationSavedMsg}
            </p>
          ) : null}
          <button
            type="button"
            className="btn-base btn-secondary"
            disabled={locationName.trim().length < 2 || addLocation.isPending}
            onClick={() => addLocation.mutate()}
          >
            {addLocation.isPending ? "SALVANDO..." : "ADICIONAR PONTO"}
          </button>
        </div>
      </section>

      <section className="card-soft p-5">
        <h2 className="text-base font-semibold text-muted-foreground">Atendentes</h2>
        <ul className="mt-3 grid gap-2">
          {(team?.members ?? []).map(
            (m: {
              id: string;
              user_id: string;
              display_name: string;
              department: string | null;
              languages: string[];
              status: string;
            }) => (
              <li key={m.id} className="flex items-center justify-between rounded-2xl bg-secondary p-3">
                <div>
                  <p className="font-semibold">{m.display_name}</p>
                  <p className="text-sm text-muted-foreground">
                    {m.department ? `${m.department} · ` : ""}
                    {(m.languages ?? []).map((c) => getLanguage(c).flag).join(" ")} ·{" "}
                    {m.status === "ONLINE_AVAILABLE" ? "disponível" : "indisponível"}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-base btn-secondary px-3 py-1 text-sm"
                  onClick={() => drop.mutate(m.user_id)}
                >
                  REMOVER
                </button>
              </li>
            ),
          )}
          {!(team?.members ?? []).length ? (
            <li className="text-sm text-muted-foreground">Nenhum atendente na equipe ainda.</li>
          ) : null}
        </ul>

        <div className="mt-5 grid gap-2">
          <h3 className="text-sm font-semibold">Adicionar atendente</h3>
          {!hasMinutes ? (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 space-y-3">
              <p className="text-sm font-medium text-destructive">
                Convite de atendentes bloqueado: escolha um pacote de minutos (a partir de 30 min por R$ 19,90) para liberar sua equipe e o QR Code.
              </p>
              {onSeePlans ? (
                <button type="button" className="btn-base btn-primary w-full" onClick={onSeePlans}>
                  Ver pacotes de minutos
                </button>
              ) : null}
            </div>
          ) : null}
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Nome (ex.: João)"
            className="min-h-12 rounded-2xl border border-input bg-background px-4"
          />
          <input
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="Função/departamento (ex.: Recepção)"
            className="min-h-12 rounded-2xl border border-input bg-background px-4"
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="min-h-12 rounded-2xl border border-input bg-background px-4"
            >
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="min-h-12 rounded-2xl border border-input bg-background px-4"
            >
              <option value="">Sem ponto vinculado</option>
              {locationList.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="E-mail (opcional)"
            className="min-h-12 rounded-2xl border border-input bg-background px-4"
          />
          <button
            type="button"
            className="btn-base btn-primary disabled:opacity-50"
            disabled={!hasMinutes || invite.isPending || displayName.trim().length < 2}
            onClick={() => invite.mutate()}
          >
            GERAR CONVITE
          </button>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <p className="text-sm text-muted-foreground">
            O convite funciona por QR Code, link ou código curto. O atendente escaneia no próprio celular, confirma o
            convite, entra e marca 🟢 Disponível, ⏸ Pausado ou ⚪ Offline.
          </p>
        </div>

        {lastInvite ? (
          <InviteShare
            link={`${origin}/convite/${lastInvite.token}`}
            code={lastInvite.code}
            displayName={lastInvite.display_name}
            merchantName={merchantName}
          />
        ) : null}

        {(team?.invites ?? []).length ? (
          <ul className="mt-5 grid gap-2">
            {((team?.invites ?? []) as Invite[]).map((i) => (
              <li key={i.id} className="grid gap-2 rounded-2xl bg-muted p-3 text-sm sm:grid-cols-[1fr_auto]">
                <span>
                  Convite pendente: <strong>{i.display_name}</strong>
                  {i.code ? ` · ${i.code}` : ""}
                  {i.email ? ` · ${i.email}` : ""}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="btn-base btn-secondary px-3 py-1"
                    onClick={() => setLastInvite(i)}
                  >
                    VER QR
                  </button>
                  <button type="button" className="btn-base btn-secondary px-3 py-1" onClick={() => kill.mutate(i.id)}>
                    CANCELAR
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
