import { Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { track } from "@/lib/analytics";

/** Bloco único: turista não paga + simulador de 30 segundos (Home e Preços). */
export function TouristFreeDemo({ surface }: { surface: string }) {
  const { tx } = useI18n();
  return (
    <section className="border-b border-border/60 bg-muted/40">
      <div className="mx-auto grid max-w-5xl gap-4 px-5 py-8 md:grid-cols-2">
        <div className="card-soft border-2 border-primary/40 p-5">
          <p className="text-xs font-bold uppercase tracking-widest text-primary">{tx("Você é turista?", "Are you a traveler?")}</p>
          <p className="mt-2 text-lg font-extrabold text-foreground">
            {tx("O atendimento pelo QR Code é 100% grátis para você.", "Service through the QR Code is 100% free for you.")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {tx("Sem cadastro, sem baixar aplicativo, sem pagar nada. Quem usa os minutos é o estabelecimento.", "No sign-up, no app, nothing to pay. The business uses the minutes.")}
          </p>
        </div>
        <div className="card-soft p-5">
          <p className="text-xs font-bold uppercase tracking-widest text-primary">{tx("Tem um negócio?", "Own a business?")}</p>
          <p className="mt-2 text-lg font-extrabold text-foreground">
            {tx("Simule uma conversa em 30 segundos, sem cadastro.", "Simulate a conversation in 30 seconds, no sign-up.")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {tx("Abra em dois celulares com um colega e veja o atendimento funcionando antes de criar sua conta.", "Open it on two phones with a colleague and see it working before creating an account.")}
          </p>
          <Link
            to="/demo"
            className="btn-base btn-primary mt-4 w-full"
            onClick={() => track("demo_click", { surface: `${surface}_simulator` })}
          >
            {tx("▶ Simular agora", "▶ Simulate now")}
          </Link>
        </div>
      </div>
    </section>
  );
}
