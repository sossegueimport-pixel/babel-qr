import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, SitePage } from "@/components/site/SiteShell";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacidade — Talk Global QR Translator" },
      {
        name: "description",
        content:
          "Como a Talk Global trata dados: nenhum áudio, vídeo ou transcrição é armazenado; apenas metadados mínimos de uso.",
      },
      { property: "og:title", content: "Privacidade — Talk Global" },
      { property: "og:description", content: "Política de privacidade e retenção de dados da Talk Global." },
    ],
    links: [{ rel: "canonical", href: "https://touristtalk.com.br/privacy" }],
  }),
  component: Privacy,
});

const ITEMS_PT = [
  ["Nenhum áudio ou vídeo é armazenado", "A tradução acontece em tempo real e o áudio não é gravado."],
  ["Nenhuma transcrição é guardada", "O texto reconhecido existe apenas durante a sessão, na memória do dispositivo."],
  ["Dados mínimos de uso", "Guardamos duração, idiomas e horários da sessão para medir consumo e faturar o comerciante."],
  ["Turista não é identificado", "Não pedimos cadastro, e-mail, telefone, cartão ou localização precisa do turista."],
  ["Direitos do titular", "Comerciantes podem solicitar exportação ou exclusão dos seus dados pelo e-mail de suporte."],
];

function Privacy() {
  const { t } = useI18n();
  return (
    <SitePage>
      <PageIntro title={t("page.privacy.title")} />
      <section className="mx-auto max-w-3xl px-5 py-12">
        <ul className="grid gap-4">
          {ITEMS_PT.map(([title, body]) => (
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
