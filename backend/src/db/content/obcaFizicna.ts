import type { NewQuestion } from "../schema.js";
import { answerShape } from "../../answerShapes.js";
import { choiceQuestion } from "./helpers.js";

// Obča fizična geografija: primeri vprašanj z gradivom (klimogram, profil prsti)
export const obcaFizicnaQuestions: NewQuestion[] = [
  choiceQuestion({
    id: 20001,
    topicId: "fizicna-podnebje",
    category: "climate",
    prompt: "Kateri podnebni tip prikazuje klimogram?",
    hint: "Poglej, ali je kateri mesec pod 0 °C in kdaj pade največ padavin.",
    fact: "Ljubljana ima zmerno celinsko podnebje s toplimi poletji, hladnimi zimami in padavinami čez vse leto.",
    answer: "Zmerno celinsko podnebje",
    wrongOptions: ["Sredozemsko podnebje", "Oceansko podnebje", "Tundrsko podnebje"],
    media: {
      type: "climateChart",
      place: "Ljubljana",
      temperature: [0.3, 2, 6.5, 11.2, 15.8, 19.6, 21.5, 21, 16.1, 11.4, 6.1, 1],
      precipitation: [69, 70, 76, 98, 109, 140, 115, 125, 145, 145, 140, 105],
    },
    lng: 14.51,
    lat: 46.06,
  }),
  choiceQuestion({
    id: 20002,
    topicId: "fizicna-prsti",
    category: "soils",
    prompt: "Kateri horizont prsti je označen?",
    hint: "Je tik pod organskim opadom in je zaradi humusa najtemnejši.",
    fact: "Horizont A je humusno-akumulacijski horizont; v njem je največ organske snovi in življenja v prsti.",
    answer: "A",
    wrongOptions: ["O", "B", "C"],
    media: {
      type: "soilProfile",
      horizons: [
        { code: "O", depthCm: 5, color: "#3b2a1a" },
        { code: "A", depthCm: 25, color: "#5a4030" },
        { code: "B", depthCm: 70, color: "#9a6b3f" },
        { code: "C", depthCm: 120, color: "#c4a57a" },
      ],
      highlighted: "A",
    },
    lng: 14.51,
    lat: 46.06,
  }),
  choiceQuestion({
    id: 20003,
    topicId: "fizicna-podnebje",
    category: "climate",
    prompt: "Kateri podnebni tip prevladuje v označenem območju?",
    hint: "Z višino temperatura pada, padavin pa je več.",
    fact: "V Alpah je gorsko podnebje: z nadmorsko višino se temperatura zniža za približno 0,6 °C na 100 m.",
    answer: "Gorsko podnebje",
    wrongOptions: ["Sredozemsko podnebje", "Oceansko podnebje", "Stepsko podnebje"],
    media: { type: "mapHighlight", geometry: answerShape("alpe") },
    lng: 10.5,
    lat: 46.5,
  }),
];
