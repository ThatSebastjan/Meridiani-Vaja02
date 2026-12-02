import { describe, expect, it } from "vitest";
import { computeProgress, type LatestAnswer, type TopicInfo } from "../progress.js";

const topics: TopicInfo[] = [
  { id: "a", name: "Sklop A", themeId: "t1", themeName: "Tema 1", questionCount: 4 },
  { id: "b", name: "Sklop B", themeId: "t1", themeName: "Tema 1", questionCount: 2 },
  { id: "c", name: "Sklop C", themeId: "t2", themeName: "Tema 2", questionCount: 4 },
];

const answers = (topicId: string, ...correctness: LatestAnswer["correctness"][]) =>
  correctness.map((value) => ({ topicId, correctness: value }));

describe("computeProgress", () => {
  it("brez odgovorov je vse na 0", () => {
    const progress = computeProgress(topics, []);
    expect(progress.readiness).toBe(0);
    expect(progress.weakSpots).toEqual([]);
    expect(progress.themes[0].topics[0]).toMatchObject({ mastery: 0, accuracy: null, answeredCount: 0 });
  });

  it("obvladanost šteje delež vseh vprašanj sklopa, delno pravilen pa pol", () => {
    const progress = computeProgress(topics, answers("a", "yes", "partially"));
    const topicA = progress.themes[0].topics.find(({ id }) => id === "a")!;
    expect(topicA.mastery).toBe(38); // 1,5 od 4
    expect(topicA.accuracy).toBe(75); // 1,5 od 2 odgovorjenih
  });

  it("združi sklope po temah v vrstnem redu", () => {
    const progress = computeProgress(topics, []);
    expect(progress.themes.map(({ id, topics: themeTopics }) => [id, themeTopics.length])).toEqual([
      ["t1", 2],
      ["t2", 1],
    ]);
  });

  it("šibke točke so sklopi z nizko uspešnostjo in dovolj odgovori, najslabši prvi", () => {
    const progress = computeProgress(topics, [
      ...answers("a", "no", "no", "yes"),
      ...answers("b", "yes", "yes"),
      ...answers("c", "no", "no"),
      // En sam odgovor še ne pomeni šibke točke
    ]);
    expect(progress.weakSpots.map(({ id }) => id)).toEqual(["c", "a"]);
  });

  it("pripravljenost upošteva vso snov", () => {
    const progress = computeProgress(topics, [...answers("a", "yes", "yes", "yes", "yes"), ...answers("b", "yes")]);
    expect(progress.readiness).toBe(50); // 5 od 10
    expect(progress.correctCount).toBe(5);
  });
});
