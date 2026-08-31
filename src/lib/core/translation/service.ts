/**
 * CORE / TranslationService — a interface fala só com este serviço.
 * Online first: se há Internet e o provedor online está pronto, usa o Azure.
 * Sem Internet, cai para o provedor offline SE houver licença válida e pacote
 * instalado. Nunca há "gambiarra" de motor dentro de tela.
 */
import { decideMode, type ConnectivitySnapshot } from "../connectivity";
import { AppError } from "../errors";
import type { OfflineTranslationProvider, TranslationProvider, TranslationResult } from "./types";

export interface TranslationRouting {
  online?: TranslationProvider | null;
  offline?: OfflineTranslationProvider | null;
}

export interface RouteContext {
  connectivity: ConnectivitySnapshot;
  /** Resultado de verifyOfflineLicense — obrigatório para usar offline. */
  offlineLicenseValid?: boolean;
}

export const TranslationService = {
  async resolveProvider(
    routing: TranslationRouting,
    ctx: RouteContext,
  ): Promise<TranslationProvider> {
    const { mode } = decideMode(ctx.connectivity);

    if (mode === "online" && routing.online && (await routing.online.isReady())) {
      return routing.online;
    }

    if (!routing.offline) throw new AppError("provider_unavailable");
    if (!ctx.offlineLicenseValid) throw new AppError("quota_exceeded");
    if (!(await routing.offline.isReady())) throw new AppError("provider_unavailable");
    return routing.offline;
  },

  async translate(
    routing: TranslationRouting,
    ctx: RouteContext,
    req: { text: string; fromLanguage: string; toLanguage: string },
  ): Promise<TranslationResult> {
    const provider = await this.resolveProvider(routing, ctx);
    return provider.translate(req);
  },
};
