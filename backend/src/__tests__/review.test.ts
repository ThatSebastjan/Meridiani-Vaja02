import { describe, expect, it } from "vitest";
import { MAX_BOX, nextReview } from "../review.js";

const now = new Date("2026-11-29T12:00:00Z");
const daysUntil = (date: Date) => (date.getTime() - now.getTime()) / (24 * 60 * 60 * 1000);

describe("nextReview", () => {
  it("napačen odgovor vrne vprašanje v prvi predalček za takojšnjo ponovitev", () => {
    const { box, dueAt } = nextReview(4, "no", now);
    expect(box).toBe(1);
    expect(daysUntil(dueAt)).toBe(0);
  });

  it("pravilen odgovor na novo vprašanje ga ne da takoj v ponavljanje", () => {
    const { box, dueAt } = nextReview(null, "yes", now);
    expect(box).toBe(2);
    expect(daysUntil(dueAt)).toBeGreaterThan(0);
  });

  it("pravilen odgovor premakne vprašanje višje in podaljša razmik", () => {
    const second = nextReview(1, "yes", now);
    const third = nextReview(2, "yes", now);
    expect(second.box).toBe(2);
    expect(third.box).toBe(3);
    expect(daysUntil(third.dueAt)).toBeGreaterThan(daysUntil(second.dueAt));
  });

  it("predalček ne preseže največjega", () => {
    expect(nextReview(MAX_BOX, "yes", now).box).toBe(MAX_BOX);
  });

  it("delno pravilen odgovor obdrži predalček", () => {
    expect(nextReview(3, "partially", now).box).toBe(3);
    expect(nextReview(null, "partially", now).box).toBe(1);
  });
});
