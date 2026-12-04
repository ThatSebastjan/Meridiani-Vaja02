import { requestJson } from './api';
import type { Question } from './types';

export interface Badge {
  id: string;
  earned: boolean;
  progress: number;
  target: number;
}

export interface Achievements {
  streak: { current: number; best: number; playedToday: boolean };
  dailyDoneToday: boolean;
  badges: Badge[];
}

export interface DailyChallenge {
  date: string;
  questions: Question[];
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

export const getAchievements = async (): Promise<Achievements> => {
  const data = await requestJson('/me/achievements');
  if (!isRecord(data) || !isRecord(data.streak) || !Array.isArray(data.badges)) {
    throw new TypeError('Invalid achievements returned by the API');
  }
  return data as unknown as Achievements;
};

// Dnevni izziv je javen, igrajo ga lahko tudi neprijavljeni dijaki
export const getDailyChallenge = async (): Promise<DailyChallenge> => {
  const data = await requestJson('/daily');
  if (!isRecord(data) || typeof data.date !== 'string' || !Array.isArray(data.questions)) {
    throw new TypeError('Invalid daily challenge returned by the API');
  }
  return data as unknown as DailyChallenge;
};
