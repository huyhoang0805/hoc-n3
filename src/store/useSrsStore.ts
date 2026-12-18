import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { schedule, scheduleAnswer, SRS_CONFIG, type Grade, type SrsState } from '@/lib/srs';

export interface DayStat {
  reviews: number;
  newCards: number;
  correct: number;
  wrong: number;
}

export interface SrsSettings {
  /** Số thẻ mới mỗi lượt học */
  newPerSession: number;
  /** Mục tiêu thẻ mới mỗi ngày (chỉ để hiển thị) */
  newPerDay: number;
  autoSpeak: boolean;
}

interface SrsStore {
  /** Khoá: "c:<cardId>" cho thẻ, "q:<questionId>" cho câu hỏi */
  items: Record<string, SrsState>;
  /** Khoá: YYYY-MM-DD (giờ địa phương, ngày bắt đầu lúc 4 giờ sáng) */
  days: Record<string, DayStat>;
  settings: SrsSettings;
  gradeCard: (cardId: string, grade: Grade) => SrsState;
  answerQuestion: (questionId: string, correct: boolean) => SrsState;
  resetKeys: (keys: string[]) => void;
  updateSettings: (patch: Partial<SrsSettings>) => void;
}

export const cardKey = (id: string) => `c:${id}`;
export const questionKey = (id: string) => `q:${id}`;

/** Ngày học, đổi ngày lúc 4 giờ sáng giống lịch ôn. */
export function studyDayKey(now = Date.now()): string {
  const d = new Date(now - SRS_CONFIG.dayStartsAtHour * 3_600_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const emptyDay = (): DayStat => ({ reviews: 0, newCards: 0, correct: 0, wrong: 0 });

function bumpDay(days: Record<string, DayStat>, patch: Partial<DayStat>): Record<string, DayStat> {
  const key = studyDayKey();
  const cur = days[key] ?? emptyDay();
  return {
    ...days,
    [key]: {
      reviews: cur.reviews + (patch.reviews ?? 0),
      newCards: cur.newCards + (patch.newCards ?? 0),
      correct: cur.correct + (patch.correct ?? 0),
      wrong: cur.wrong + (patch.wrong ?? 0),
    },
  };
}

export const useSrsStore = create<SrsStore>()(
  persist(
    (set, get) => ({
      items: {},
      days: {},
      settings: { newPerSession: 10, newPerDay: 20, autoSpeak: false },

      gradeCard: (cardId, grade) => {
        const key = cardKey(cardId);
        const prev = get().items[key];
        const next = schedule(prev, grade, Date.now());
        set(s => ({
          items: { ...s.items, [key]: next },
          days: bumpDay(s.days, {
            reviews: 1,
            newCards: prev ? 0 : 1,
            correct: grade > 1 ? 1 : 0,
            wrong: grade === 1 ? 1 : 0,
          }),
        }));
        return next;
      },

      answerQuestion: (questionId, correct) => {
        const key = questionKey(questionId);
        const next = scheduleAnswer(get().items[key], correct, Date.now());
        set(s => ({
          items: { ...s.items, [key]: next },
          days: bumpDay(s.days, { reviews: 1, correct: correct ? 1 : 0, wrong: correct ? 0 : 1 }),
        }));
        return next;
      },

      resetKeys: keys =>
        set(s => {
          const items = { ...s.items };
          for (const k of keys) delete items[k];
          return { items };
        }),

      updateSettings: patch => set(s => ({ settings: { ...s.settings, ...patch } })),
    }),
    { name: 'hoc-n3-srs', version: 1 },
  ),
);

/** Số ngày học liên tiếp tính đến hôm nay (hoặc hôm qua nếu hôm nay chưa học). */
export function studyStreak(days: Record<string, DayStat>, now = Date.now()): number {
  let streak = 0;
  let t = now;
  if (!days[studyDayKey(t)]?.reviews) t -= 86_400_000;
  while (days[studyDayKey(t)]?.reviews) {
    streak++;
    t -= 86_400_000;
  }
  return streak;
}
