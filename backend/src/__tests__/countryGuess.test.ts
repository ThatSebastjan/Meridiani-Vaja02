import { describe, expect, it } from "vitest";
import { isAcceptedCountryName } from "../countryGuess.js";

describe("isAcceptedCountryName", () => {
  it("ne loči velikih črk, strešic in presledkov", () => {
    expect(isAcceptedCountryName("  slovenija ", ["Slovenija"])).toBe(true);
    expect(isAcceptedCountryName("ceska", ["Češka"])).toBe(true);
    expect(isAcceptedCountryName("bosna  in hercegovina", ["Bosna in Hercegovina"])).toBe(true);
  });

  it("sprejme tudi druga imena", () => {
    expect(isAcceptedCountryName("Holandija", ["Nizozemska", "Holandija"])).toBe(true);
  });

  it("zavrne napačno državo", () => {
    expect(isAcceptedCountryName("Avstrija", ["Avstralija"])).toBe(false);
  });
});
