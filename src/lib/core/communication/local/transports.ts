/**
 * Transportes locais concretos. Cada um declara honestamente o que consegue
 * fazer no runtime atual. Não criamos gambiarra nem prometemos capacidade que
 * o navegador não entrega — quando não é possível, o motivo é
 * `requires_native_app` e a camada nativa futura implementa o mesmo contrato.
 */
import { AppError } from "../../errors";
import type { LocalTransport, TransportAvailability } from "./types";

function unsupported(reason: TransportAvailability["reason"], runtimes: TransportAvailability["runtimes"]) {
  return { available: false, reason, runtimes } as TransportAvailability;
}

/** Wi-Fi da mesma rede: viável no navegador via sinalização local (futuro WebRTC LAN). */
export const wifiLocalTransport: LocalTransport = {
  id: "wifi_local",
  async probe() {
    const hasRtc = typeof RTCPeerConnection !== "undefined";
    if (!hasRtc) return unsupported("unsupported_platform", ["native"]);
    // Sem servidor de sinalização alcançável, dois aparelhos na mesma rede
    // ainda não se descobrem sozinhos a partir do navegador.
    return unsupported("requires_native_app", ["pwa", "native"]);
  },
  async connect() {
    throw new AppError("provider_unavailable");
  },
};

/** Wi-Fi Direct: não existe API no navegador. */
export const wifiDirectTransport: LocalTransport = {
  id: "wifi_direct",
  async probe() {
    return unsupported("requires_native_app", ["native"]);
  },
  async connect() {
    throw new AppError("provider_unavailable");
  },
};

/**
 * Bluetooth: Web Bluetooth é GATT central-only, exige gesto do usuário e não
 * existe no iOS/Safari. Não serve para conversa par a par no navegador.
 */
export const bluetoothTransport: LocalTransport = {
  id: "bluetooth",
  async probe() {
    const hasWebBluetooth =
      typeof navigator !== "undefined" && "bluetooth" in (navigator as unknown as object);
    return unsupported(hasWebBluetooth ? "requires_native_app" : "unsupported_platform", ["native"]);
  },
  async connect() {
    throw new AppError("provider_unavailable");
  },
};

export const LOCAL_TRANSPORTS: readonly LocalTransport[] = [
  wifiLocalTransport,
  wifiDirectTransport,
  bluetoothTransport,
];
