import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { normalizeReferralCode } from "@/lib/core/referrals/referrals";
import { PENDING_REFERRAL_KEY } from "@/components/OfflineCoverageCard";

export const Route = createFileRoute("/r/$code")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Convite TouristTalk" },
      { name: "description", content: "Você foi convidado para o TouristTalk: converse em qualquer idioma pelo celular." },
      { property: "og:title", content: "Convite TouristTalk" },
      { property: "og:description", content: "Converse em qualquer idioma pelo celular, sem instalar aplicativo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReferralLanding,
});

function ReferralLanding() {
  const { code } = Route.useParams();
  const navigate = useNavigate();
  useEffect(() => {
    const valid = normalizeReferralCode(code);
    if (valid) {
      try { window.localStorage.setItem(PENDING_REFERRAL_KEY, valid); } catch { /* ignore */ }
    }
    navigate({ to: "/auth", replace: true });
  }, [code, navigate]);
  return <main className="mx-auto max-w-xl px-5 py-16 text-muted-foreground">Abrindo seu convite…</main>;
}
