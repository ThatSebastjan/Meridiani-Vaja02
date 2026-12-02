import type {
  Feature,
  FeatureCollection,
  GeoJsonProperties,
  Geometry,
  Position,
} from 'geojson';

export interface LngLat {
  lng: number;
  lat: number;
}

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface RegistrationData extends LoginData {
  username: string;
}

// Gradivo ob vprašanju z izbiro (ujema se z backend/src/questionMedia.ts)
export type QuestionMedia =
  | { type: 'climateChart'; place: string; temperature: number[]; precipitation: number[] }
  | { type: 'populationPyramid'; groups: { age: string; male: number; female: number }[] }
  | { type: 'soilProfile'; horizons: { code: string; depthCm: number; color: string }[]; highlighted?: string }
  | { type: 'mapHighlight'; geometry: AnswerShape };

export interface Question {
  id: number;
  prompt: string;
  hint: string;
  fact: string;
  category?: QuestionCategory;
  maturaOnly?: boolean;
  locationName?: string;
  answerKind?: AnswerKind;
  // Samo pri vprašanjih z izbiro
  options?: string[] | null;
  media?: QuestionMedia | null;
}

// sessionId poveže odgovor z igro prijavljenega uporabnika, da se shrani v zgodovino
export type CheckQuestionAnswer = { sessionId?: string } & (
  | { questionId: number; answer: LngLat }
  | { questionId: number; choice: string }
);

export type AnswerKind = 'point' | 'country' | 'area' | 'line' | 'choice';

// Oblika pravilnega odgovora, ki jo strežnik pošlje po oddaji (gorovje, otok ali reka)
export type AnswerShape = Extract<
  Geometry,
  { type: 'Polygon' | 'MultiPolygon' | 'LineString' | 'MultiLineString' }
>;

export interface QuestionAnswerFeedback {
  correctAnswer: LngLat;
  correctness: 'yes' | 'no' | 'partially';
  points: number;
  // Pri vprašanjih z izbiro razdalje ni
  distanceKm: number | null;
  answerKind: AnswerKind;
  answerGeometry: AnswerShape | null;
  correctChoice?: string | null;
  place?: string | null;
}

export interface CountryGuessQuestion extends Question {
  mapCountries: string[];
}

export interface CountryGuessGame {
  id: string;
  questions: CountryGuessQuestion[];
}

export interface CountryGuessRound {
  gameId: string;
  questionId: number;
}

export interface CheckCountryGuess extends CountryGuessRound {
  answer: string;
}

export interface CountryGuessFeedback {
  isCorrect: boolean;
  // Strežnik ime razkrije šele, ko je država uganjena ali preskočena
  correctAnswer: string | null;
  finished: boolean;
}

export interface CountryGuessResult {
  hits: number;
  totalQuestions: number;
  elapsedMs: number;
  rounds: {
    questionId: number;
    correctAnswer: string;
    submittedAnswer: string | null;
    isCorrect: boolean;
  }[];
}

// Kategorije vprašanj, ki se igrajo na zemljevidu (ujemajo se z backendom)
export const QUESTION_CATEGORIES = [
  'capitals',
  'countries',
  'cities',
  'landforms',
  'seas',
  'islands',
  'lakes',
  'rivers',
  'basins',
  'climate',
  'soils',
  'population',
  'concepts',
] as const;

export type QuestionCategory = (typeof QUESTION_CATEGORIES)[number];

export interface TopicCategory {
  category: QuestionCategory;
  questionCount: number;
}

// Sklop učnega načrta, npr. Južna Evropa
export interface CurriculumTopic {
  id: string;
  name: string;
  mapView: string;
  questionCount: number;
  categories: TopicCategory[];
}

// Tema učnega načrta, npr. Geografija Evrope
export interface CurriculumTheme {
  id: string;
  name: string;
  topics: CurriculumTopic[];
}

export interface QuestionSelection {
  topicId: string;
  // Brez kategorije pridejo vprašanja iz vseh kategorij sklopa
  category: QuestionCategory | null;
  // Pri preverjanju znanja strežnik ne pošlje namigov
  exam?: boolean;
}

export type GeoJsonPosition = Position;
export type GeoJsonGeometry = Geometry;
export type GeoJsonFeature = Feature<Geometry, GeoJsonProperties>;
export type MapGeoData = FeatureCollection<Geometry, GeoJsonProperties>;
