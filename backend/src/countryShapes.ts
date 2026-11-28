import { readFileSync } from "node:fs";
import { distanceToLinesKm, isInsidePolygons, type Polygon } from "./geometry.js";
import type { LngLat } from "./scoring.js";


export const CONTINENTS = [
  "Europe",
  "Asia",
  "Africa",
  "North America",
  "South America",
  "Oceania",
  "Antarctica",
] as const;

export type Continent = (typeof CONTINENTS)[number];

export const isContinent = (value: unknown): value is Continent =>
  typeof value === "string" && (CONTINENTS as readonly string[]).includes(value);

interface CountryFeature {
  type: "Feature";
  properties: { country: string; code: string; continent: Continent; subregion: string; mapColor: number };
  geometry:
    | { type: "Polygon"; coordinates: Polygon }
    | { type: "MultiPolygon"; coordinates: Polygon[] };
}

interface GeoData {
  type: "FeatureCollection";
  features: CountryFeature[];
}

const geoData: GeoData = JSON.parse(
  readFileSync(new URL("./data/world.geo.json", import.meta.url), "utf8"),
);

// Natural Earth Ciper uvršča v Azijo, učni načrt pa ga obravnava pri Južni Evropi
const EXTRA_CONTINENTS: Record<string, Continent[]> = {
  Cyprus: ["Europe"],
  "Northern Cyprus": ["Europe"],
};

const continentsOf = ({ properties }: CountryFeature): Continent[] => [
  properties.continent,
  ...(EXTRA_CONTINENTS[properties.country] ?? []),
];

const geoJsonByContinent = new Map<Continent, GeoData>(
  CONTINENTS.map((continent) => [
    continent,
    {
      type: "FeatureCollection",
      features: geoData.features.filter((feature) => continentsOf(feature).includes(continent)),
    },
  ]),
);

// Brez celine vrne cel svet
export const countriesGeoJson = (continent?: Continent): GeoData =>
  continent ? geoJsonByContinent.get(continent)! : geoData;

const shapes = new Map<string, Polygon[]>();
for (const { properties, geometry } of geoData.features) {
  // Severni Ciper je v podatkih ločen, otok pa je en odgovor
  const country = properties.country.includes("Cyprus") ? "Cyprus" : properties.country;
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  shapes.set(country, [...(shapes.get(country) ?? []), ...polygons]);
}

const countryPolygons = (country: string) => {
  const polygons = shapes.get(country);
  if (!polygons) {
    throw new Error(`Država ${country} nima obrisa v world.geo.json`);
  }
  return polygons;
};

export const isInsideCountry = (point: LngLat, country: string) => isInsidePolygons(point, countryPolygons(country));

export const nearestCountryBoundaryDistance = (point: LngLat, country: string): number =>
  distanceToLinesKm(point, countryPolygons(country).flat());
