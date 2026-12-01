// Iz Natural Earth (javna domena) izlušči obrise gorovij, nižin, polotokov, otokov in tokove rek,
// ki jih uporabljajo vprašanja, in jih zapiše v src/data/answerShapes.geo.json.
// Prenos (mapa geojson v https://github.com/nvkelso/natural-earth-vector):
//   ne_50m_geography_regions_polys.geojson, ne_10m_geography_regions_polys.geojson,
//   ne_50m_rivers_lake_centerlines.geojson, ne_10m_rivers_lake_centerlines.geojson, ne_10m_rivers_europe.geojson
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

// riversDetailed so podrobnejši podatki 1:10m, v katerih so tudi manjše reke (npr. Kolpa, Ljubljanica)
type Source = "regions" | "rivers" | "riversDetailed";

// Oznaka oblike → imena v Natural Earth. Reke so v podatkih razdeljene na več delov z različnimi imeni.
type Bounds = { minLng: number; maxLng: number; minLat: number; maxLat: number };

// bounds obreže reko na del znotraj pravokotnika, ker so nekateri deli v Natural Earth napačno poimenovani
// Iskalno območje za ime: privzeto Evropa, ker imajo nekatera imena (npr. Don) dvojnike drugod po svetu
const EUROPE: Bounds = { minLng: -25, maxLng: 70, minLat: 33, maxLat: 72 };
const ASIA: Bounds = { minLng: 25, maxLng: 180, minLat: -12, maxLat: 82 };
const AFRICA: Bounds = { minLng: -26, maxLng: 60, minLat: -36, maxLat: 38 };
const AMERICAS: Bounds = { minLng: -170, maxLng: -30, minLat: -56, maxLat: 75 };
const OCEANIA: Bounds = { minLng: 110, maxLng: 180, minLat: -50, maxLat: 0 };

type ShapeSource = { source: Source; names: string[]; bounds?: Bounds; searchIn?: Bounds };

const asia = (source: Source, names: string[]): ShapeSource => ({ source, names, searchIn: ASIA });
const africa = (source: Source, names: string[]): ShapeSource => ({ source, names, searchIn: AFRICA });
const americas = (source: Source, names: string[]): ShapeSource => ({ source, names, searchIn: AMERICAS });
const oceania = (source: Source, names: string[]): ShapeSource => ({ source, names, searchIn: OCEANIA });

const SHAPES: Record<string, ShapeSource> = {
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
  sava: { source: "riversDetailed", names: ["Sava"] },
  // Črta »Mur« se v podatkih nadaljuje po Dravi do Donave, zato je obrezana pri sotočju z Dravo
  mura: { source: "riversDetailed", names: ["Mur", "Mura"], bounds: { minLng: 13, maxLng: 16.9, minLat: 46.29, maxLat: 48 } },
  // Eden od delov z imenom Ljubljanica je na Hrvaškem, pravi tok je samo v Sloveniji
  himalaja: asia("regions", ["HIMALAYAS"]),
  tibet: asia("regions", ["PLATEAU OF TIBET"]),
  gobi: asia("regions", ["GOBI DESERT"]),
  "arabski-polotok": asia("regions", ["ARABIAN PENINSULA"]),
  ganges: asia("rivers", ["Ganges"]),
  // Zgornji tokovi rek imajo v Natural Earth svoja imena (Jinsha, Beli in Modri Nil, Lualaba)
  jangce: asia("rivers", ["Chang Jiang", "Yangtze", "Jinsha"]),
  "rumena-reka": asia("rivers", ["Huang"]),
  sahara: africa("regions", ["SAHARA"]),
  atlas: africa("regions", ["ATLAS MOUNTAINS"]),
  "etiopsko-visavje": africa("regions", ["ETHIOPIAN HIGHLANDS"]),
  kalahari: africa("regions", ["KALAHARI DESERT"]),
  sahel: africa("regions", ["SAHEL"]),
  "kongovska-kotlina": africa("regions", ["CONGO BASIN"]),
  nil: africa("rivers", ["Nile", "El Bahr el Abyad", "Bahr el Jebel", "Albert Nile", "Victoria Nile", "El Bahr el Azraq", "Abay"]),
  kongo: africa("rivers", ["Congo", "Lualaba"]),
  niger: africa("rivers", ["Niger"]),
  "skalno-gorovje": americas("regions", ["ROCKY MOUNTAINS"]),
  apalaci: americas("regions", ["APPALACHIAN MTS."]),
  "velike-planjave": americas("regions", ["GREAT PLAINS"]),
  mississippi: americas("rivers", ["Mississippi"]),
  andi: americas("regions", ["ANDES"]),
  "amazonsko-nizavje": americas("regions", ["AMAZON BASIN"]),
  amazonka: americas("rivers", ["Amazonas", "Solimões"]),
  atakama: americas("regions", ["DESIERTO DE ATACAMA"]),
  pampe: americas("regions", ["PAMPAS"]),
  "veliko-razvodno-gorovje": oceania("regions", ["GREAT DIVIDING RANGE"]),
  murray: oceania("rivers", ["Murray"]),
  // Območja za vprašanja o skupinah prsti
  "zahodnosibirsko-nizavje": asia("regions", ["WESTERN SIBERIAN PLAIN"]),
  "severnosibirsko-nizavje": asia("regions", ["NORTH SIBERIAN LOWLAND"]),
  "pontska-stepa": { source: "regions", names: ["PONTIC STEPPE"] },
  ljubljanica: {
    source: "riversDetailed",
    names: ["Ljubljanica"],
    bounds: { minLng: 14.1, maxLng: 14.7, minLat: 45.5, maxLat: 46.1 },
  },
};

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

