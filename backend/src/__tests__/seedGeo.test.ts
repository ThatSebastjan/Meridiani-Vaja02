import { describe, expect, it } from "vitest";
import { countriesGeoJson } from "../countryShapes.js";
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
});
