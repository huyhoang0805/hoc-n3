import rawData from './new-data/n3_kanji_flashcard.json';

export interface FuriganaToken {
  text: string;
  reading: string;
}

export interface ExampleSentence {
  jp: string;
  vi: string;
  furigana: FuriganaToken[];
}

export interface TopicV2 {
  key: string;
  name_vi: string;
  count: number;
}

interface RawKanji {
  kanji: string;
  han_viet: string;
  onyomi: string[];
  kunyomi: string[];
  meaning_vi: string;
  meaning_en: string;
  stroke_count: number;
}

interface RawVocab {
  word: string;
  topic: string;
  reading: string;
  all_readings: string[];
  meaning_vi: string;
  meaning_en: string;
  example: ExampleSentence;
}

export interface KanjiFlashV2 {
  id: string;
  category: 'kanji';
  word: string;
  han_viet: string;
  onyomi: string[];
  kunyomi: string[];
  meaning_vi: string;
  meaning_en: string;
  stroke_count: number;
}

export interface VocabFlashV2 {
  id: string;
  category: 'vocab';
  word: string;
  topic: string;
  reading: string;
  all_readings: string[];
  meaning_vi: string;
  meaning_en: string;
  example: ExampleSentence;
}

export type FlashV2Item = KanjiFlashV2 | VocabFlashV2;

const raw = rawData as unknown as {
  level: string;
  title: string;
  version: string;
  topics: TopicV2[];
  kanji_list: RawKanji[];
  vocab_list: RawVocab[];
};

export const TOPICS_V2: TopicV2[] = raw.topics;

export const TOPIC_NAME_MAP: Record<string, string> = Object.fromEntries(
  raw.topics.map(t => [t.key, t.name_vi])
);

export const KANJI_V2: KanjiFlashV2[] = raw.kanji_list.map(k => ({
  id: `v2-k-${k.kanji}`,
  category: 'kanji',
  word: k.kanji,
  han_viet: k.han_viet,
  onyomi: k.onyomi,
  kunyomi: k.kunyomi,
  meaning_vi: k.meaning_vi,
  meaning_en: k.meaning_en,
  stroke_count: k.stroke_count,
}));

export const VOCAB_V2: VocabFlashV2[] = raw.vocab_list.map(v => ({
  id: `v2-v-${v.word}`,
  category: 'vocab',
  word: v.word,
  topic: v.topic,
  reading: v.reading,
  all_readings: v.all_readings,
  meaning_vi: v.meaning_vi,
  meaning_en: v.meaning_en,
  example: v.example,
}));

export const FLASH_V2_ALL: FlashV2Item[] = [...KANJI_V2, ...VOCAB_V2];

export const FLASH_V2_META = {
  total: FLASH_V2_ALL.length,
  totalKanji: KANJI_V2.length,
  totalVocab: VOCAB_V2.length,
};
