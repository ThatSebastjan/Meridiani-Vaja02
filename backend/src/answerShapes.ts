import { readFileSync } from "node:fs";
import type { AnswerGeometry } from "./geometry.js";

interface ShapeData {
  features: { properties: { id: string }; geometry: AnswerGeometry }[];
}

// Obrisi gorovij, nižin, polotokov, otokov in tokovi rek iz Natural Earth (scripts/buildAnswerShapes.ts)
const shapeData: ShapeData = JSON.parse(
  readFileSync(new URL("./data/answerShapes.geo.json", import.meta.url), "utf8"),
);

const shapes = new Map(shapeData.features.map(({ properties, geometry }) => [properties.id, geometry]));

export const answerShapeIds = () => [...shapes.keys()];

export const answerShape = (id: string): AnswerGeometry => {
  const geometry = shapes.get(id);
  if (!geometry) {
    throw new Error(`Oblika ${id} ne obstaja v answerShapes.geo.json`);
  }
  return geometry;
};