const isInside = ([lng, lat]: Position, bounds: Bounds) =>
  lng >= bounds.minLng && lng <= bounds.maxLng && lat >= bounds.minLat && lat <= bounds.maxLat;

// Razdeli črto na zaporedne dele znotraj pravokotnika
const clipLine = (line: Position[], bounds: Bounds) => {
  const parts: Position[][] = [[]];
  for (const position of line) {
    if (isInside(position, bounds)) {
      parts[parts.length - 1].push(position);
    } else if (parts[parts.length - 1].length > 0) {
      parts.push([]);
    }
  }
  return parts.filter((part) => part.length > 1);
};

const touches = (geometry: Geometry, bounds: Bounds) => allPositions(geometry).some((position) => isInside(position, bounds));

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
  riversDetailed: [
    ...readFeatures(join(sourceDir, "ne_10m_rivers_lake_centerlines.geojson")),
    ...readFeatures(join(sourceDir, "ne_10m_rivers_europe.geojson")),
  ],
};

const toPolygons = (geometry: Geometry) =>
  geometry.type === "Polygon" ? [geometry.coordinates] : geometry.type === "MultiPolygon" ? geometry.coordinates : [];
const toLines = (geometry: Geometry) =>
  geometry.type === "LineString" ? [geometry.coordinates] : geometry.type === "MultiLineString" ? geometry.coordinates : [];

const features = Object.entries(SHAPES).map(([id, { source, names, bounds, searchIn = EUROPE }]) => {
  const matches = sources[source].filter(
    (feature) => feature.geometry && names.includes(featureName(feature)) && touches(feature.geometry, searchIn),
  );
  if (matches.length === 0) {
    throw new Error(`Za obliko ${id} v Natural Earth ni zadetka (${names.join(", ")})`);
  }

  if (source !== "regions") {
    const allLines = matches.flatMap((feature) => toLines(feature.geometry!));
    const lines = (bounds ? allLines.flatMap((line) => clipLine(line, bounds)) : allLines).map(roundPositions);
    if (lines.length === 0) {
      throw new Error(`Oblika ${id} je po obrezovanju prazna`);
    }
    return { type: "Feature" as const, properties: { id }, geometry: { type: "MultiLineString" as const, coordinates: lines } };
  }

  // Pri območjih vzame samo prvi zadetek, ker sta 10m in 50m različici iste enote
  const polygons = toPolygons(matches[0].geometry!).map((polygon) => polygon.map(roundPositions));
  return { type: "Feature" as const, properties: { id }, geometry: { type: "MultiPolygon" as const, coordinates: polygons } };
});

const target = new URL("../src/data/answerShapes.geo.json", import.meta.url);
writeFileSync(target, JSON.stringify({ type: "FeatureCollection", features }));
console.log(`Zapisanih ${features.length} oblik v ${target.pathname}`);
