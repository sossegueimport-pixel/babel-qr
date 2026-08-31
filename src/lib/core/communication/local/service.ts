/**
 * CORE / LocalCommunicationService — ponto único da comunicação sem Internet.
 * Escolhe o melhor transporte disponível seguindo LOCAL_TRANSPORT_PREFERENCE.
 * A interface nunca sabe qual tecnologia foi usada.
 */
import { LOCAL_TRANSPORT_PREFERENCE, type TransportId } from "../../connectivity";
import { AppError } from "../../errors";
import { LOCAL_TRANSPORTS } from "./transports";
import type { LocalConnection, LocalMessage, LocalTransport, TransportAvailability } from "./types";

export interface TransportReport {
  transport: TransportId;
  availability: TransportAvailability;
}

function ordered(transports: readonly LocalTransport[]): LocalTransport[] {
  return LOCAL_TRANSPORT_PREFERENCE.map((id) => transports.find((t) => t.id === id)).filter(
    (t): t is LocalTransport => Boolean(t),
  );
}

export const LocalCommunicationService = {
  /** Diagnóstico: o que este aparelho consegue de fato. */
  async capabilities(transports: readonly LocalTransport[] = LOCAL_TRANSPORTS): Promise<TransportReport[]> {
    return Promise.all(
      ordered(transports).map(async (t) => ({ transport: t.id, availability: await t.probe() })),
    );
  },

  /** Melhor transporte disponível, ou null quando nenhum serve neste runtime. */
  async selectTransport(
    transports: readonly LocalTransport[] = LOCAL_TRANSPORTS,
  ): Promise<LocalTransport | null> {
    for (const t of ordered(transports)) {
      const availability = await t.probe();
      if (availability.available) return t;
    }
    return null;
  },

  async connect(
    roomKey: string,
    handlers: { onMessage: (msg: LocalMessage) => void; onPeerPresence?: (p: boolean) => void },
    transports: readonly LocalTransport[] = LOCAL_TRANSPORTS,
  ): Promise<LocalConnection> {
    const transport = await this.selectTransport(transports);
    if (!transport) throw new AppError("provider_unavailable");
    return transport.connect(roomKey, handlers);
  },
};
