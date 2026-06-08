import type { Level, QuizType, QuizItem } from '@/data/grammar';

export type { Level, QuizType, QuizItem };

export type UrlLevel = 'n5' | 'n4' | 'n3';

export function urlToLevel(url: string): Level {
  return url.toUpperCase() as Level;
}

export function levelToUrl(level: Level): UrlLevel {
  return level.toLowerCase() as UrlLevel;
}

export interface QuizResultDetail {
  quizId: number;
  grammarId: string;
  correct: boolean;
  skipped: boolean;
  userAnswer?: string;
  prompt: string;
}

export interface QuizResult {
  id: string;
  date: string;
  levels: Level[];
  types: QuizType[];
  total: number;
  correct: number;
  duration: number;
  questions: QuizResultDetail[];
}
