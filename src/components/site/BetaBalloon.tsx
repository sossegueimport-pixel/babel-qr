import { useEffect, useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const DISMISS_KEY = "tt.beta-balloon.dismissed";

/**
 * Aviso de fase de testes, visível só para pessoas.
 * Só é montado depois da hidratação (não existe no HTML inicial que o
 * rastreador baixa) e carrega data-nosnippet para nunca virar trecho de busca.
 */
export function BetaBalloon() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {
      /* armazenamento indisponível: mostra assim mesmo */
    }
    const timer = setTimeout(() => setVisible(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    setVisible(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignora */
    }
  };

  return (
    <aside
      data-nosnippet
      aria-label={t("banner.beta.message")}
      className="fixed bottom-4 right-4 z-50 max-w-[19rem] animate-in fade-in slide-in-from-bottom-4"
    >
      <div className="relative flex gap-3 rounded-2xl border border-border/60 bg-card p-4 pr-9 shadow-lg">
        <MessageCircle className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-sm leading-snug text-muted-foreground">
          {t("banner.beta.message")}{" "}
          <a
            href="mailto:contato@pagcar.com.br"
            className="font-semibold text-foreground underline underline-offset-2 hover:opacity-80"
          >
            {t("banner.beta.cta")}
          </a>
        </p>
        <button
          type="button"
          onClick={dismiss}
          aria-label={t("banner.beta.close")}
          className="absolute right-2 top-2 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
