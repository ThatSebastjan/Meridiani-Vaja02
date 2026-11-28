import { answerShape } from "../../answerShapes.js";
import { isAreaGeometry } from "../../geometry.js";
import type { QuestionMedia } from "../../questionMedia.js";
import type { NewQuestion } from "../schema.js";

// Pomočniki za pisanje vsebin: vsako vprašanje ima stalno številko, sklop, kategorijo in kraj za prikaz na zemljevidu

type Base = {
  id: number;
  topicId: string;
  category: NewQuestion["category"];
  prompt: string;
  hint?: string;
  fact: string;
  lng: number;
  lat: number;
  maturaOnly?: boolean;
};

const common = ({ hint = "", maturaOnly = false, ...question }: Base) => ({
  ...question,
  hint,
  maturaOnly,
  answer: null,
  options: null,
  media: null,
  country: null,
  answerGeometry: null,
});

// Odgovor je točka (mesto, vrh, vulkan)
export const pointQuestion = (question: Base): NewQuestion => ({ ...common(question), answerKind: "point" });

// Odgovor je država po obrisu iz world.geo.json
export const countryQuestion = (question: Base & { country: string }): NewQuestion => ({
  ...common(question),
  country: question.country,
  answerKind: "country",
});

// Odgovor je območje ali reka iz answerShapes.geo.json
export const shapeQuestion = (question: Base & { shape: string }): NewQuestion => {
  const { shape, ...rest } = question;
  const geometry = answerShape(shape);
  return { ...common(rest), answerKind: isAreaGeometry(geometry) ? "area" : "line", answerGeometry: geometry };
};

// Izbira med ponujenimi odgovori, po želji z gradivom; lng/lat je kraj, ki se po odgovoru pokaže na zemljevidu
export const choiceQuestion = (
  question: Base & { answer: string; wrongOptions: string[]; media?: QuestionMedia },
): NewQuestion => {
  const { answer, wrongOptions, media, ...rest } = question;
  return {
    ...common(rest),
    answerKind: "choice",
    answer,
    options: [answer, ...wrongOptions],
    media: media ?? null,
  };
};
