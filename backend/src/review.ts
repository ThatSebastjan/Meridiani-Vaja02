// Ponavljanje po Leitnerjevem sistemu: vsako vprašanje je v enem od petih predalčkov.
// Pravilen odgovor ga premakne v višji predalček z daljšim razmikom, napaka pa nazaj v prvega.

export const MAX_BOX = 5;
// Razmik do naslednje ponovitve v dneh za predalčke 1–5
const INTERVAL_DAYS = [0, 1, 3, 7, 16] as const;
const DAY_MS = 24 * 60 * 60 * 1000;

export type Correctness = "yes" | "partially" | "no";

export const nextReview = (currentBox: number | null, correctness: Correctness, now: Date) => {
  // Pravilen odgovor na novo vprašanje ga da v drugi predalček (ponovitev čez en dan), napačen v prvega
  // (ponovitev takoj); delno pravilen odgovor ga obdrži, kjer je
  const box =
    correctness === "yes"
      ? Math.min((currentBox ?? 1) + 1, MAX_BOX)
      : correctness === "partially"
        ? Math.max(currentBox ?? 1, 1)
        : 1;
  return { box, dueAt: new Date(now.getTime() + INTERVAL_DAYS[box - 1] * DAY_MS) };
};
