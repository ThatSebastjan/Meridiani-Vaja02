import { describe, expect, it } from "vitest";
import { toPublicQuestion } from "../publicQuestions.js";

const question = {
  id: 1,
  prompt: "Kateri podnebni tip prikazuje klimogram?",
  options: ["A", "B", "C", "D"],
  media: {
    type: "climateChart" as const,
    place: "Ljubljana",
    temperature: Array(12).fill(10),
    precipitation: Array(12).fill(50),
  },
};

describe("toPublicQuestion", () => {
  it("skrije kraj klimograma, ki bi izdal odgovor", () => {
    const result = toPublicQuestion(question);
    expect(result.media).toMatchObject({ type: "climateChart", place: "" });
    // Izvirni podatki ostanejo nespremenjeni
    expect(question.media.place).toBe("Ljubljana");
  });

  it("premeša možnosti, ne da bi katero izgubil", () => {
    const result = toPublicQuestion(question);
    expect([...result.options!].sort()).toEqual(["A", "B", "C", "D"]);
  });

  it("vprašanja brez možnosti in gradiva ostanejo brez njih", () => {
    expect(toPublicQuestion({ id: 2, options: null, media: null })).toMatchObject({ options: null, media: null });
  });
});
