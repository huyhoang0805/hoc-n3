// Dữ liệu mẫu tự soạn, dùng khi chưa nạp dữ liệu khoá học thật (npm run import:dungmori).
// Giúp app chạy và kiểm thử được khi deploy công khai mà không chứa nội dung có bản quyền.
import type { CourseCard, CourseChapter, CourseQuestion } from './types';

const r = (kanji: string, kana: string) => `<ruby>${kanji}<rt>${kana}</rt></ruby>`;
const BLANK = '（\u3000）';
const hl = (s: string) => `<span style="color:#f97316">${s}</span>`;

const kanji: CourseCard[] = [
  {
    id: 'sample-k1', part: 'kanji', deck: 'Flashcards chữ Hán (mẫu)', frontHtml: '練', front: '練',
    hanViet: 'LUYỆN', meaning: 'rèn luyện, tập',
    examples: [{ jp: `${r('練習', 'れんしゅう')} - luyện tập` }, { jp: `${r('訓練', 'くんれん')} - huấn luyện` }],
  },
  {
    id: 'sample-k2', part: 'kanji', deck: 'Flashcards chữ Hán (mẫu)', frontHtml: '習', front: '習',
    hanViet: 'TẬP', meaning: 'học, tập, thói quen',
    examples: [{ jp: `${r('習', 'なら')}う - học (từ ai đó)` }, { jp: `${r('学習', 'がくしゅう')} - học tập` }],
  },
  {
    id: 'sample-k3', part: 'kanji', deck: 'Flashcards chữ Hán (mẫu)', frontHtml: '復', front: '復',
    hanViet: 'PHỤC', meaning: 'lặp lại, trở lại',
    examples: [{ jp: `${r('復習', 'ふくしゅう')} - ôn tập` }, { jp: `${r('回復', 'かいふく')} - hồi phục` }],
  },
  {
    id: 'sample-k4', part: 'kanji', deck: 'Flashcards chữ Hán (mẫu)', frontHtml: '覚', front: '覚',
    hanViet: 'GIÁC', meaning: 'nhớ, cảm giác, tỉnh giấc',
    examples: [{ jp: `${r('覚', 'おぼ')}える - nhớ, học thuộc` }, { jp: `${r('目覚', 'めざ')}まし - đồng hồ báo thức` }],
  },
];

const vocabDeck = 'Flashcards từ vựng (mẫu)';
const vocab: CourseCard[] = [
  {
    id: 'sample-v1', part: 'vocab', deck: vocabDeck, frontHtml: '復習', front: '復習', reading: 'ふくしゅう',
    hanViet: 'PHỤC TẬP', wordType: 'Danh từ / Động từ する', meaning: 'ôn tập, ôn bài',
    examples: [{ jp: `${r('毎日', 'まいにち')}${r('単語', 'たんご')}を${hl(r('復習', 'ふくしゅう'))}します。`, vi: `Mỗi ngày tôi ${hl('ôn')} từ vựng.` }],
  },
  {
    id: 'sample-v2', part: 'vocab', deck: vocabDeck, frontHtml: '覚える', front: '覚える', reading: 'おぼえる',
    hanViet: 'GIÁC', wordType: 'Động từ', meaning: 'nhớ, học thuộc',
    examples: [{ jp: `${r('新', 'あたら')}しい${r('言葉', 'ことば')}を${hl(`${r('覚', 'おぼ')}えた`)}。`, vi: `Tôi đã ${hl('nhớ được')} từ mới.` }],
  },
  {
    id: 'sample-v3', part: 'vocab', deck: vocabDeck, frontHtml: '忘れる', front: '忘れる', reading: 'わすれる',
    hanViet: 'VONG', wordType: 'Động từ', meaning: 'quên',
    examples: [{ jp: `${r('宿題', 'しゅくだい')}を${hl(`${r('忘', 'わす')}れて`)}しまった。`, vi: `Tôi lỡ ${hl('quên')} bài tập về nhà.` }],
  },
  {
    id: 'sample-v4', part: 'vocab', deck: vocabDeck, frontHtml: '続ける', front: '続ける', reading: 'つづける',
    hanViet: 'TỤC', wordType: 'Động từ', meaning: 'tiếp tục',
    examples: [{ jp: `${r('勉強', 'べんきょう')}を${hl(`${r('続', 'つづ')}けて`)}ください。`, vi: `Hãy ${hl('tiếp tục')} học nhé.` }],
  },
  {
    id: 'sample-v5', part: 'vocab', deck: vocabDeck, frontHtml: '単語', front: '単語', reading: 'たんご',
    hanViet: 'ĐƠN NGỮ', wordType: 'Danh từ', meaning: 'từ vựng, từ đơn',
    examples: [{ jp: `この${hl(r('単語', 'たんご'))}の${r('意味', 'いみ')}は${r('何', 'なん')}ですか。`, vi: `Nghĩa của ${hl('từ')} này là gì?` }],
  },
  {
    id: 'sample-v6', part: 'vocab', deck: vocabDeck, frontHtml: '習慣', front: '習慣', reading: 'しゅうかん',
    hanViet: 'TẬP QUÁN', wordType: 'Danh từ', meaning: 'thói quen, tập quán',
    examples: [{ jp: `${r('早起', 'はやお')}きを${hl(r('習慣', 'しゅうかん'))}にしたい。`, vi: `Tôi muốn biến việc dậy sớm thành ${hl('thói quen')}.` }],
  },
];

