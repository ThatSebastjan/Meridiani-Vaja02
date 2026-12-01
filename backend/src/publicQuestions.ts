import { questions } from "./db/schema.js";
import type { QuestionMedia } from "./questionMedia.js";

// Stolpci, ki jih odjemalec dobi pred odgovorom: brez lng, lat, oblike in pravilne možnosti
export const publicQuestionColumns = {
  id: questions.id,
  prompt: questions.prompt,
  hint: questions.hint,
  fact: questions.fact,
  category: questions.category,
  maturaOnly: questions.maturaOnly,
  answerKind: questions.answerKind,
  options: questions.options,
  media: questions.media,
};

export const shuffle = <T>(items: T[]) => {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// Ime kraja pri klimogramu bi izdalo odgovor, zato ga API pošlje šele po oddaji
const hideAnswerInMedia = (media: QuestionMedia): QuestionMedia =>
  media.type === "climateChart" ? { ...media, place: "" } : media;

type PublicQuestionRow = {
  options: string[] | null;
  media: QuestionMedia | null;
};

// Možnosti premeša, da pravilni odgovor ni vedno prvi (v seedu je prvi)
export const toPublicQuestion = <T extends PublicQuestionRow>({ options, media, ...row }: T) => ({
  ...row,
  options: options ? shuffle(options) : null,
  media: media && hideAnswerInMedia(media),
});
