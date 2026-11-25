// Iz Natural Earth (1:50m, javna domena) pripravi src/data/world.geo.json.
// Prenos: https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_0_countries.geojson
// Zagon: npx tsx scripts/buildWorldGeo.ts <pot-do-ne_50m_admin_0_countries.geojson>
import { readFileSync, writeFileSync } from "node:fs";

type Position = number[];
type Geometry =
  | { type: "Polygon"; coordinates: Position[][] }
  | { type: "MultiPolygon"; coordinates: Position[][][] };

interface SourceFeature {
  properties: Record<string, string | number | null>;
  geometry: Geometry | null;
}

// Približno 100 m natančnosti, kar je za igro dovolj in datoteko skoraj prepolovi
const PRECISION = 3;

const round = (value: number) => Number(value.toFixed(PRECISION));

const roundRing = (ring: Position[]) => {
  const rounded: Position[] = [];
  for (const [lng, lat] of ring) {
    const point = [round(lng), round(lat)];
    const previous = rounded[rounded.length - 1];
    // Po zaokroževanju sosednje točke pogosto sovpadajo, podvojene so odveč
    if (!previous || previous[0] !== point[0] || previous[1] !== point[1]) {
      rounded.push(point);
    }
  }
  return rounded;
};

const roundGeometry = (geometry: Geometry): Geometry =>
  geometry.type === "Polygon"
    ? { type: "Polygon", coordinates: geometry.coordinates.map(roundRing) }
    : { type: "MultiPolygon", coordinates: geometry.coordinates.map((polygon) => polygon.map(roundRing)) };

const [sourcePath] = process.argv.slice(2);
if (!sourcePath) {
  console.error("Podaj pot do ne_50m_admin_0_countries.geojson");
  process.exit(1);
}

const source = JSON.parse(readFileSync(sourcePath, "utf8")) as { features: SourceFeature[] };

const features = source.features
  .filter((feature) => feature.geometry && feature.properties.CONTINENT !== "Seven seas (open ocean)")
  .map(({ properties, geometry }) => ({
    type: "Feature" as const,
    properties: {
      // Ime ostane enako kot v prejšnjem europe.geo.json, da seed in frontend delujeta naprej
      country: String(properties.ADMIN),
      code: String(properties.ADM0_A3),
      continent: String(properties.CONTINENT),
      subregion: String(properties.SUBREGION),
      // Natural Earth barve izbere tako, da sosednji državi nimata iste (vrednosti 1–7)
      mapColor: Number(properties.MAPCOLOR7),
    },
    geometry: roundGeometry(geometry!),
  }))
  .sort((first, second) => first.properties.country.localeCompare(second.properties.country));

const target = new URL("../src/data/world.geo.json", import.meta.url);
writeFileSync(target, JSON.stringify({ type: "FeatureCollection", features }));
console.log(`Zapisanih ${features.length} držav v ${target.pathname}`);
