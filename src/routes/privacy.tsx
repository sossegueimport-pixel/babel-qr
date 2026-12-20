import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, SitePage } from "@/components/site/SiteShell";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacidade — TouristTalk" },
      {
        name: "description",
        content:
          "Como o TouristTalk trata dados: nenhum áudio, vídeo ou transcrição é armazenado; apenas metadados mínimos de uso.",
      },
      { property: "og:title", content: "Privacidade — TouristTalk" },
      { property: "og:description", content: "Política de privacidade e retenção de dados do TouristTalk." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://touristtalk.com.br/privacy" }],
  }),
  component: Privacy,
});

const ITEMS_PT = [
  ["Última atualização e LGPD", "Dezembro de 2026 — em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018)."],
  ["Nenhum áudio ou vídeo é armazenado", "A tradução acontece em tempo real e o áudio das conversas não é arquivado permanentemente."],
  ["Transcrições efêmeras", "O texto reconhecido existe apenas durante a sessão ativa para exibição às partes."],
  ["Dados mínimos de uso e conta", "Guardamos e-mail de cadastro, saldo de minutos, duração e idiomas das sessões para controlar consumo e emissão de recibos."],
  ["Turista no QR Code do comércio", "No atendimento por QR Code do estabelecimento, não exigimos cadastro, cartão ou localização precisa do turista."],
  ["Direitos do titular e contato (DPO)", "Você pode solicitar acesso, correção, portabilidade ou exclusão dos seus dados pelo e-mail contato@pagcar.com.br."],
];

const ITEMS_EN = [
  ["Last updated & LGPD", "December 2026 — compliant with Brazil's General Data Protection Law (LGPD, Law 13.709/2018)."],
  ["No audio or video stored", "Translation happens in real time and conversation audio is not permanently archived."],
  ["Ephemeral transcripts", "Recognized text exists only during the active session to display messages to participants."],
  ["Minimal account & usage metadata", "We store account email, minute balance, session duration and language pairs strictly to meter usage and receipts."],
  ["Tourists using business QR Codes", "When scanning a business QR Code, we do not require sign-up, payment cards, or precise GPS location from the tourist."],
  ["Data subject rights & DPO contact", "You may request access, correction, portability, or deletion of your data at contato@pagcar.com.br."],
];

function Privacy() {
  const { t, locale } = useI18n();
  const items = locale.startsWith("pt") ? ITEMS_PT : ITEMS_EN;
  return (
    <SitePage>
      <PageIntro title={t("page.privacy.title")} />
      <section className="mx-auto max-w-3xl px-5 py-12">
        <ul className="grid gap-4">
          {items.map(([title, body]) => (
            <li key={title} className="card-soft p-5">
              <h2 className="font-bold">{title}</h2>
              <p className="mt-1 text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>
      </section>
    </SitePage>
  );
}
