import { requestJson } from './api';
import type { Question, QuestionSelection } from './types';

export interface GameSessionSummary {
  id: string;
  points: number;
  correctCount: number;
  answerCount: number;
}

const toSession = (data: unknown): GameSessionSummary => {
  const value = data as Record<string, unknown> | null;
  if (
    !value ||
    typeof value.id !== 'string' ||
    typeof value.points !== 'number' ||
    typeof value.correctCount !== 'number' ||
    typeof value.answerCount !== 'number'
  ) {
    throw new TypeError('Invalid game session returned by the API');
  }
  return { id: value.id, points: value.points, correctCount: value.correctCount, answerCount: value.answerCount };
};

export type SessionRequest = ({ mode: 'practice' | 'exam' } & QuestionSelection) | { mode: 'review' | 'daily' };

// Samo za prijavljene uporabnike: odgovori z id igre se shranijo v zgodovino
export const createGameSession = async (request: SessionRequest) =>
  toSession(
    await requestJson('/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    }),
  );

// Vprašanja za »Ponovi napake«; strežnik jih izbere po Leitnerjevem sistemu
export const getReviewQuestions = async (): Promise<Question[]> => {
  const data = await requestJson('/review');
  if (!Array.isArray(data)) {
    throw new TypeError('Invalid review questions returned by the API');
  }
  return data as Question[];
};

export const getReviewCount = async (): Promise<number> => {
  const data = (await requestJson('/review/count')) as { due?: unknown } | null;
  return typeof data?.due === 'number' ? data.due : 0;
};

export const finishGameSession = async (sessionId: string) =>
  toSession(await requestJson(`/sessions/${encodeURIComponent(sessionId)}/finish`, { method: 'POST' }));
