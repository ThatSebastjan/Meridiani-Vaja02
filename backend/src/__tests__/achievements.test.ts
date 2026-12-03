import { describe, expect, it } from "vitest";
import { computeStreak, dailyQuestionIds, dayKey, evaluateBadges, type PlayerStats } from "../achievements.js";

describe("dayKey", () => {
  it("uporablja slovenski čas", () => {
    // 23.30 UTC je v Sloveniji pozimi že naslednji dan
    expect(dayKey(new Date("2026-11-29T23:30:00Z"))).toBe("2026-11-30");
  });
});

describe("computeStreak", () => {
  it("šteje zaporedne dni do danes", () => {
    expect(computeStreak(["2026-11-27", "2026-11-28", "2026-11-29"], "2026-11-29")).toEqual({
      current: 3,
      best: 3,
      playedToday: true,
    });
  });

  it("niz velja, če je dijak igral včeraj, danes pa še ne", () => {
    expect(computeStreak(["2026-11-27", "2026-11-28"], "2026-11-29").current).toBe(2);
  });

  it("vrzel prekine niz, najboljši niz ostane", () => {
    const streak = computeStreak(["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-28"], "2026-11-29");
    expect(streak.current).toBe(1);
    expect(streak.best).toBe(3);
  });

  it("niz čez konec meseca", () => {
    expect(computeStreak(["2026-10-31", "2026-11-01"], "2026-11-01").current).toBe(2);
  });

  it("brez iger ni niza", () => {
    expect(computeStreak([], "2026-11-29")).toEqual({ current: 0, best: 0, playedToday: false });
  });
});

describe("dailyQuestionIds", () => {
  const ids = Array.from({ length: 50 }, (_, index) => index + 1);

  it("isti dan da vsem ista vprašanja, ne glede na vrstni red", () => {
    expect(dailyQuestionIds("2026-11-29", ids)).toEqual(dailyQuestionIds("2026-11-29", [...ids].reverse()));
  });

  it("različna dneva dasta različen izziv", () => {
    expect(dailyQuestionIds("2026-11-29", ids)).not.toEqual(dailyQuestionIds("2026-11-30", ids));
  });

  it("vrne 5 različnih vprašanj", () => {
    expect(new Set(dailyQuestionIds("2026-11-29", ids)).size).toBe(5);
  });
});

describe("evaluateBadges", () => {
  const none: PlayerStats = {
    finishedGames: 0,
    perfectGames: 0,
    bestStreak: 0,
    dailyChallenges: 0,
    topicsPlayed: 0,
    masteredTopics: 0,
    passedExams: 0,
  };

  it("brez iger ni značk", () => {
    expect(evaluateBadges(none).every(({ earned }) => !earned)).toBe(true);
  });

  it("podeli značke ob doseženem cilju in pokaže napredek do naslednjih", () => {
    const badges = evaluateBadges({ ...none, finishedGames: 4, bestStreak: 3 });
    expect(badges.find(({ id }) => id === "prvi-korak")?.earned).toBe(true);
    expect(badges.find(({ id }) => id === "niz-3")?.earned).toBe(true);
    expect(badges.find(({ id }) => id === "vztrajnost")).toMatchObject({ earned: false, progress: 4, target: 10 });
  });
});
