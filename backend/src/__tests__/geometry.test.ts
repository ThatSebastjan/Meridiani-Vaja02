import { describe, expect, it } from "vitest";
import { answerShape, answerShapeIds } from "../answerShapes.js";
import { distanceToGeometryKm, distanceToLinesKm, type AnswerGeometry } from "../geometry.js";
import { MAX_POINTS, scoreGeometryAnswer } from "../scoring.js";

// Kvadrat 1° × 1° okoli Ljubljane
const square: AnswerGeometry = {
  type: "Polygon",
  coordinates: [
    [
      [14, 46],
      [15, 46],
      [15, 47],
      [14, 47],
      [14, 46],
    ],
  ],
};

const meridian: AnswerGeometry = {
  type: "LineString",
  coordinates: [
    [15, 40],
    [15, 50],
  ],
};

describe("distanceToGeometryKm", () => {
  it("znotraj območja je razdalja 0", () => {
    expect(distanceToGeometryKm({ lng: 14.5, lat: 46.5 }, square)).toBe(0);
  });

  it("zunaj območja meri do roba", () => {
    // 0,5° severno od roba je približno 55 km
    expect(distanceToGeometryKm({ lng: 14.5, lat: 47.5 }, square)).toBeCloseTo(55.3, 0);
  });

  it("pri črti meri pravokotno na daljico, ne samo do krajišč", () => {
    // 1° vzhodno pri 45° širine je približno 79 km, krajišči sta več kot 500 km stran
    expect(distanceToGeometryKm({ lng: 16, lat: 45 }, meridian)).toBeCloseTo(78.7, 0);
  });

  it("deluje čez 180. poldnevnik", () => {
    expect(distanceToLinesKm({ lng: 179.9, lat: 0 }, [[[-179.9, -1], [-179.9, 1]]])).toBeLessThan(25);
  });
});

describe("scoreGeometryAnswer", () => {
  it("klik v območje da vse točke", () => {
    expect(scoreGeometryAnswer({ lng: 14.5, lat: 46.5 }, square)).toEqual({
      distanceKm: 0,
      correctness: "yes",
      points: MAX_POINTS,
    });
  });

  it("klik ob reki je pravilen", () => {
    const result = scoreGeometryAnswer({ lng: 15.2, lat: 45 }, meridian);
    expect(result.correctness).toBe("yes");
  });
});

describe("obrisi iz Natural Earth", () => {
  it("Ljubljana leži v Alpah ali blizu njih, Pariz ne", () => {
    expect(distanceToGeometryKm({ lng: 14.51, lat: 46.06 }, answerShape("alpe"))).toBeLessThan(50);
    expect(distanceToGeometryKm({ lng: 2.35, lat: 48.86 }, answerShape("alpe"))).toBeGreaterThan(300);
  });

  it("Dunaj, Budimpešta in Beograd so ob Donavi", () => {
    for (const city of [
      { lng: 16.37, lat: 48.21 },
      { lng: 19.04, lat: 47.5 },
      { lng: 20.45, lat: 44.82 },
    ]) {
      expect(distanceToGeometryKm(city, answerShape("donava"))).toBeLessThan(15);
    }
  });

  it("Palermo je na Siciliji", () => {
    expect(distanceToGeometryKm({ lng: 13.36, lat: 38.12 }, answerShape("sicilija"))).toBe(0);
  });

  it("vsaka oblika ima koordinate", () => {
    for (const id of answerShapeIds()) {
      expect(answerShape(id).coordinates.length).toBeGreaterThan(0);
    }
  });
});
