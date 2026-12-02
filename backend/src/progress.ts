// Napredek po sklopih: šteje zadnji odgovor na vsako vprašanje (pravilen 1, delno pravilen ½, napačen 0)

export type TopicInfo = {
  id: string;
  name: string;
  themeId: string;
  themeName: string;
  questionCount: number;
};

export type LatestAnswer = {
  topicId: string;
  correctness: "yes" | "partially" | "no";
};

const SCORE = { yes: 1, partially: 0.5, no: 0 } as const;
// Šibka točka: dovolj odgovorov, da ocena nekaj pove, in uspešnost pod 70 %
const WEAK_MIN_ANSWERS = 2;
const WEAK_ACCURACY = 0.7;
const MAX_WEAK_SPOTS = 3;

const percent = (value: number) => Math.round(value * 100);

export const computeProgress = (topics: TopicInfo[], latestAnswers: LatestAnswer[]) => {
  const byTopic = new Map<string, { answered: number; score: number }>();
  for (const { topicId, correctness } of latestAnswers) {
    const current = byTopic.get(topicId) ?? { answered: 0, score: 0 };
    byTopic.set(topicId, { answered: current.answered + 1, score: current.score + SCORE[correctness] });
  }

  const topicProgress = topics.map((topic) => {
    const { answered, score } = byTopic.get(topic.id) ?? { answered: 0, score: 0 };
    return {
      ...topic,
      answeredCount: answered,
      // Obvladanost: delež vseh vprašanj sklopa, na katera je zadnji odgovor pravilen
      mastery: percent(topic.questionCount > 0 ? score / topic.questionCount : 0),
      // Uspešnost: delež pravilnih med vprašanji, na katera je že odgovoril
      accuracy: answered > 0 ? percent(score / answered) : null,
      score,
    };
  });

  const themes: { id: string; name: string; topics: Omit<(typeof topicProgress)[number], "score" | "themeId" | "themeName">[] }[] = [];
  for (const { themeId, themeName, score: _score, ...topic } of topicProgress) {
    let theme = themes.find(({ id }) => id === themeId);
    if (!theme) {
      theme = { id: themeId, name: themeName, topics: [] };
      themes.push(theme);
    }
    theme.topics.push(topic);
  }

  const weakSpots = topicProgress
    .filter(({ answeredCount, accuracy }) => answeredCount >= WEAK_MIN_ANSWERS && accuracy !== null && accuracy < percent(WEAK_ACCURACY))
    .sort((first, second) => first.accuracy! - second.accuracy!)
    .slice(0, MAX_WEAK_SPOTS)
    .map(({ id, name, accuracy }) => ({ id, name, accuracy: accuracy! }));

  const totalQuestions = topics.reduce((sum, { questionCount }) => sum + questionCount, 0);
  const totalScore = topicProgress.reduce((sum, { score }) => sum + score, 0);

  return {
    // Pripravljenost na maturo: obvladanost vse snovi, ki je v aplikaciji
    readiness: percent(totalQuestions > 0 ? totalScore / totalQuestions : 0),
    answeredCount: latestAnswers.length,
    correctCount: latestAnswers.filter(({ correctness }) => correctness === "yes").length,
    themes,
    weakSpots,
  };
};
