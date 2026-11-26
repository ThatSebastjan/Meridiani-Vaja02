import { describe, expect, it } from "vitest";
import { seedQuestions } from "../db/seedQuestions.js";
import { seedThemes, seedTopics } from "../db/seedTopics.js";

const themeIds = new Set(seedThemes.map(({ id }) => id));
const topicIds = new Set(seedTopics.map(({ id }) => id));

describe("teme in sklopi", () => {
  it("imajo enolične oznake", () => {
    expect(themeIds.size).toBe(seedThemes.length);
    expect(topicIds.size).toBe(seedTopics.length);
  });

  it("vsak sklop spada v obstoječo temo", () => {
    expect(seedTopics.filter(({ themeId }) => !themeIds.has(themeId))).toEqual([]);
  });

  it("vsaka tema ima vsaj en sklop", () => {
    for (const { id } of seedThemes) {
      expect(seedTopics.some(({ themeId }) => themeId === id)).toBe(true);
    }
  });
});

describe("vprašanja in sklopi", () => {
  it("vsako vprašanje za igro na zemljevidu ima obstoječ sklop", () => {
    const withoutTopic = seedQuestions.filter(
      ({ category, topicId }) => category !== "guess_country" && (!topicId || !topicIds.has(topicId)),
    );
    expect(withoutTopic.map(({ id }) => id)).toEqual([]);
  });

  it("vprašanja za Ugotovi državo nimajo sklopa", () => {
    expect(seedQuestions.filter(({ category, topicId }) => category === "guess_country" && topicId)).toEqual([]);
  });
});
