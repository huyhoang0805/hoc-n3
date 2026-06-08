import { QUIZ_ITEMS, getItemsByLevel } from '@/data/grammar';
import type { Level, QuizType, QuizItem } from '@/data/grammar';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildQuizSession(
  levels: Level[],
  count: number,
  types: QuizType[]
): QuizItem[] {
  const pool = QUIZ_ITEMS.filter(q => levels.includes(q.level) && types.includes(q.type));
  return shuffle(pool).slice(0, count);
}

export function getLevelStats(): Record<Level, number> {
  return {
    N5: getItemsByLevel('N5').length,
    N4: getItemsByLevel('N4').length,
    N3: getItemsByLevel('N3').length,
  };
}

export function getQuizAvailable(levels: Level[], types: QuizType[]): number {
  return QUIZ_ITEMS.filter(q => levels.includes(q.level) && types.includes(q.type)).length;
}
