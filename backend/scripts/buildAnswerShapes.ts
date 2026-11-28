// Iz Natural Earth (javna domena) izlušči obrise gorovij, nižin, polotokov, otokov in tokove rek,
// ki jih uporabljajo vprašanja, in jih zapiše v src/data/answerShapes.geo.json.
// Prenos (mapa geojson v https://github.com/nvkelso/natural-earth-vector):
//   ne_50m_geography_regions_polys.geojson, ne_10m_geography_regions_polys.geojson,
//   ne_50m_rivers_lake_centerlines.geojson
// Zagon: npx tsx scripts/buildAnswerShapes.ts <mapa-s-prenesenimi-datotekami>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Position = number[];
type Geometry =
  | { type: "Polygon"; coordinates: Position[][] }
  | { type: "MultiPolygon"; coordinates: Position[][][] }
  | { type: "LineString"; coordinates: Position[] }
  | { type: "MultiLineString"; coordinates: Position[][] };

interface SourceFeature {
  properties: Record<string, string | number | null>;
  geometry: Geometry | null;
}

type Source = "regions" | "rivers";

// Oznaka oblike → imena v Natural Earth. Reke so v podatkih razdeljene na več delov z različnimi imeni.
const SHAPES: Record<string, { source: Source; names: string[] }> = {
  alpe: { source: "regions", names: ["ALPS"] },
  pireneji: { source: "regions", names: ["PYRENEES"] },
  apenini: { source: "regions", names: ["APPENNINI"] },
  karpati: { source: "regions", names: ["CARPATHIAN MOUNTAINS"] },
  "dinarsko-gorstvo": { source: "regions", names: ["Dinaric Alps"] },
  "skandinavsko-gorstvo": { source: "regions", names: ["KJØLEN MOUNTAINS"] },
  ural: { source: "regions", names: ["URAL MOUNTAINS"] },
  kavkaz: { source: "regions", names: ["CAUCASUS MTS."] },
  "balkansko-gorstvo": { source: "regions", names: ["Balkan Mts."] },
  "sierra-nevada": { source: "regions", names: ["S. Nevada"] },
  "kantabrijsko-gorovje": { source: "regions", names: ["Cord. Cantábrica"] },
  "skotsko-visavje": { source: "regions", names: ["Grampian Mts."] },
  "francosko-sredogorje": { source: "regions", names: ["Massif Central"] },
  "panonska-nizina": { source: "regions", names: ["Alföld"] },
  "skandinavski-polotok": { source: "regions", names: ["SCANDINAVIA"] },
  "pirenejski-polotok": { source: "regions", names: ["PENÍNSULA IBÉRICA"] },
  "balkanski-polotok": { source: "regions", names: ["BALKAN PEN."] },
  jutlandija: { source: "regions", names: ["JUTLAND"] },
  peloponez: { source: "regions", names: ["Pelopónnisos"] },
  "velika-britanija": { source: "regions", names: ["GREAT BRITAIN"] },
  irska: { source: "regions", names: ["IRELAND"] },
  islandija: { source: "regions", names: ["ICELAND"] },
  sicilija: { source: "regions", names: ["Sicilia"] },
  sardinija: { source: "regions", names: ["Sardegna"] },
  korzika: { source: "regions", names: ["Corse"] },
  kreta: { source: "regions", names: ["Crete"] },
  malta: { source: "regions", names: ["Malta"] },
  mallorca: { source: "regions", names: ["Mallorca"] },
  rodos: { source: "regions", names: ["Rhodes"] },
  ardeni: { source: "regions", names: ["Ardennes"] },
  "pindsko-gorstvo": { source: "regions", names: ["Pindus Mts."] },
  "transilvanske-alpe": { source: "regions", names: ["Transylvanian Alps"] },
  sudeti: { source: "regions", names: ["Sudetes Mts."] },
  "kolski-polotok": { source: "regions", names: ["KOLA PENINSULA"] },
  krim: { source: "regions", names: ["CRIMEA"] },
  donava: { source: "rivers", names: ["Danube", "Donau"] },
  volga: { source: "rivers", names: ["Volga"] },
  ren: { source: "rivers", names: ["Rhine", "Rhein", "Rhin"] },
  loara: { source: "rivers", names: ["Loire"] },
  pad: { source: "rivers", names: ["Po"] },
  drava: { source: "rivers", names: ["Drava"] },
  dnjeper: { source: "rivers", names: ["Dnepre", "Dnipro"] },
  don: { source: "rivers", names: ["Don"] },
  dnester: { source: "rivers", names: ["Dniester"] },
  odra: { source: "rivers", names: ["Oder"] },
  visla: { source: "rivers", names: ["Vistula"] },
  laba: { source: "rivers", names: ["Elbe"] },
  rona: { source: "rivers", names: ["Rhône"] },
  sena: { source: "rivers", names: ["Seine"] },
  ebro: { source: "rivers", names: ["Ebro"] },
  tajo: { source: "rivers", names: ["Tajo", "Tejo"] },
  temza: { source: "rivers", names: ["Thames"] },
};

