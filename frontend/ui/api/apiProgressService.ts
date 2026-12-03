import { requestJson } from './api';

export interface TopicProgress {
  id: string;
  name: string;
  questionCount: number;
  answeredCount: number;
  // Odstotek vseh vprašanj sklopa, ki so obvladana
  mastery: number;
  // Odstotek pravilnih med odgovorjenimi; null, dokler ni odgovorov
  accuracy: number | null;
}

export interface Progress {
  readiness: number;
  answeredCount: number;
  correctCount: number;
  themes: { id: string; name: string; topics: TopicProgress[] }[];
  weakSpots: { id: string; name: string; accuracy: number }[];
}

export interface HistoryEntry {
  id: string;
  topicName: string | null;
  mode: 'practice' | 'review' | 'exam';
  startedAt: string;
  points: number;
  correctCount: number;
  answerCount: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

export const getProgress = async (): Promise<Progress> => {
  const data = await requestJson('/me/progress');
  if (!isRecord(data) || typeof data.readiness !== 'number' || !Array.isArray(data.themes) || !Array.isArray(data.weakSpots)) {
    throw new TypeError('Invalid progress returned by the API');
  }
  return data as unknown as Progress;
};

export const getHistory = async (): Promise<HistoryEntry[]> => {
  const data = await requestJson('/me/history');
  if (!Array.isArray(data)) {
    throw new TypeError('Invalid history returned by the API');
  }
  return data as HistoryEntry[];
};
