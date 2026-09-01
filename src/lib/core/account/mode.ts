/**
 * CORE / AccountMode — conta única com dois modos de uso.
 *
 * Não existe "conta de turista" e "conta de comerciante": existe uma conta
 * com um modo atual. O modo muda o que aparece, nunca a identidade nem a
 * sessão. A decisão é sempre resolvida no servidor (ver mode.server.ts).
 */
export type AccountMode = "tourist" | "merchant";

export const ACCOUNT_MODES: readonly AccountMode[] = ["tourist", "merchant"] as const;

export function isAccountMode(value: unknown): value is AccountMode {
  return value === "tourist" || value === "merchant";
}

export interface AccountModeState {
  /** Modos que esta conta pode assumir agora. */
  available: AccountMode[];
  /** Modo ativo, sempre um dos disponíveis. */
  current: AccountMode;
  /** Há mais de um modo para alternar. */
  canSwitch: boolean;
  /** Precisa cadastrar estabelecimento para virar comerciante. */
  needsMerchantSetup: boolean;
}

/**
 * Turista é sempre possível (qualquer conta pode viajar e comprar pacote).
 * Comerciante só quando existe vínculo real com um estabelecimento.
 */
export function resolveAccountMode(input: {
  stored: string | null | undefined;
  hasMerchant: boolean;
}): AccountModeState {
  const available: AccountMode[] = input.hasMerchant ? ["tourist", "merchant"] : ["tourist"];
  const stored = isAccountMode(input.stored) ? input.stored : null;
  const current = stored && available.includes(stored) ? stored : input.hasMerchant ? "merchant" : "tourist";
  return {
    available,
    current,
    canSwitch: available.length > 1,
    needsMerchantSetup: !input.hasMerchant,
  };
}

export function modeLabel(mode: AccountMode): string {
  return mode === "merchant" ? "Comerciante" : "Turista";
}
