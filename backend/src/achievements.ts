// Niz dni, dnevni izziv in značke. Vse je izračunano iz shranjenih iger, zato ni posebnih tabel.

const TIME_ZONE = "Europe/Ljubljana";
const DAY_MS = 24 * 60 * 60 * 1000;

// Datum po slovenskem času v obliki YYYY-MM-DD, da se dan ne zamenja ob polnoči UTC
export const dayKey = (date: Date) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

const previousDay = (key: string) => new Date(Date.parse(`${key}T12:00:00Z`) - DAY_MS).toISOString().slice(0, 10);

// Trenutni niz šteje, če je dijak igral danes ali včeraj (danes še lahko nadaljuje)
export const computeStreak = (playedDays: string[], today: string) => {
  const days = new Set(playedDays);
  const sorted = [...days].sort();

  let best = 0;
  let run = 0;
  let previous: string | null = null;
  for (const day of sorted) {
    run = previous !== null && previousDay(day) === previous ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }

  let current = 0;
  let day = days.has(today) ? today : previousDay(today);
  while (days.has(day)) {
    current += 1;
    day = previousDay(day);
  }

  return { current, best, playedToday: days.has(today) };
};

// Ponovljivo naključje iz datuma, da imajo vsi dijaki isti dnevni izziv
const seededRandom = (seed: string) => {
  let state = 0;
  for (const character of seed) {
    state = (Math.imul(state, 31) + character.charCodeAt(0)) >>> 0;
  }
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

export const DAILY_SIZE = 5;

export const dailyQuestionIds = (day: string, questionIds: number[], size = DAILY_SIZE) => {
  const random = seededRandom(day);
  const pool = [...questionIds].sort((first, second) => first - second);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, size);
};

export type PlayerStats = {
  finishedGames: number;
  perfectGames: number;
  bestStreak: number;
  dailyChallenges: number;
  topicsPlayed: number;
  masteredTopics: number;
  passedExams: number;
};

// Igra brez napake mora imeti vsaj 5 odgovorov, preverjanje je opravljeno z vsaj 80 % pravilnih
export const PERFECT_GAME_MIN_ANSWERS = 5;
export const EXAM_PASS_RATE = 0.8;
export const MASTERED_TOPIC = 80;

export const BADGES = [
  { id: "prvi-korak", stat: "finishedGames", target: 1 },
  { id: "vztrajnost", stat: "finishedGames", target: 10 },
  { id: "niz-3", stat: "bestStreak", target: 3 },
  { id: "niz-7", stat: "bestStreak", target: 7 },
  { id: "brez-napake", stat: "perfectGames", target: 1 },
  { id: "raziskovalec", stat: "topicsPlayed", target: 5 },
  { id: "mojster-sklopa", stat: "masteredTopics", target: 1 },
  { id: "dnevni-izzivi", stat: "dailyChallenges", target: 3 },
  { id: "maturant", stat: "passedExams", target: 1 },
] as const satisfies { id: string; stat: keyof PlayerStats; target: number }[];

export const evaluateBadges = (stats: PlayerStats) =>
  BADGES.map(({ id, stat, target }) => ({
    id,
    earned: stats[stat] >= target,
    progress: Math.min(stats[stat], target),
    target,
  }));
