/**
 * Eventos de produto do site público.
 * Nunca coleta conteúdo de conversa, áudio ou transcrição — apenas nome do evento
 * e propriedades não sensíveis (segmento, origem do clique, idioma escolhido).
 */
export type AnalyticsEvent =
  | "home_view"
  | "hero_cta_click"
  | "demo_click"
  | "segment_click"
  | "pricing_view"
  | "qr_creation_start"
  | "qr_creation_complete"
  | "merchant_signup"
  | "visitor_demo_start"
  | "language_selected"
  | "pwa_prompt_shown"
  | "pwa_install_click"
  | "pwa_installed";

type Props = Record<string, string | number | boolean | undefined>;

export function track(event: AnalyticsEvent, props: Props = {}) {
  if (typeof window === "undefined") return;
  const payload = { event, ...props, ts: Date.now() };
  const w = window as unknown as {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  };
  w.dataLayer = w.dataLayer ?? [];
  w.dataLayer.push(payload);
  w.gtag?.("event", event, props);
}
