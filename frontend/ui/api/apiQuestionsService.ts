import { requestJson } from './api';
import { QUESTION_CATEGORIES } from './types';
import type {
  CheckQuestionAnswer,
  LngLat,
  Question,
  QuestionAnswerFeedback,
  AnswerKind,
  AnswerShape,
  QuestionMedia,
  CurriculumTheme,
  QuestionCategory,
  QuestionSelection,
} from './types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isLngLat = (value: unknown): value is LngLat =>
  isRecord(value) &&
  typeof value.lng === 'number' &&
  Number.isFinite(value.lng) &&
  typeof value.lat === 'number' &&
  Number.isFinite(value.lat);

const isQuestionCategory = (value: unknown): value is QuestionCategory =>
  typeof value === 'string' && (QUESTION_CATEGORIES as readonly string[]).includes(value);

const isTheme = (value: unknown): value is CurriculumTheme =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.name === 'string' &&
  Array.isArray(value.topics) &&
  value.topics.every(
    (topic) =>
      isRecord(topic) &&
      typeof topic.id === 'string' &&
      typeof topic.name === 'string' &&
      typeof topic.mapView === 'string' &&
      typeof topic.questionCount === 'number' &&
      Array.isArray(topic.categories) &&
      topic.categories.every(
        (entry) => isRecord(entry) && isQuestionCategory(entry.category) && typeof entry.questionCount === 'number',
      ),
  );

const ANSWER_KINDS: readonly AnswerKind[] = ['point', 'country', 'area', 'line', 'choice'];
const MEDIA_TYPES: readonly QuestionMedia['type'][] = ['climateChart', 'populationPyramid', 'soilProfile', 'mapHighlight'];

// Podrobnosti gradiva preveri backend ob seedu, tu je dovolj tip
const isMedia = (value: unknown): value is QuestionMedia =>
  isRecord(value) && typeof value.type === 'string' && (MEDIA_TYPES as readonly string[]).includes(value.type);
const SHAPE_TYPES: readonly AnswerShape['type'][] = ['Polygon', 'MultiPolygon', 'LineString', 'MultiLineString'];

const isAnswerKind = (value: unknown): value is AnswerKind =>
  typeof value === 'string' && (ANSWER_KINDS as readonly string[]).includes(value);

// Natančno preverjanje koordinat ni potrebno, obliko riše samo zemljevid
const isAnswerShape = (value: unknown): value is AnswerShape =>
  isRecord(value) &&
  typeof value.type === 'string' &&
  (SHAPE_TYPES as readonly string[]).includes(value.type) &&
  Array.isArray(value.coordinates);

const isCorrectness = (value: unknown): value is QuestionAnswerFeedback['correctness'] =>
  value === 'yes' || value === 'no' || value === 'partially';

const isQuestion = (value: unknown): value is Question =>
  isRecord(value) &&
  typeof value.id === 'number' &&
  Number.isFinite(value.id) &&
  typeof value.prompt === 'string' &&
  typeof value.hint === 'string' &&
  typeof value.fact === 'string' &&
  (typeof value.locationName === 'undefined' || typeof value.locationName === 'string') &&
  (typeof value.category === 'undefined' || isQuestionCategory(value.category)) &&
  (typeof value.maturaOnly === 'undefined' || typeof value.maturaOnly === 'boolean') &&
  (typeof value.answerKind === 'undefined' || isAnswerKind(value.answerKind)) &&
  (value.options === undefined ||
    value.options === null ||
    (Array.isArray(value.options) && value.options.every((option) => typeof option === 'string'))) &&
  (value.media === undefined || value.media === null || isMedia(value.media));

export const checkQuestionAnswer = async (
  checkQuestionAnswer: CheckQuestionAnswer,
): Promise<QuestionAnswerFeedback> => {
  const data = await requestJson('/questions/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(checkQuestionAnswer),
  });

  if (
    !isRecord(data) ||
    !isLngLat(data.correctAnswer) ||
    !isCorrectness(data.correctness) ||
    typeof data.points !== 'number' ||
    !Number.isFinite(data.points) ||
    (data.distanceKm !== null && (typeof data.distanceKm !== 'number' || !Number.isFinite(data.distanceKm))) ||
    !isAnswerKind(data.answerKind) ||
    (data.answerGeometry !== null && !isAnswerShape(data.answerGeometry))
  ) {
    throw new TypeError('Invalid question answer feedback returned by the API');
  }

  return {
    correctAnswer: data.correctAnswer,
    correctness: data.correctness,
    points: data.points,
    distanceKm: data.distanceKm,
    answerKind: data.answerKind,
    answerGeometry: data.answerGeometry,
    correctChoice: typeof data.correctChoice === 'string' ? data.correctChoice : null,
    place: typeof data.place === 'string' ? data.place : null,
  };
};

export const getTopics = async (): Promise<CurriculumTheme[]> => {
  const data = await requestJson('/topics');

  if (!Array.isArray(data) || !data.every(isTheme)) {
    throw new TypeError('Invalid topics returned by the API');
  }

  return data;
};

export const getQuestionsForTopic = async ({ topicId, category, exam }: QuestionSelection): Promise<Question[]> => {
  const query = new URLSearchParams({ topic: topicId });
  if (category) {
    query.set('category', category);
  }
  if (exam) {
    query.set('mode', 'exam');
  }
  const data = await requestJson(`/questions?${query}`);

  if (!Array.isArray(data) || !data.every(isQuestion)) {
    throw new TypeError('Invalid questions returned by the API');
  }

  return data;
};
