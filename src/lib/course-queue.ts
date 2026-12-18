import type { CourseCard } from '@/data/course';
import { isDue, retrievability, type SrsState } from '@/lib/srs';

export type FlashcardMode = 'study' | 'review' | 'cram';

const keyOf = (c: CourseCard) => `c:${c.id}`;

/**
 * Hàng thẻ cho một lượt học.
 *  - study: thẻ đến hạn trước, sau đó tối đa `newLimit` thẻ mới
 *  - review: chỉ thẻ đến hạn
 *  - cram: ôn sớm 15 thẻ có độ nhớ ước tính thấp nhất (chưa đến hạn)
 */
export function buildCardQueue(
  cards: CourseCard[],
  items: Record<string, SrsState>,
  mode: FlashcardMode,
  newLimit: number,
  now: number,
  shuffle = false,
): CourseCard[] {
  const stateOf = (c: CourseCard) => items[keyOf(c)];
  if (mode === 'cram') {
    const cram = cards
      .filter(c => stateOf(c) && !isDue(stateOf(c), now))
      .sort((a, b) => retrievability(stateOf(a), now) - retrievability(stateOf(b), now))
      .slice(0, 15);
    return shuffle ? shuffleArray(cram) : cram;
  }
  const due = cards.filter(c => isDue(stateOf(c), now)).sort((a, b) => stateOf(a)!.due - stateOf(b)!.due);
  if (mode === 'review') return shuffle ? shuffleArray(due) : due;
  // Trộn: chọn thẻ mới ngẫu nhiên trong cả nhóm (không chỉ lấy theo thứ tự bài), rồi xen với thẻ ôn
  const freshPool = cards.filter(c => !stateOf(c));
  const fresh = (shuffle ? shuffleArray(freshPool) : freshPool).slice(0, newLimit);
  return shuffle ? shuffleArray([...due, ...fresh]) : [...due, ...fresh];
}

/** Xáo trộn ngẫu nhiên (Fisher–Yates), không sửa mảng gốc. */
export function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Xáo trộn ổn định theo seed (để không đổi thứ tự mỗi lần render). */
export function seededShuffle<T>(arr: T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const rand = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
