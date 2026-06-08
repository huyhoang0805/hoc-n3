import rawData from './grammar.json';
import { SECTION_MAP, SECTIONS_BY_LEVEL } from './grammar-sections';

export type Level = 'N5' | 'N4' | 'N3';
export type QuizType = 'meaning' | 'pattern' | 'fill';

export interface Furigana {
  text: string;
  reading: string;
}

export interface Example {
  jp: string;
  romaji: string;
  vi: string;
  furigana: Furigana[];
}

export interface GrammarItem {
  id: string;
  level: Level;
  title: string;
  romaji: string;
  meaning_vi: string;
  structure: string;
  explanation_vi: string;
  examples: Example[];
  notes: string;
  related: string[];
  section_id: string;
}

export interface QuizItem {
  id: number;
  type: QuizType;
  level: Level;
  grammar_id: string;
  question: string;
  prompt: string;
  options: string[];
  answer: string;
  answer_index: number;
  explanation: string;
  sentence_jp?: string;
  sentence_vi?: string;
}

export interface GrammarSection {
  id: string;
  title: string;
  icon: string;
  level: Level;
  items: GrammarItem[];
}

interface RawDataset {
  grammar: Omit<GrammarItem, 'section_id'>[];
  quiz: QuizItem[];
  stats: {
    total_grammar: number;
    by_level: Record<Level, number>;
    total_examples: number;
    total_quiz: number;
    quiz_types: QuizType[];
  };
  levels: Record<Level, { name_vi: string; count: number }>;
}

const raw = rawData as RawDataset;

const FALLBACK_SECTION_ID = (level: Level) => `s${level.toLowerCase().slice(1)}-other`;

export const GRAMMAR_ITEMS: GrammarItem[] = raw.grammar.map(item => ({
  ...item,
  section_id: SECTION_MAP[item.id] ?? FALLBACK_SECTION_ID(item.level),
}));

export const QUIZ_ITEMS: QuizItem[] = raw.quiz;

export const GRAMMAR_STATS = raw.stats;
export const GRAMMAR_LEVELS = raw.levels;

const itemById = new Map(GRAMMAR_ITEMS.map(g => [g.id, g]));

export function getGrammarById(id: string): GrammarItem | undefined {
  return itemById.get(id);
}

export function getItemsByLevel(level: Level): GrammarItem[] {
  return GRAMMAR_ITEMS.filter(g => g.level === level);
}

export function getQuizByLevel(level: Level): QuizItem[] {
  return QUIZ_ITEMS.filter(q => q.level === level);
}

export function getSectionsByLevel(level: Level): GrammarSection[] {
  const sectionDefs = SECTIONS_BY_LEVEL[level];
  const itemsByLevel = getItemsByLevel(level);

  const sections: GrammarSection[] = sectionDefs.map(def => ({
    id: def.id,
    title: def.title,
    icon: def.icon,
    level,
    items: itemsByLevel.filter(it => it.section_id === def.id),
  }));

  const fallbackId = FALLBACK_SECTION_ID(level);
  const fallbackItems = itemsByLevel.filter(it => it.section_id === fallbackId);
  if (fallbackItems.length > 0) {
    sections.push({
      id: fallbackId,
      title: 'Khác',
      icon: '📌',
      level,
      items: fallbackItems,
    });
  }

  return sections.filter(s => s.items.length > 0);
}

export function searchGrammar(query: string, level?: Level): GrammarItem[] {
  const q = query.toLowerCase().trim();
  if (!q) return level ? getItemsByLevel(level) : GRAMMAR_ITEMS;
  const pool = level ? getItemsByLevel(level) : GRAMMAR_ITEMS;
  return pool.filter(item =>
    item.title.toLowerCase().includes(q) ||
    item.romaji.toLowerCase().includes(q) ||
    item.meaning_vi.toLowerCase().includes(q) ||
    item.explanation_vi.toLowerCase().includes(q) ||
    item.structure.toLowerCase().includes(q)
  );
}

export function getAllItems(): GrammarItem[] {
  return GRAMMAR_ITEMS;
}

export function getTotalCount(): number {
  return GRAMMAR_ITEMS.length;
}

const LEVEL_META: Record<Level, { label: string; badge: string; color: string; desc: string }> = {
  N5: { label: 'N5', badge: '🟢', color: 'green', desc: 'Sơ cấp – Trợ từ, chia động từ, tính từ, cấu trúc nền tảng' },
  N4: { label: 'N4', badge: '🔵', color: 'blue', desc: 'Sơ trung cấp – Thể て mở rộng, điều kiện, suy đoán, こと/よう' },
  N3: { label: 'N3', badge: '🔴', color: 'red', desc: 'Trung cấp – Nhượng bộ, đối lập, sắc thái tinh tế, văn viết' },
};

export function getLevelMeta(level: Level) {
  return LEVEL_META[level];
}
