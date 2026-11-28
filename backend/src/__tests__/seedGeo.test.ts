import { describe, expect, it } from "vitest";
import { countriesGeoJson, isInsideCountry, nearestCountryBoundaryDistance } from "../countryShapes.js";
import { distanceToGeometryKm } from "../geometry.js";
import { seedGuessCountries } from "../db/seedGuessCountries.js";
import { seedQuestions } from "../db/seedQuestions.js";

const mapNames = new Set(countriesGeoJson().features.map(({ properties }) => properties.country));

describe("seed in obrisi držav", () => {
  it("vsaka država iz vprašanj ima obris", () => {
    const missing = seedQuestions.flatMap(({ country }) => (country && !mapNames.has(country) ? [country] : []));
    expect(missing).toEqual([]);
  });

  it("vsaka država za ugibanje ima obris", () => {
    const missing = seedGuessCountries.flatMap(({ mapCountries }) => mapCountries.filter((name) => !mapNames.has(name)));
    expect(missing).toEqual([]);
  });

  it("vprašanja z obliko imajo pravo vrsto odgovora", () => {
    for (const question of seedQuestions) {
      if (question.answerKind === "area") {
        expect(question.answerGeometry?.type).toMatch(/Polygon$/);
      } else if (question.answerKind === "line") {
        expect(question.answerGeometry?.type).toMatch(/LineString$/);
      } else {
        expect(question.answerGeometry).toBeNull();
      }
    }
  });

  it("odgovor country ima vedno državo", () => {
    expect(seedQuestions.filter(({ answerKind, country }) => answerKind === "country" && !country)).toEqual([]);
  });

  // Oznaka pravilnega odgovora mora biti na obliki, sicer je v vsebini verjetno napaka v koordinatah
  it("oznaka vprašanja z obliko leži na obliki ali tik ob njej", () => {
    const far = seedQuestions.filter(
      ({ answerGeometry, lng, lat }) => answerGeometry && distanceToGeometryKm({ lng, lat }, answerGeometry) > 60,
    );
    expect(far.map(({ id }) => id)).toEqual([]);
  });

  // Mikrodržave (Monako, Vatikan) so v podatkih 1:50m le nekaj točk, zato je dovolj, da je oznaka tik ob meji
  it("oznaka vprašanja z državo leži v tej državi", () => {
    const outside = seedQuestions.filter(
      ({ answerKind, country, lng, lat }) =>
        answerKind === "country" &&
        country &&
        !isInsideCountry({ lng, lat }, country) &&
        nearestCountryBoundaryDistance({ lng, lat }, country) > 2,
    );
    expect(outside.map(({ id }) => id)).toEqual([]);
  });
});
