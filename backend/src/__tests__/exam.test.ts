import { describe, expect, it } from "vitest";
import { EXAM_DURATION_MS, isExamExpired } from "../exam.js";

const start = new Date("2026-11-29T12:00:00Z");
const after = (ms: number) => new Date(start.getTime() + ms);

describe("isExamExpired", () => {
  it("med preverjanjem čas še teče", () => {
    expect(isExamExpired(start, after(60 * 1000))).toBe(false);
  });

  it("tik po izteku upošteva rezervo za zakasnitev omrežja", () => {
    expect(isExamExpired(start, after(EXAM_DURATION_MS + 5 * 1000))).toBe(false);
  });

  it("po izteku časa in rezerve odgovori ne štejejo več", () => {
    expect(isExamExpired(start, after(EXAM_DURATION_MS + 60 * 1000))).toBe(true);
  });
});
