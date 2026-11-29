import type { NewQuestion } from "../schema.js";
import { choiceQuestion } from "./helpers.js";

// Obča družbena geografija: primeri vprašanj s starostno piramido (številke 20101–20199)
export const obcaDruzbenaQuestions: NewQuestion[] = [
  choiceQuestion({
    id: 20101,
    topicId: "druzbena-prebivalstvo",
    category: "population",
    prompt: "Kakšno obliko ima ta starostna piramida in kaj pove o prebivalstvu?",
    hint: "Primerjaj širino spodnjih (mladi) in zgornjih (starejši) skupin.",
    fact: "Takšno piramido ima Slovenija (približni podatki): rodnost je nizka, prebivalstvo pa se stara.",
    answer: "Žarasta – prebivalstvo se stara",
    wrongOptions: ["Piramidasta – mlado prebivalstvo z visoko rodnostjo", "Zvonasta – ustaljeno prebivalstvo"],
    media: {
      type: "populationPyramid",
      groups: [
        { age: "0–9", male: 4.8, female: 4.6 },
        { age: "10–19", male: 5, female: 4.6 },
        { age: "20–29", male: 5, female: 4.4 },
        { age: "30–39", male: 6.9, female: 6.2 },
        { age: "40–49", male: 7.9, female: 7.3 },
        { age: "50–59", male: 7.2, female: 7 },
        { age: "60–69", male: 6.8, female: 7 },
        { age: "70–79", male: 4, female: 4.9 },
        { age: "80+", male: 1.9, female: 3.6 },
      ],
    },
    lng: 14.82,
    lat: 46.12,
  }),
];