const grammar: CourseCard[] = [
  {
    id: 'sample-g1', part: 'grammar', deck: 'Flashcards ngữ pháp (mẫu)', frontHtml: '〜ば〜ほど', front: '〜ば〜ほど',
    meaning: 'càng… càng…',
    examples: [{ jp: `${r('練習', 'れんしゅう')}すれ${hl('ば')}する${hl('ほど')}${r('上手', 'じょうず')}になる。`, vi: `${hl('Càng')} luyện tập ${hl('càng')} giỏi lên.` }],
    distractors: ['nên / không nên', 'cố gắng để…', 'nghe nói là…'],
  },
  {
    id: 'sample-g2', part: 'grammar', deck: 'Flashcards ngữ pháp (mẫu)', frontHtml: '〜ようにする', front: '〜ようにする',
    meaning: 'cố gắng (tạo thói quen) để…',
    examples: [{ jp: `${r('毎日', 'まいにち')}${r('復習', 'ふくしゅう')}する${hl('ようにしている')}。`, vi: `Tôi ${hl('cố gắng')} ôn bài mỗi ngày.` }],
    distractors: ['càng… càng…', 'vừa mới…', 'đúng lúc đang…'],
  },
];

const q = (x: CourseQuestion) => x;

const grammarUnits = [
  {
    id: 'sample-u1', title: '〜ば〜ほど (mẫu)',
    questions: [
      q({
        id: 'sample-q1', part: 'grammar', source: '〜ば〜ほど (mẫu)', kind: 'choice',
        prompt: `${r('単語', 'たんご')}は${BLANK}${r('覚', 'おぼ')}えるほど${r('面白', 'おもしろ')}くなる。`,
        options: [`${r('覚', 'おぼ')}えると`, `${r('覚', 'おぼ')}えれば`, `${r('覚', 'おぼ')}えて`, `${r('覚', 'おぼ')}えたら`],
        answer: 1,
        explain: 'Cấu trúc V-ば + V-る + ほど: "càng… càng…". Động từ đứng trước ほど và động từ chia thể ば phải giống nhau.',
      }),
      q({
        id: 'sample-q2', part: 'grammar', source: '〜ば〜ほど (mẫu)', kind: 'order',
        prompt: 'Càng ôn tập thì càng nhớ lâu.',
        tokens: [`${r('復習', 'ふくしゅう')}すれば`, 'する', 'ほど', `${r('長', 'なが')}く`, `${r('覚', 'おぼ')}えられる。`],
        extras: [],
        explain: '復習すればするほど長く覚えられる。',
      }),
    ],
  },
  {
    id: 'sample-u2', title: '〜ようにする (mẫu)',
    questions: [
      q({
        id: 'sample-q3', part: 'grammar', source: '〜ようにする (mẫu)', kind: 'choice',
        prompt: `${r('健康', 'けんこう')}のために、${r('毎日', 'まいにち')}${r('歩', 'ある')}く${BLANK}。`,
        options: ['ようにしている', 'ところだ', 'ばかりだ', 'らしい'],
        answer: 0,
        explain: 'V-る + ようにしている: cố gắng duy trì một thói quen.',
      }),
    ],
  },
];

const vocabUnits = [
  {
    id: 'sample-u3', title: 'Từ vựng (mẫu)',
    questions: [
      q({
        id: 'sample-q4', part: 'vocab', source: 'Từ vựng (mẫu)', kind: 'match', prompt: 'Nối từ với nghĩa đúng',
        pairs: [
          { left: r('復習', 'ふくしゅう'), right: 'ôn tập' },
          { left: r('習慣', 'しゅうかん'), right: 'thói quen' },
          { left: r('単語', 'たんご'), right: 'từ vựng' },
          { left: `${r('続', 'つづ')}ける`, right: 'tiếp tục' },
        ],
      }),
      q({
        id: 'sample-q5', part: 'vocab', source: 'Từ vựng (mẫu)', kind: 'choice',
        prompt: `${r('昨日', 'きのう')}${r('習', 'なら')}った${r('言葉', 'ことば')}をもう${BLANK}しまった。`,
        options: [`${r('覚', 'おぼ')}えて`, `${r('忘', 'わす')}れて`, `${r('続', 'つづ')}けて`, `${r('復習', 'ふくしゅう')}して`],
        answer: 1,
        explain: '忘れてしまった: đã lỡ quên mất. Hợp nghĩa với もう (đã… rồi).',
      }),
    ],
  },
];

const kanjiTests = [
  {
    id: 'sample-t1', title: 'Test chữ Hán (mẫu)',
    questions: [
      q({
        id: 'sample-q6', part: 'kanji', source: 'Test chữ Hán (mẫu)', kind: 'choice',
        prompt: `<u>練習</u>はとても${r('大切', 'たいせつ')}です。`,
        options: ['れんしゅう', 'れんしゅ', 'けんしゅう', 'れいしゅう'],
        answer: 0,
        explain: '練習（れんしゅう）: luyện tập.',
      }),
    ],
  },
];

export const SAMPLE_CHAPTERS: CourseChapter[] = [
  {
    format: 'hoc-n3-course-v1',
    source: 'sample',
    chapter: 1,
    scrapedAt: null,
    lessons: [
      {
        key: 'c1b1',
        chapter: 1,
        bai: 1,
        kanji: { cards: kanji, units: [], tests: kanjiTests },
        vocab: { cards: vocab, units: vocabUnits, tests: [] },
        grammar: { cards: grammar, units: grammarUnits, tests: [] },
      },
    ],
    tests: [],
  },
];
