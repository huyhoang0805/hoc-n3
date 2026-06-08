import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { QuizResult } from '@/types';
import type { ReadingResult } from '@/data/reading';

interface AppStore {
  learnedItems: string[];
  toggleLearned: (id: string) => void;
  isLearned: (id: string) => boolean;

  quizHistory: QuizResult[];
  addQuizResult: (result: QuizResult) => void;
  clearQuizHistory: () => void;

  readingHistory: ReadingResult[];
  addReadingResult: (result: ReadingResult) => void;
  clearReadingHistory: () => void;

  showFurigana: boolean;
  toggleFurigana: () => void;
  setFurigana: (on: boolean) => void;
}

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      learnedItems: [],

      toggleLearned: (id: string) => {
        const current = get().learnedItems;
        if (current.includes(id)) {
          set({ learnedItems: current.filter(i => i !== id) });
        } else {
          set({ learnedItems: [...current, id] });
        }
      },

      isLearned: (id: string) => {
        return get().learnedItems.includes(id);
      },

      quizHistory: [],

      addQuizResult: (result: QuizResult) => {
        set(state => ({
          quizHistory: [result, ...state.quizHistory].slice(0, 20),
        }));
      },

      clearQuizHistory: () => {
        set({ quizHistory: [] });
      },

      readingHistory: [],

      addReadingResult: (result: ReadingResult) => {
        set(state => ({
          readingHistory: [result, ...state.readingHistory].slice(0, 20),
        }));
      },

      clearReadingHistory: () => {
        set({ readingHistory: [] });
      },

      showFurigana: true,

      toggleFurigana: () => set(state => ({ showFurigana: !state.showFurigana })),

      setFurigana: (on: boolean) => set({ showFurigana: on }),
    }),
    {
      name: 'hoc-n3-storage',
      version: 3,
      migrate: (persistedState, version) => {
        const state = persistedState as Partial<AppStore> | undefined;
        if (!state) return state;
        if (version < 2) {
          const keepKanjiOnly = (state.learnedItems ?? []).filter(id => /^k\d+/.test(id));
          return { ...state, learnedItems: keepKanjiOnly, showFurigana: true, readingHistory: [] };
        }
        if (version < 3) {
          return { ...state, readingHistory: [] };
        }
        return state;
      },
    }
  )
);
