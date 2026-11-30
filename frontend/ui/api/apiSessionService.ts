import { requestJson } from './api';
import type { QuestionSelection } from './types';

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

// Samo za prijavljene uporabnike: odgovori z id igre se shranijo v zgodovino
export const createGameSession = async ({ topicId, category }: QuestionSelection) =>
  toSession(
    await requestJson('/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topicId, category }),
    }),
  );

export const finishGameSession = async (sessionId: string) =>
  toSession(await requestJson(`/sessions/${encodeURIComponent(sessionId)}/finish`, { method: 'POST' }));
