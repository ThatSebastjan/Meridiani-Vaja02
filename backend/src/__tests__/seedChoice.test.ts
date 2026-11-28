import { describe, expect, it } from "vitest";
import { mediaError } from "../questionMedia.js";
import { seedQuestions } from "../db/seedQuestions.js";

const choiceQuestions = seedQuestions.filter(({ answerKind }) => answerKind === "choice");
const CHOICE_CATEGORIES = new Set(["climate", "soils", "population", "concepts"]);

describe("vprašanja z izbiro", () => {
  it("obstajajo", () => {
    expect(choiceQuestions.length).toBeGreaterThan(0);
  });

  it("imajo pravilen odgovor med vsaj tremi različnimi možnostmi", () => {
    for (const { id, answer, options } of choiceQuestions) {
      expect(options, `vprašanje ${id}`).toContain(answer);
      expect(new Set(options).size, `vprašanje ${id}`).toBe(options!.length);
      expect(options!.length, `vprašanje ${id}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("imajo veljavno gradivo", () => {
    for (const { id, media } of choiceQuestions) {
      if (media) expect(mediaError(media), `vprašanje ${id}`).toBeNull();
    }
  });

  it("so v kategorijah za izbiro, druga vprašanja pa ne", () => {
    for (const { id, category, answerKind } of seedQuestions) {
      expect(CHOICE_CATEGORIES.has(category) === (answerKind === "choice"), `vprašanje ${id}`).toBe(true);
    }
  });

  it("številke vprašanj so enolične", () => {
    const ids = seedQuestions.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("mediaError", () => {
  it("zazna napačen klimogram", () => {
    expect(
      mediaError({ type: "climateChart", place: "X", temperature: [1, 2], precipitation: [1, 2] }),
    ).not.toBeNull();
  });

  it("zazna piramido, ki se ne sešteje v 100 %", () => {
    const groups = Array.from({ length: 5 }, (_, index) => ({ age: String(index), male: 1, female: 1 }));
    expect(mediaError({ type: "populationPyramid", groups })).toMatch(/100/);
  });

  it("zazna označen horizont, ki ga ni v profilu", () => {
    expect(
      mediaError({
        type: "soilProfile",
        horizons: [
          { code: "A", depthCm: 20, color: "#000000" },
          { code: "B", depthCm: 60, color: "#ffffff" },
        ],
        highlighted: "E",
      }),
    ).not.toBeNull();
  });
});
