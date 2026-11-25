import { describe, expect, it } from "vitest";
import { CONTINENTS, countriesGeoJson, isContinent, isInsideCountry } from "../countryShapes.js";

const countryNames = (continent?: (typeof CONTINENTS)[number]) =>
  countriesGeoJson(continent).features.map(({ properties }) => properties.country);

describe("countriesGeoJson", () => {
  it("brez celine vrne države vseh celin", () => {
    expect(countryNames().length).toBeGreaterThan(200);
  });

  it("vsaka celina ima vsaj eno državo", () => {
    for (const continent of CONTINENTS) {
      expect(countryNames(continent).length).toBeGreaterThan(0);
    }
  });

  it("razvrsti države po celinah", () => {
    expect(countryNames("Europe")).toContain("Slovenia");
    expect(countryNames("Asia")).toContain("Japan");
    expect(countryNames("Africa")).not.toContain("Slovenia");
  });

  it("Ciper je tudi del Evrope", () => {
    expect(countryNames("Europe")).toContain("Cyprus");
    expect(countryNames("Asia")).toContain("Cyprus");
  });
});

describe("isContinent", () => {
  it("sprejme samo znane celine", () => {
    expect(isContinent("Europe")).toBe(true);
    expect(isContinent("Atlantis")).toBe(false);
    expect(isContinent(undefined)).toBe(false);
  });
});

describe("svetovni obrisi", () => {
  it("prepoznajo točke izven Evrope", () => {
    expect(isInsideCountry({ lng: 139.69, lat: 35.69 }, "Japan")).toBe(true);
    expect(isInsideCountry({ lng: -47.88, lat: -15.79 }, "Brazil")).toBe(true);
  });

  it("Severni Ciper šteje kot del Cipra", () => {
    expect(isInsideCountry({ lng: 33.6, lat: 35.25 }, "Cyprus")).toBe(true);
  });
});
