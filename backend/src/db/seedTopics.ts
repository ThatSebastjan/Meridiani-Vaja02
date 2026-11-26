import type { NewTheme, NewTopic } from "./schema.js";

// Teme in sklopi po Učnem načrtu Geografija za srednje splošno izobraževanje (2026).
// Sklopi brez vprašanj se v aplikaciji ne pokažejo, so pa pripravljeni za nove vsebine.
export const seedThemes: NewTheme[] = [
  { id: "obca-fizicna", name: "Obča fizična geografija", sortOrder: 1 },
  { id: "obca-druzbena", name: "Obča družbena geografija", sortOrder: 2 },
  { id: "svet", name: "Geografija sveta", sortOrder: 3 },
  { id: "evropa", name: "Geografija Evrope", sortOrder: 4 },
  { id: "slovenija", name: "Geografija Slovenije", sortOrder: 5 },
  { id: "pokrajine", name: "Geografija slovenskih pokrajin in zamejstva", sortOrder: 6 },
];

type TopicSeed = Omit<NewTopic, "sortOrder">;

const themeTopics = (themeId: string, topics: Omit<TopicSeed, "themeId">[]): NewTopic[] =>
  topics.map((topic, index) => ({ ...topic, themeId, sortOrder: index + 1 }));

export const seedTopics: NewTopic[] = [
  ...themeTopics("obca-fizicna", [
    { id: "fizicna-planetarna", name: "Planetarna geografija in osnove kartografije", mapView: "World" },
    { id: "fizicna-povrsje", name: "Zgradba in površje Zemlje", mapView: "World" },
    { id: "fizicna-podnebje", name: "Podnebje in podnebne spremembe", mapView: "World" },
    { id: "fizicna-prsti", name: "Prsti in rastlinstvo", mapView: "World" },
    { id: "fizicna-nesrece", name: "Naravne nesreče", mapView: "World" },
    { id: "fizicna-vodovje", name: "Vodovje", mapView: "World" },
  ]),
  ...themeTopics("obca-druzbena", [
    { id: "druzbena-prebivalstvo", name: "Prebivalstvo in poselitev", mapView: "World" },
    { id: "druzbena-gospodarstvo", name: "Uvod v gospodarstvo", mapView: "World" },
    { id: "druzbena-storitve", name: "Izbrane storitve", mapView: "World" },
    { id: "druzbena-industrija", name: "Rudarstvo, energetika in industrija", mapView: "World" },
    { id: "druzbena-kmetijstvo", name: "Kmetijstvo", mapView: "World" },
  ]),
  ...themeTopics("svet", [
    { id: "svet-izzivi", name: "Globalni izzivi sveta in trajnostnost", mapView: "World" },
    { id: "svet-azija", name: "Azija", mapView: "Asia" },
    { id: "svet-severna-amerika", name: "Severna Amerika", mapView: "North America" },
    { id: "svet-latinska-amerika", name: "Latinska Amerika", mapView: "South America" },
    { id: "svet-avstralija", name: "Avstralija in Oceanija", mapView: "Oceania" },
    { id: "svet-polarna", name: "Polarna območja", mapView: "Antarctica" },
    { id: "svet-afrika", name: "Afrika", mapView: "Africa" },
  ]),
  ...themeTopics("evropa", [
    { id: "evropa-okvir", name: "Geografski okvir Evrope", mapView: "Europe" },
    { id: "evropa-severna", name: "Severna Evropa", mapView: "Europe" },
    { id: "evropa-zahodna", name: "Zahodna Evropa", mapView: "Europe" },
    { id: "evropa-juzna", name: "Južna Evropa", mapView: "Europe" },
    { id: "evropa-jugovzhodna", name: "Jugovzhodna Evropa", mapView: "Europe" },
    { id: "evropa-vzhodna", name: "Vzhodna Evropa z azijskim delom Rusije", mapView: "Europe" },
    { id: "evropa-srednja", name: "Srednja Evropa", mapView: "Europe" },
  ]),
  ...themeTopics("slovenija", [
    { id: "slovenija-lega", name: "Lega in položaj Slovenije v Evropi", mapView: "Slovenia" },
    { id: "slovenija-povrsje", name: "Kamninska zgradba in površje Slovenije", mapView: "Slovenia" },
    { id: "slovenija-podnebje", name: "Podnebje, prsti in rastlinstvo Slovenije", mapView: "Slovenia" },
    { id: "slovenija-vodovje", name: "Vodovje Slovenije", mapView: "Slovenia" },
    { id: "slovenija-nesrece", name: "Naravne nesreče v Sloveniji", mapView: "Slovenia" },
    { id: "slovenija-prebivalstvo", name: "Prebivalstvo in poselitev Slovenije", mapView: "Slovenia" },
    { id: "slovenija-gospodarstvo", name: "Gospodarstvo Slovenije", mapView: "Slovenia" },
  ]),
  ...themeTopics("pokrajine", [
    { id: "pokrajine-delitev", name: "Geografska delitev Slovenije", mapView: "Slovenia" },
    { id: "pokrajine-alpske", name: "Alpske pokrajine", mapView: "Slovenia" },
    { id: "pokrajine-predalpske", name: "Predalpske pokrajine", mapView: "Slovenia" },
    { id: "pokrajine-obsredozemske", name: "Obsredozemske pokrajine", mapView: "Slovenia" },
    { id: "pokrajine-dinarskokraske", name: "Dinarskokraške pokrajine", mapView: "Slovenia" },
    { id: "pokrajine-obpanonske", name: "Obpanonske pokrajine", mapView: "Slovenia" },
    { id: "pokrajine-zamejstvo", name: "Zamejstvo", mapView: "Slovenia" },
  ]),
];
