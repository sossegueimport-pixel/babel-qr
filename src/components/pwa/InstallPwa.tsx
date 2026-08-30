import { useCallback, useEffect, useState } from "react";
import { track } from "@/lib/analytics";

type BipEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferred: BipEvent | null = null;
const listeners = new Set<(v: boolean) => void>();

function setAvailable(v: boolean) {
  listeners.forEach((l) => l(v));
}

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    // iOS Safari
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function isIos() {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

/** Estado compartilhado do prompt de instalação do PWA. */
export function useInstallPwa() {
  const [available, setAvail] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    setInstalled(isStandalone());
    setIos(isIos() && !isStandalone());
    setAvail(deferred !== null);

    const onListener = (v: boolean) => setAvail(v);
    listeners.add(onListener);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      deferred = e as BipEvent;
      setAvailable(true);
    };
    const onInstalled = () => {
      deferred = null;
      setAvailable(false);
      setInstalled(true);
      track("pwa_installed");
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      listeners.delete(onListener);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = useCallback(async (surface: string) => {
    if (!deferred) return "unavailable" as const;
    track("pwa_install_click", { surface });
    await deferred.prompt();
    const choice = await deferred.userChoice;
    deferred = null;
    setAvailable(false);
    return choice.outcome;
  }, []);

  return { canInstall: available, installed, ios, install };
}

/** Botão inline para instalar o app (usado no menu, no QR e nos painéis). */
export function InstallButton({
  surface,
  className = "btn-base btn-secondary",
  label = "Instalar o app",
}: {
  surface: string;
  className?: string;
  label?: string;
}) {
  const { canInstall, installed, ios, install } = useInstallPwa();
  if (installed) return null;
  if (!canInstall && !ios) return null;

  if (ios && !canInstall) {
    return (
      <span className="text-xs text-muted-foreground">
        No iPhone: toque em Compartilhar e depois em “Adicionar à Tela de Início”.
      </span>
    );
  }

  return (
    <button type="button" className={className} onClick={() => void install(surface)}>
      {label}
    </button>
  );
}

const DISMISS_KEY = "tt.pwa.banner.dismissed";

/** Banner global e discreto convidando a instalar o PWA. */
export function InstallBanner() {
  const { canInstall, installed, ios, install } = useInstallPwa();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  useEffect(() => {
    if (canInstall && !dismissed && !installed) track("pwa_prompt_shown");
  }, [canInstall, dismissed, installed]);

  if (installed || dismissed || (!canInstall && !ios)) return null;

  function close() {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="fixed inset-x-3 bottom-3 z-50 print:hidden">
      <div className="card-soft mx-auto flex max-w-xl items-center gap-3 bg-card/95 p-3 shadow-lg backdrop-blur">
        <img
          src="/icons/icon-192.png"
          alt=""
          width={40}
          height={40}
          loading="lazy"
          className="h-10 w-10 rounded-xl"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Instalar o TouristTalk</p>
          <p className="text-xs text-muted-foreground">
            {ios && !canInstall
              ? "Toque em Compartilhar e em “Adicionar à Tela de Início”."
              : "Acesse o QR, sua conta e o atendimento direto da tela inicial."}
          </p>
        </div>
        {canInstall && (
          <button
            type="button"
            className="btn-base btn-primary px-3 py-2 text-sm"
            onClick={() => void install("banner")}
          >
            Instalar
          </button>
        )}
        <button
          type="button"
          aria-label="Fechar"
          onClick={close}
          className="rounded-md px-2 py-1 text-sm text-muted-foreground"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
