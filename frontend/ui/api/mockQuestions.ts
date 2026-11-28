import type {
  CheckQuestionAnswer,
  CurriculumTheme,
  QuestionCategory,
  QuestionSelection,
  LngLat,
  Question,
  QuestionAnswerFeedback,
} from "./types";

type MockQuestion = Question & {
  category: QuestionCategory;
  correctAnswer: LngLat;
  country?: string;
};

const MOCK_QUESTIONS: readonly MockQuestion[] = [
  {
    id: 101,
    category: "capitals",
    prompt: "Katero mesto je glavno mesto Francije?",
    hint: "Išči na severu Francije, v bližini reke Sene.",
    fact: "V Parizu se nahajata Eifflov stolp in muzej Louvre.",
    locationName: "Pariz",
    country: "France",
    correctAnswer: { lng: 2.3522, lat: 48.8566 },
  },
  {
    id: 102,
    category: "capitals",
    prompt: "Katero mesto je glavno mesto Madžarske?",
    hint: "Išči ob reki Donavi v osrednji Evropi.",
    fact: "Budim in Pešta sta se leta 1873 združila v eno mesto.",
    locationName: "Budimpešta",
    country: "Hungary",
    correctAnswer: { lng: 19.0402, lat: 47.4979 },
  },
  {
    id: 103,
    category: "capitals",
    prompt: "Katero mesto je glavno mesto Slovenije?",
    hint: "Išči med Alpami in Jadranskim morjem.",
    fact: "Ljubljanski zmaj je eden najbolj prepoznavnih simbolov mesta.",
    locationName: "Ljubljana",
    country: "Slovenia",
    correctAnswer: { lng: 14.5058, lat: 46.0569 },
  },
  {
    id: 201,
    category: "countries",
    prompt: "Izberi točko znotraj Portugalske.",
    hint: "Poišči državo na zahodnem robu Iberskega polotoka.",
    fact: "Portugalska je najzahodnejša država celinske Evrope.",
    locationName: "Portugalska",
    country: "Portugal",
    correctAnswer: { lng: -8.2245, lat: 39.3999 },
  },
  {
    id: 202,
    category: "countries",
    prompt: "Izberi točko znotraj Francije.",
    hint: "Poišči državo zahodno od Nemčije in severno od Španije.",
    fact: "Celinsko Francijo zaradi njene oblike pogosto imenujejo šesterokotnik.",
    locationName: "Francija",
    country: "France",
    correctAnswer: { lng: 2.2137, lat: 46.2276 },
  },
  {
    id: 203,
    category: "countries",
    prompt: "Izberi točko znotraj Hrvaške.",
    hint: "Poišči državo ob Jadranskem morju, vzhodno od Italije.",
    fact: "Hrvaška ima ob jadranski obali več kot tisoč otokov.",
    locationName: "Hrvaška",
    country: "Croatia",
    correctAnswer: { lng: 16.0, lat: 45.1 },
  },
];

const distanceInKilometers = (first: LngLat, second: LngLat) => {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDifference = radians(second.lat - first.lat);
  const longitudeDifference = radians(second.lng - first.lng);
  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(radians(first.lat)) *
      Math.cos(radians(second.lat)) *
      Math.sin(longitudeDifference / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
};

const MOCK_TOPIC_ID = "evropa-okvir";

const categoryCount = (category: QuestionCategory) =>
  MOCK_QUESTIONS.filter((question) => question.category === category).length;

// Testni podatki imajo en sklop z glavnimi mesti in državami
export const getMockTopics = async (): Promise<CurriculumTheme[]> => [
  {
    id: "evropa",
    name: "Geografija Evrope",
    topics: [
      {
        id: MOCK_TOPIC_ID,
        name: "Geografski okvir Evrope",
        mapView: "Europe",
        questionCount: MOCK_QUESTIONS.length,
        categories: (["capitals", "countries"] as const).map((category) => ({
          category,
          questionCount: categoryCount(category),
        })),
      },
    ],
  },
];

export const getMockQuestionsForTopic = async ({
  topicId,
  category,
}: QuestionSelection): Promise<Question[]> =>
  topicId !== MOCK_TOPIC_ID
    ? []
    : MOCK_QUESTIONS.filter((question) => !category || question.category === category).map(
        ({ id, prompt, hint, fact, locationName, category: questionCategory }) => ({
          id,
          prompt,
          hint,
          fact,
          locationName,
          category: questionCategory,
        }),
      );

const MAX_POINTS = 1000;

const pointsForDistance = (distanceKm: number): number =>
  distanceKm <= 25
    ? MAX_POINTS
    : Math.round(MAX_POINTS * Math.exp(-(distanceKm - 25) / 600));

const correctnessForDistance = (
  distanceKm: number,
): "yes" | "partially" | "no" =>
  distanceKm <= 50
    ? "yes"
    : distanceKm <= 250
      ? "partially"
      : "no";

export const checkMockQuestionAnswer = async (
  request: CheckQuestionAnswer,
): Promise<QuestionAnswerFeedback> => {
  const { questionId } = request;
  const question = MOCK_QUESTIONS.find(({ id }) => id === questionId);
  // Testni podatki imajo samo vprašanja na zemljevidu
  if (!("answer" in request)) {
    throw new RangeError(`Testno vprašanje ${questionId} nima možnosti za izbiro.`);
  }
  const { answer } = request;

  if (!question) {
    throw new RangeError(`Testno vprašanje ${questionId} ne obstaja.`);
  }

  // Brez obrisov držav testna vprašanja točkujejo samo po razdalji do točke v državi
  const distanceKm = distanceInKilometers(
    answer,
    question.correctAnswer,
  );

  return {
    correctAnswer: question.correctAnswer,
    distanceKm,
    correctness: correctnessForDistance(distanceKm),
    points: pointsForDistance(distanceKm),
    answerKind: "point",
    answerGeometry: null,
  };
};
