import { useEffect, useState } from 'react';
import { SAMPLE_CHAPTERS } from './sample';
import {
  partQuestions,
  type CourseCard,
  type CourseChapter,
  type CourseIndex,
  type CourseLesson,
  type CourseQuestion,
} from './types';

export * from './types';

// Dữ liệu thật nằm ở src/data/dungmori/ (gitignore, tạo bởi `npm run import:dungmori`).
// Không có file nào thì glob trả về {} và app dùng dữ liệu mẫu.
const indexModules = import.meta.glob<CourseIndex>('../dungmori/index.json', { eager: true, import: 'default' });
const chapterModules = import.meta.glob<CourseChapter>('../dungmori/ch*.json', { import: 'default' });

const importedIndex = Object.values(indexModules)[0] as CourseIndex | undefined;

export const IS_SAMPLE_DATA = !importedIndex;

/** Thứ tự chương trong khoá, kể cả chương chưa có dữ liệu. */
export const COURSE_CHAPTER_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function indexFromChapters(chapters: CourseChapter[]): CourseIndex {
  return {
    format: 'hoc-n3-course-v1',
    source: 'sample',
    importedAt: new Date(0).toISOString(),
    chapters: chapters.map(ch => ({
      chapter: ch.chapter,
      testQuestions: ch.tests.reduce((n, t) => n + t.questions.length, 0),
      lessons: ch.lessons.map(l => ({
        key: l.key,
        bai: l.bai,
        kanjiPreview: l.kanji.cards.map(c => c.front).join(''),
        grammarTitles: l.grammar.units.map(u => u.title),
        cardIds: [...l.kanji.cards, ...l.vocab.cards, ...l.grammar.cards].map(c => c.id),
        counts: {
          kanji: l.kanji.cards.length,
          vocab: l.vocab.cards.length,
          grammar: l.grammar.cards.length,
          questions: partQuestions(l.kanji).length + partQuestions(l.vocab).length + partQuestions(l.grammar).length,
        },
      })),
    })),
  };
}

export const COURSE_INDEX: CourseIndex = importedIndex ?? indexFromChapters(SAMPLE_CHAPTERS);

const cache = new Map<number, CourseChapter>();

export async function loadChapter(chapter: number): Promise<CourseChapter | undefined> {
  const hit = cache.get(chapter);
  if (hit) return hit;
  let data: CourseChapter | undefined;
  if (IS_SAMPLE_DATA) {
    data = SAMPLE_CHAPTERS.find(c => c.chapter === chapter);
  } else {
    const loader = chapterModules[`../dungmori/ch${chapter}.json`];
    data = loader ? await loader() : undefined;
  }
  if (data) cache.set(chapter, data);
  return data;
}

export async function loadAllChapters(): Promise<CourseChapter[]> {
  const list = await Promise.all(COURSE_INDEX.chapters.map(c => loadChapter(c.chapter)));
  return list.filter((c): c is CourseChapter => !!c);
}

type LoadState<T> = { data: T | undefined; loading: boolean; error: string | null };

function useAsync<T>(fn: () => Promise<T | undefined>, deps: unknown[]): LoadState<T> {
  const [state, setState] = useState<LoadState<T>>({ data: undefined, loading: true, error: null });
  useEffect(() => {
    let alive = true;
    setState(s => ({ ...s, loading: true, error: null }));
    fn().then(
      data => alive && setState({ data, loading: false, error: null }),
      err => alive && setState({ data: undefined, loading: false, error: String(err?.message ?? err) }),
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

export function useChapter(chapter: number) {
  return useAsync(() => loadChapter(chapter), [chapter]);
}

export function useAllChapters() {
  return useAsync(loadAllChapters, []);
}

export function findLesson(chapter: CourseChapter | undefined, bai: number): CourseLesson | undefined {
  return chapter?.lessons.find(l => l.bai === bai);
}

export function allCards(chapters: CourseChapter[]): CourseCard[] {
  return chapters.flatMap(ch => ch.lessons.flatMap(l => [...l.kanji.cards, ...l.vocab.cards, ...l.grammar.cards]));
}

export function allQuestions(chapters: CourseChapter[]): CourseQuestion[] {
  return chapters.flatMap(ch => [
    ...ch.lessons.flatMap(l => [...partQuestions(l.kanji), ...partQuestions(l.vocab), ...partQuestions(l.grammar)]),
    ...ch.tests.flatMap(t => t.questions),
  ]);
}
