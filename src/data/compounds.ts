import rawData from './n3_kanji_compounds.json';

export interface CompoundWord {
  id: number;
  word: string;       // từ ghép kanji (熟語)
  reading: string;    // cách đọc (hiragana)
  han_viet: string;   // âm Hán Việt (in hoa)
  meaning_vi: string; // nghĩa tiếng Việt
  topic: string;      // mã chủ đề
}

export interface CompoundTopic {
  code: string;
  name: string;
  icon: string;
}

interface RawDataset {
  topics?: Record<string, string>;
  words: CompoundWord[];
}

const raw = rawData as RawDataset;

export const COMPOUND_WORDS: CompoundWord[] = raw.words;

// Thứ tự + icon cho 14 chủ đề. Tên tiếng Việt lấy từ JSON (raw.topics) nếu có,
// fallback về bản dưới đây — nên thêm/đổi chủ đề chỉ cần sửa JSON là đủ.
const TOPIC_META: { code: string; icon: string; fallback: string }[] = [
  { code: 'time', icon: '⏳', fallback: 'Thời gian' },
  { code: 'work', icon: '💼', fallback: 'Công việc' },
  { code: 'society', icon: '🏛️', fallback: 'Xã hội' },
  { code: 'people', icon: '👥', fallback: 'Con người & quan hệ' },
  { code: 'emotion', icon: '💗', fallback: 'Cảm xúc & tâm lý' },
  { code: 'thinking', icon: '🧠', fallback: 'Tư duy & nhận thức' },
  { code: 'action', icon: '⚡', fallback: 'Hành động' },
  { code: 'study', icon: '📚', fallback: 'Học tập & giáo dục' },
  { code: 'health', icon: '🩺', fallback: 'Cơ thể & sức khỏe' },
  { code: 'money', icon: '💰', fallback: 'Tiền bạc & kinh tế' },
  { code: 'communication', icon: '💬', fallback: 'Giao tiếp & ngôn ngữ' },
  { code: 'nature', icon: '🌿', fallback: 'Thiên nhiên' },
  { code: 'place', icon: '🗺️', fallback: 'Nơi chốn & giao thông' },
  { code: 'abstract', icon: '🔷', fallback: 'Trừu tượng & đánh giá' },
];

const wordsByTopic = new Map<string, CompoundWord[]>();
for (const w of COMPOUND_WORDS) {
  const arr = wordsByTopic.get(w.topic);
  if (arr) arr.push(w);
  else wordsByTopic.set(w.topic, [w]);
}

// Chỉ giữ chủ đề thực sự có từ trong dataset; thêm chủ đề lạ (nếu có) vào cuối.
const knownCodes = new Set(TOPIC_META.map(t => t.code));
const extraCodes = [...wordsByTopic.keys()].filter(c => !knownCodes.has(c));

export const COMPOUND_TOPICS: CompoundTopic[] = [
  ...TOPIC_META.filter(t => wordsByTopic.has(t.code)).map(t => ({
    code: t.code,
    icon: t.icon,
    name: raw.topics?.[t.code] ?? t.fallback,
  })),
  ...extraCodes.map(code => ({
    code,
    icon: '🔖',
    name: raw.topics?.[code] ?? code,
  })),
];

export const topicByCode = new Map(COMPOUND_TOPICS.map(t => [t.code, t]));
export const compoundById = new Map(COMPOUND_WORDS.map(w => [w.id, w]));

/** Id dùng cho store.learnedItems (tránh đụng với kanji `k*` / grammar `n3-*`). */
export function compoundKey(id: number): string {
  return `cw${id}`;
}

export function getWordsByTopic(code: string): CompoundWord[] {
  return wordsByTopic.get(code) ?? [];
}

export function searchCompounds(query: string): CompoundWord[] {
  const q = query.trim().toLowerCase();
  if (!q) return COMPOUND_WORDS;
  return COMPOUND_WORDS.filter(w =>
    w.word.includes(q) ||
    w.reading.includes(q) ||
    w.han_viet.toLowerCase().includes(q) ||
    w.meaning_vi.toLowerCase().includes(q)
  );
}

export function getTopicStats(learnedKeys: string[]): Map<string, { total: number; learned: number }> {
  const learnedSet = new Set(learnedKeys);
  const stats = new Map<string, { total: number; learned: number }>();
  for (const t of COMPOUND_TOPICS) {
    const items = getWordsByTopic(t.code);
    stats.set(t.code, {
      total: items.length,
      learned: items.filter(w => learnedSet.has(compoundKey(w.id))).length,
    });
  }
  return stats;
}

export const COMPOUND_TOTAL = COMPOUND_WORDS.length;
