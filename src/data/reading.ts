import rawData from './reading.json';

export type PassageType = 'short' | 'medium' | 'long' | 'info';
export type ReadingMode = 'study' | 'mock';

export interface ReadingQuestion {
  question: string;
  options: string[];
  answer_index: number;
  explanation: string;
  grammar_refs?: string[];
}

export interface InfoStructured {
  header: string;
  sections?: { label: string; value: string }[];
  table?: { caption?: string; headers: string[]; rows: string[][] };
  fees?: string[];
  notes?: string[];
}

export interface ReadingPassage {
  id: string;
  type: PassageType;
  level: 'N3';
  title: string;
  topic: string;
  difficulty: 1 | 2 | 3;
  source: 'ai-generated' | 'curated';
  text: string;
  structured?: InfoStructured;
  furigana_hints: Record<string, string>;
  translation_vi: string;
  grammar_refs: string[];
  questions: ReadingQuestion[];
}

interface RawReading {
  title: string;
  version: string;
  stats: {
    total_passages: number;
    by_type: Record<PassageType, number>;
    total_questions: number;
  };
  passages: ReadingPassage[];
}

const raw = rawData as unknown as RawReading;

export const READING_PASSAGES: ReadingPassage[] = raw.passages;
export const READING_STATS = raw.stats;

const passageById = new Map(READING_PASSAGES.map(p => [p.id, p]));

export function getPassageById(id: string): ReadingPassage | undefined {
  return passageById.get(id);
}

export function getPassagesByType(type: PassageType): ReadingPassage[] {
  return READING_PASSAGES.filter(p => p.type === type);
}

export function getPassagesByTopic(topic: string): ReadingPassage[] {
  return READING_PASSAGES.filter(p => p.topic === topic);
}

export interface ReadingSessionConfig {
  mode: ReadingMode;
  types: PassageType[];
  count: number;
  withTimer?: boolean;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildReadingSession(config: ReadingSessionConfig): ReadingPassage[] {
  const pool = READING_PASSAGES.filter(p => config.types.includes(p.type));
  return shuffle(pool).slice(0, config.count);
}

export function getReadingStats() {
  return {
    short: getPassagesByType('short').length,
    medium: getPassagesByType('medium').length,
    long: getPassagesByType('long').length,
    info: getPassagesByType('info').length,
  };
}

/**
 * Apply furigana hints to text — replaces occurrences of kanji words
 * with HTML `<ruby>` tags when `show` is true.
 */
export function applyFurigana(
  text: string,
  hints: Record<string, string>,
  show: boolean
): string {
  if (!show || !text) return text;
  // Sort hints by length DESC to avoid partial overlapping replacements
  const sorted = Object.entries(hints).sort((a, b) => b[0].length - a[0].length);
  let result = text;
  for (const [kanji, reading] of sorted) {
    if (!reading || !kanji) continue;
    // Replace each occurrence; use a marker that won't conflict with itself
    result = result.split(kanji).join(`${kanji}${reading}`);
  }
  return result;
}

export interface ReadingResult {
  id: string;
  date: string;
  mode: ReadingMode;
  withTimer: boolean;
  passageIds: string[];
  duration: number;
  total: number;
  correct: number;
  answers: Array<{
    passageId: string;
    questionIndex: number;
    correct: boolean;
    skipped: boolean;
    userAnswerIndex: number | null;
  }>;
}
