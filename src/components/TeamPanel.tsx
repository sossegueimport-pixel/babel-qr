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
import { getLanguage } from "@/lib/languages";

/** Equipe e pontos de atendimento: o QR identifica o local, nunca a pessoa. */
export function TeamPanel() {
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [department, setDepartment] = useState("");
  const [locationName, setLocationName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [inviteLink, setInviteLink] = useState<string | null>(null);

  const { data: team } = useQuery({ queryKey: ["team"], queryFn: () => listTeam() });
  const { data: locations } = useQuery({ queryKey: ["locations"], queryFn: () => listLocations() });

  const invite = useMutation({
    mutationFn: () =>
      inviteMember({ data: { email, displayName, role: "attendant" as const, department } }),
    onSuccess: (created: { token: string }) => {
      setEmail("");
      setDisplayName("");
      setDepartment("");
      setError(null);
      setInviteLink(
        typeof window === "undefined" ? null : `${window.location.origin}/convite/${created.token}`,
      );
      void qc.invalidateQueries({ queryKey: ["team"] });
    },
    onError: (e: unknown) => setError(e instanceof Error ? e.message : "Não foi possível convidar."),
  });

  const addLocation = useMutation({
    mutationFn: () => createLocation({ data: { name: locationName } }),
    onSuccess: () => {
      setLocationName("");
      void qc.invalidateQueries({ queryKey: ["locations"] });
    },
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

  return (
    <div className="grid gap-5 print:hidden">
      <section className="card-soft p-5">
        <h2 className="text-base font-semibold text-muted-foreground">Pontos de atendimento</h2>
        <ul className="mt-3 grid gap-2">
          {(locations ?? []).map((l: { id: string; name: string; active: boolean }) => (
            <li key={l.id} className="flex items-center justify-between rounded-2xl bg-secondary p-3">
              <span className="font-semibold">{l.name}</span>
              <button
                type="button"
                className="btn-base btn-secondary px-3 py-1 text-sm"
                onClick={() => toggleLocation.mutate({ id: l.id, active: !l.active })}
              >
                {l.active ? "Ativo" : "Inativo"}
              </button>
            </li>
          ))}
          {!(locations ?? []).length ? (
            <li className="text-sm text-muted-foreground">Nenhum ponto cadastrado ainda.</li>
          ) : null}
        </ul>
        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
          <input
            value={locationName}
            onChange={(e) => setLocationName(e.target.value)}
            placeholder="Recepção, Quiosque 3, Van 01…"
            className="min-h-12 rounded-2xl border border-input bg-background px-4"
          />
          <button
            type="button"
            className="btn-base btn-secondary"
            disabled={locationName.trim().length < 2}
            onClick={() => addLocation.mutate()}
          >
            ADICIONAR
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
          <h3 className="text-sm font-semibold">Convidar atendente</h3>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Nome"
            className="min-h-12 rounded-2xl border border-input bg-background px-4"
          />
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@estabelecimento.com"
            className="min-h-12 rounded-2xl border border-input bg-background px-4"
          />
          <input
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="Departamento (opcional)"
            className="min-h-12 rounded-2xl border border-input bg-background px-4"
          />
          <button
            type="button"
            className="btn-base btn-primary"
            disabled={invite.isPending}
            onClick={() => invite.mutate()}
          >
            ENVIAR CONVITE
          </button>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <p className="text-sm text-muted-foreground">
            O atendente abre este link no próprio celular, entra com o e-mail convidado e cai direto na Central
            de atendimento, onde ele mesmo marca 🟢 Disponível, ⏸ Pausado ou ⚪ Offline e aceita as chamadas.
          </p>
          {inviteLink ? (
            <p className="break-all rounded-2xl bg-secondary p-3 text-sm">
              Envie este link ao atendente: <strong>{inviteLink}</strong>
            </p>
          ) : null}

        </div>

        {(team?.invites ?? []).length ? (
          <ul className="mt-5 grid gap-2">
            {(team?.invites ?? []).map((i: { id: string; email: string }) => (
              <li key={i.id} className="flex items-center justify-between rounded-2xl bg-muted p-3 text-sm">
                <span>Convite pendente: {i.email}</span>
                <button type="button" className="btn-base btn-secondary px-3 py-1" onClick={() => kill.mutate(i.id)}>
                  CANCELAR
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