// Samo Evropa in bližnja okolica, ker imajo nekatera imena (npr. Don) dvojnike drugod po svetu
const EUROPE_BOUNDS = { minLng: -25, maxLng: 70, minLat: 33, maxLat: 72 };
const PRECISION = 3;

const round = (value: number) => Number(value.toFixed(PRECISION));
const roundPositions = (positions: Position[]) => positions.map(([lng, lat]) => [round(lng), round(lat)]);

const allPositions = (geometry: Geometry): Position[] => {
  switch (geometry.type) {
    case "LineString":
      return geometry.coordinates;
    case "MultiLineString":
    case "Polygon":
      return geometry.coordinates.flat();
    case "MultiPolygon":
      return geometry.coordinates.flat(2);
  }
};

const isInEurope = (geometry: Geometry) =>
  allPositions(geometry).some(
    ([lng, lat]) =>
      lng >= EUROPE_BOUNDS.minLng && lng <= EUROPE_BOUNDS.maxLng && lat >= EUROPE_BOUNDS.minLat && lat <= EUROPE_BOUNDS.maxLat,
  );

const featureName = ({ properties }: SourceFeature) => String(properties.NAME ?? properties.name ?? "");

const readFeatures = (path: string) => (JSON.parse(readFileSync(path, "utf8")) as { features: SourceFeature[] }).features;

const [sourceDir] = process.argv.slice(2);
if (!sourceDir) {
  console.error("Podaj mapo s prenesenimi datotekami Natural Earth");
  process.exit(1);
}

// Najprej podrobnejši 10m podatki, ker imajo tudi manjše enote (npr. Peloponez, Malta).
// Tatre in Severnoevropska nižina ostaneta točki, ker sta v Natural Earth precej širši od učne snovi.
const sources: Record<Source, SourceFeature[]> = {
  regions: [
    ...readFeatures(join(sourceDir, "ne_10m_geography_regions_polys.geojson")),
    ...readFeatures(join(sourceDir, "ne_50m_geography_regions_polys.geojson")),
  ],
  rivers: readFeatures(join(sourceDir, "ne_50m_rivers_lake_centerlines.geojson")),
};

const toPolygons = (geometry: Geometry) =>
  geometry.type === "Polygon" ? [geometry.coordinates] : geometry.type === "MultiPolygon" ? geometry.coordinates : [];
const toLines = (geometry: Geometry) =>
  geometry.type === "LineString" ? [geometry.coordinates] : geometry.type === "MultiLineString" ? geometry.coordinates : [];

const features = Object.entries(SHAPES).map(([id, { source, names }]) => {
  const matches = sources[source].filter(
    (feature) => feature.geometry && names.includes(featureName(feature)) && isInEurope(feature.geometry),
  );
  if (matches.length === 0) {
    throw new Error(`Za obliko ${id} v Natural Earth ni zadetka (${names.join(", ")})`);
  }

  if (source === "rivers") {
    const lines = matches.flatMap((feature) => toLines(feature.geometry!)).map(roundPositions);
    return { type: "Feature" as const, properties: { id }, geometry: { type: "MultiLineString" as const, coordinates: lines } };
  }

  // Pri območjih vzame samo prvi zadetek, ker sta 10m in 50m različici iste enote
  const polygons = toPolygons(matches[0].geometry!).map((polygon) => polygon.map(roundPositions));
  return { type: "Feature" as const, properties: { id }, geometry: { type: "MultiPolygon" as const, coordinates: polygons } };
});

const target = new URL("../src/data/answerShapes.geo.json", import.meta.url);
writeFileSync(target, JSON.stringify({ type: "FeatureCollection", features }));
console.log(`Zapisanih ${features.length} oblik v ${target.pathname}`);
