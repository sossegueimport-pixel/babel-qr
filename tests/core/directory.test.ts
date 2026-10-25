import { describe, expect, it } from "vitest";
import { DESTINATIONS, distanceKm, formatDistance, searchDestinations, sortByDistance } from "@/lib/directory/destinations";

describe("vitrine — destinos", () => {
  it("Rio → São Paulo ≈ 360 km", () => {
    const rio = DESTINATIONS.find((d) => d.slug === "rio-copacabana")!;
    const sp = DESTINATIONS.find((d) => d.slug === "sao-paulo-paulista")!;
    const km = distanceKm(rio, sp);
    expect(km).toBeGreaterThan(330);
    expect(km).toBeLessThan(380);
  });
  it("ordena o mais próximo primeiro", () => {
    expect(sortByDistance({ lat: -25.6, lng: -54.5 })[0].d.slug).toBe("foz-do-iguacu");
  });
  it("busca ignora acentos e maiúsculas", () => {
    expect(searchDestinations("FLORIANOPOLIS")[0].slug).toBe("florianopolis");
    expect(searchDestinations("pão de açúcar")[0].slug).toBe("rio-copacabana");
  });
  it("formata metros abaixo de 1 km", () => {
    expect(formatDistance(0.45)).toBe("450 m");
  });
});
