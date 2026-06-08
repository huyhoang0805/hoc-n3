import rawData from './minna.json';

export type MinnaLevel = 'N5' | 'N4';

export interface MinnaVocab {
  kana: string;
  kanji: string | null;
  romaji: string;
  meaning_vi: string;
  meaning_en: string;
}

export interface MinnaGrammar {
  title: string;
  body: string;
}

export interface MinnaLesson {
  lesson: number;
  level: MinnaLevel;
  book: string;
  vocab_count: number;
  vocab_vn_translated: number;
  vocab: MinnaVocab[];
  grammar_count: number;
  grammar: MinnaGrammar[];
}

interface RawData {
  title: string;
  sources: string[];
  scrapedAt: string;
  totals: {
    lessons: number;
    vocab: number;
    vocab_with_vietnamese: number;
    grammar: number;
    vn_coverage_pct: number;
  };
  lessons: MinnaLesson[];
}

const raw = rawData as unknown as RawData;

export const MINNA_LESSONS: MinnaLesson[] = raw.lessons;
export const MINNA_TOTALS = raw.totals;

const lessonById = new Map(MINNA_LESSONS.map(l => [l.lesson, l]));

export function getLessonByNumber(no: number): MinnaLesson | undefined {
  return lessonById.get(no);
}

export function getLessonsByLevel(level: MinnaLevel): MinnaLesson[] {
  return MINNA_LESSONS.filter(l => l.level === level);
}

export function searchLessons(query: string): MinnaLesson[] {
  const q = query.toLowerCase().trim();
  if (!q) return MINNA_LESSONS;
  return MINNA_LESSONS.filter(l => {
    if (String(l.lesson).includes(q)) return true;
    return l.vocab.some(v =>
      v.kana.includes(q) ||
      (v.kanji && v.kanji.includes(q)) ||
      v.meaning_vi.toLowerCase().includes(q) ||
      v.meaning_en.toLowerCase().includes(q) ||
      v.romaji.toLowerCase().includes(q)
    );
  });
}

/** Build vocab id used in `learnedItems` store. */
export function vocabId(lesson: number, idx: number): string {
  return `mv_${lesson}_${idx}`;
}

/** Build lesson completion id used in `learnedItems` store. */
export function lessonId(lesson: number): string {
  return `ml_${lesson}`;
}

/** Build lesson-scoped kanji id used in `learnedItems` store. */
export function lessonKanjiId(lesson: number, kanji: string): string {
  return `mk_${lesson}_${kanji}`;
}

const KANJI_REGEX = /[一-鿿㐀-䶿]/g;

export interface MinnaLessonKanji {
  /** The kanji character */
  kanji: string;
  /** Vocab entries in this lesson that contain the kanji */
  vocabExamples: MinnaVocab[];
  /** The lesson where this kanji was extracted */
  lesson: number;
}

/**
 * Extract unique single kanji characters from a lesson's vocab.
 * For each kanji, attach the vocab entries that contain it as examples.
 */
export function getKanjiForLesson(lessonNo: number): MinnaLessonKanji[] {
  const lesson = lessonById.get(lessonNo);
  if (!lesson) return [];

  const map = new Map<string, MinnaVocab[]>();
  lesson.vocab.forEach(v => {
    if (!v.kanji) return;
    const chars = v.kanji.match(KANJI_REGEX);
    if (!chars) return;
    const unique = [...new Set(chars)];
    unique.forEach(k => {
      if (!map.has(k)) map.set(k, []);
      const arr = map.get(k)!;
      if (!arr.some(ex => ex.kana === v.kana && ex.kanji === v.kanji)) {
        arr.push(v);
      }
    });
  });

  return Array.from(map.entries()).map(([kanji, vocabExamples]) => ({
    kanji,
    vocabExamples,
    lesson: lessonNo,
  }));
}

export interface MinnaCombinedKanji {
  kanji: string;
  /** Examples grouped per source lesson */
  bySource: Array<{ lesson: number; vocab: MinnaVocab[] }>;
}

/**
 * Combine kanji from multiple lessons. Duplicates are merged but each
 * source lesson's vocab examples are preserved separately.
 */
export function getKanjiForLessons(lessonNos: number[]): MinnaCombinedKanji[] {
  const map = new Map<string, MinnaCombinedKanji>();
  lessonNos.forEach(no => {
    const entries = getKanjiForLesson(no);
    entries.forEach(e => {
      if (!map.has(e.kanji)) {
        map.set(e.kanji, { kanji: e.kanji, bySource: [] });
      }
      map.get(e.kanji)!.bySource.push({ lesson: no, vocab: e.vocabExamples });
    });
  });
  return Array.from(map.values());
}

export function getLessonKanjiCount(lessonNo: number): number {
  return getKanjiForLesson(lessonNo).length;
}
