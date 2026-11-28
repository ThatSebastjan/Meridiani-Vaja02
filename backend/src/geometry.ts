import type { LngLat } from "./scoring.js";

export type Position = number[];
export type Ring = Position[];
export type Polygon = Ring[];

// Oblika pravilnega odgovora: območje (gorovje, nižina, otok) ali črta (reka)
export type AnswerGeometry =
  | { type: "Polygon"; coordinates: Polygon }
  | { type: "MultiPolygon"; coordinates: Polygon[] }
  | { type: "LineString"; coordinates: Position[] }
  | { type: "MultiLineString"; coordinates: Position[][] };

const KM_PER_DEGREE_LAT = 110.574;
const KM_PER_DEGREE_LNG_AT_EQUATOR = 111.32;

export const isInsideRing = ({ lng, lat }: LngLat, ring: Ring) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [lngA, latA] = ring[i];
    const [lngB, latB] = ring[j];
    if (latA > lat !== latB > lat && lng < ((lngB - lngA) * (lat - latA)) / (latB - latA) + lngA) {
      inside = !inside;
    }
  }
  return inside;
};

export const isInsidePolygons = (point: LngLat, polygons: Polygon[]) =>
  polygons.some(([outer, ...holes]) => isInsideRing(point, outer) && !holes.some((hole) => isInsideRing(point, hole)));

// Razlika dolžin v intervalu [-180, 180], da črte čez 180. poldnevnik ne delajo napak
const longitudeDelta = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;

// Razdalja od točke do daljice v ravninski projekciji okoli točke. Za razdalje, ki štejejo pri
// točkovanju (do nekaj sto km), je napaka zanemarljiva, računanje pa je hitro tudi za dolge meje.
const segmentDistanceKm = (point: LngLat, [lngA, latA]: Position, [lngB, latB]: Position) => {
  const kmPerDegreeLng = KM_PER_DEGREE_LNG_AT_EQUATOR * Math.cos((point.lat * Math.PI) / 180);
  const ax = longitudeDelta(point.lng, lngA) * kmPerDegreeLng;
  const ay = (latA - point.lat) * KM_PER_DEGREE_LAT;
  const bx = longitudeDelta(point.lng, lngB) * kmPerDegreeLng;
  const by = (latB - point.lat) * KM_PER_DEGREE_LAT;

  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  // Najbližja točka daljice izhodišču (to je iskani točki), omejena na krajišči
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lengthSquared));
  return Math.hypot(ax + t * dx, ay + t * dy);
};

export const distanceToLinesKm = (point: LngLat, lines: Position[][]) => {
  let nearest = Infinity;
  for (const line of lines) {
    if (line.length === 1) {
      nearest = Math.min(nearest, segmentDistanceKm(point, line[0], line[0]));
    }
    for (let i = 1; i < line.length; i++) {
      nearest = Math.min(nearest, segmentDistanceKm(point, line[i - 1], line[i]));
    }
  }
  return nearest;
};

const polygonsOf = (geometry: AnswerGeometry): Polygon[] =>
  geometry.type === "Polygon" ? [geometry.coordinates] : geometry.type === "MultiPolygon" ? geometry.coordinates : [];

const linesOf = (geometry: AnswerGeometry): Position[][] => {
  switch (geometry.type) {
    case "LineString":
      return [geometry.coordinates];
    case "MultiLineString":
      return geometry.coordinates;
    default:
      return polygonsOf(geometry).flat();
  }
};

export const isAreaGeometry = (geometry: AnswerGeometry) =>
  geometry.type === "Polygon" || geometry.type === "MultiPolygon";

// 0 km znotraj območja, sicer razdalja do roba območja ali do črte
export const distanceToGeometryKm = (point: LngLat, geometry: AnswerGeometry) =>
  isAreaGeometry(geometry) && isInsidePolygons(point, polygonsOf(geometry))
    ? 0
    : distanceToLinesKm(point, linesOf(geometry));
