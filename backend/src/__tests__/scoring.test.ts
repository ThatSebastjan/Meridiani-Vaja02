import { describe, expect, it } from "vitest";
import { MAX_POINTS, pointsForDistance, scoreAnswer, scoreCountryAnswer } from "../scoring.js";

const ljubljana = { lng: 14.5058, lat: 46.0569 };
const zagreb = { lng: 15.9819, lat: 45.815 };
const paris = { lng: 2.3522, lat: 48.8566 };

describe("pointsForDistance", () => {
  it("da vse točke do 25 km", () => {
    expect(pointsForDistance(0)).toBe(MAX_POINTS);
    expect(pointsForDistance(25)).toBe(MAX_POINTS);
  });

  it("z razdaljo točke padajo", () => {
    expect(pointsForDistance(100)).toBeLessThan(MAX_POINTS);
    expect(pointsForDistance(1000)).toBeLessThan(pointsForDistance(100));
    expect(pointsForDistance(5000)).toBeGreaterThanOrEqual(0);
  });
});

describe("scoreAnswer", () => {
  it("isto mesto je pravilen odgovor", () => {
    expect(scoreAnswer(ljubljana, ljubljana)).toEqual({ distanceKm: 0, correctness: "yes", points: MAX_POINTS });
  });

  it("izračuna razdaljo Ljubljana–Zagreb in jo oceni kot delno pravilno", () => {
    const result = scoreAnswer(ljubljana, zagreb);
    expect(result.distanceKm).toBeGreaterThan(110);
    expect(result.distanceKm).toBeLessThan(125);
    expect(result.correctness).toBe("partially");
  });

  it("oddaljen odgovor je napačen", () => {
    expect(scoreAnswer(ljubljana, paris).correctness).toBe("no");
  });
});

describe("scoreCountryAnswer", () => {
  it("klik znotraj države da vse točke", () => {
    expect(scoreCountryAnswer(ljubljana, ljubljana, "Slovenia")).toEqual({
      distanceKm: 0,
      correctness: "yes",
      points: MAX_POINTS,
    });
  });

  it("klik zunaj države se točkuje po razdalji do meje", () => {
    const result = scoreCountryAnswer(zagreb, ljubljana, "Slovenia");
    expect(result.distanceKm).toBeGreaterThan(0);
    expect(result.distanceKm).toBeLessThan(50);
    expect(result.points).toBeLessThan(MAX_POINTS + 1);
  });

  it("neznana država vrže napako", () => {
    expect(() => scoreCountryAnswer(ljubljana, ljubljana, "Atlantida")).toThrow();
  });
});
