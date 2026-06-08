import rawData from './kanji_n3_data.json';

export interface KanjiGroup {
  id: string;
  name: string;
  icon: string;
  color: string;
  desc: string;
}

export interface KanjiWord {
  word: string;
  reading: string;
  meaning: string;
}

export interface KanjiItem {
  id: string;
  k: string;
  on: string;
  kun: string;
  vi: string;
  rad: string;
  rn: string;
  st: number;
  g: string;
  w: KanjiWord[];
  tip: string;
}

const raw = rawData as unknown as {
  meta: { total_groups: number; total_kanji: number };
  groups: KanjiGroup[];
  kanji: Array<{
    id: string; k: string; on: string; kun: string; vi: string;
    rad: string; rn: string; st: number; g: string;
    w: [string, string, string][];
    tip: string;
  }>;
};

export const KANJI_GROUPS: KanjiGroup[] = raw.groups;

export const KANJI_LIST: KanjiItem[] = raw.kanji.map(item => ({
  ...item,
  w: item.w.map(([word, reading, meaning]) => ({ word, reading, meaning })),
}));

export const KANJI_META = raw.meta;

// Lookup maps
export const groupById = new Map(KANJI_GROUPS.map(g => [g.id, g]));
export const kanjiById = new Map(KANJI_LIST.map(k => [k.id, k]));

export function getKanjiByGroup(gid: string): KanjiItem[] {
  return KANJI_LIST.filter(k => k.g === gid);
}

export function searchKanji(query: string): KanjiItem[] {
  const q = query.toLowerCase().trim();
  if (!q) return KANJI_LIST;
  return KANJI_LIST.filter(k =>
    k.k.includes(q) ||
    k.vi.toLowerCase().includes(q) ||
    k.on.toLowerCase().includes(q) ||
    k.kun.toLowerCase().includes(q) ||
    k.rn.toLowerCase().includes(q) ||
    k.w.some(w => w.word.includes(q) || w.meaning.toLowerCase().includes(q))
  );
}

export function getGroupStats(learnedIds: string[]): Map<string, { total: number; learned: number }> {
  const stats = new Map<string, { total: number; learned: number }>();
  for (const g of KANJI_GROUPS) {
    const items = getKanjiByGroup(g.id);
    stats.set(g.id, {
      total: items.length,
      learned: items.filter(k => learnedIds.includes(k.id)).length,
    });
  }
  return stats;
}
