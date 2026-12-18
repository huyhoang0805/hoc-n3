import { describe, expect, it } from 'vitest';
// @ts-expect-error — module .mjs thuần JS, không có file khai báo kiểu
import { buildIndex, normalizeChapter, textOf } from './dungmori-normalize.mjs';

// Dữ liệu giả lập theo đúng cấu trúc thô (nội dung tự viết, không lấy từ khoá học).
const raw = {
  format: 'dungmori-raw-v1',
  course: 'jlpt-n3',
  chapter: 1,
  scrapedAt: '2026-12-18T00:00:00.000Z',
  menu: [],
  errors: [],
  lessons: [
    {
      id: 1, slug: 'xem', name: 'Flashcards chữ Hán', type: 'flashcard', stage: 'Chương 1', category: 'Bài 1', group: 'Chữ Hán',
      components: [
        { id: 101, type: 17, value: { word: '練', meaning: 'LUYỆN', kanji_meaning: 'rèn luyện', example: [{ example: '練習', audio: null }], meaning_example: ['<p><ruby>練習<rt>れんしゅう</rt></ruby> - luyện tập</p>'] }, answers: [] },
      ],
    },
    {
      id: 2, slug: 'xem', name: 'Flashcards từ vựng 1', type: 'flashcard', stage: 'Chương 1', category: 'Bài 1', group: 'Từ vựng',
      components: [
        { id: 201, type: 17, value: { word: '<p><ruby>復習</ruby></p>', meaning: '<p>ふくしゅう</p><p>&ocirc;n tập</p>', kanji_meaning: 'PHỤC TẬP', word_type: 'Danh từ', audio: 'a/b.mp3', example: [{ example: '<p>毎日復習する。</p>', audio: null }], meaning_example: ['Ôn tập mỗi ngày.'] }, answers: [] },
      ],
    },
    {
      id: 3, slug: 'xem', name: '～ば～ほど', type: 'video_test', stage: 'Chương 1', category: 'Bài 1', group: 'Ngữ pháp',
      components: [
        { id: 301, type: 3, sort: 1, value: '<p>（ ）ほど上手になる。</p>', explain: '<p>Đáp án 2</p>', answers: [ { value: '練習すると', grade: 0, sort: 1 }, { value: '練習すれば', grade: 1, sort: 2 } ] },
        { id: 302, type: 14, sort: 2, value: { title_question: '<p>Càng ôn càng nhớ.</p>', question: [{ value: '<p>復習すれば</p>' }, { value: '<p>する</p>' }, { value: '<p>ほど覚える</p>' }], items: [], item_false: [], explain: '' }, answers: [] },
        { id: 303, type: 15, sort: 3, value: { title_question: null, question: { left: [{ value: '練習' }, { value: '復習' }], right: [{ value: 'luyện tập' }, { value: 'ôn tập' }] }, explain: '' }, answers: [] },
        { id: 304, type: 3, sort: 4, value: '<p>không có đáp án đúng</p>', answers: [ { value: 'a', grade: 0 }, { value: 'b', grade: 0 } ] },
      ],
    },
    {
      id: 4, slug: 'test-tong-hop', name: 'Test tổng hợp', type: 'exam', stage: 'Chương 1', category: 'Test tổng hợp chương', group: 'Test tổng hợp',
      components: [
        { id: 401, type: 1, sort: 1, value: '<p>問題1</p>', answers: [] },
        { id: 402, type: 3, sort: 2, value: '<p>q</p>', answers: [ { value: 'x', grade: 1 }, { value: 'y', grade: 0 } ] },
      ],
    },
    { id: 5, slug: 'xem', name: 'Luyện nghe 1', type: 'test', stage: 'Chương 1', category: 'Đọc - Nghe', group: 'Nghe hiểu', components: [] },
  ],
};

describe('normalizeChapter', () => {
  const ch = normalizeChapter(raw);
  const lesson = ch.lessons[0];

  it('gom theo Bài và 3 phần', () => {
    expect(ch.lessons).toHaveLength(1);
    expect(lesson.key).toBe('c1b1');
    expect(lesson.kanji.cards).toHaveLength(1);
    expect(lesson.vocab.cards).toHaveLength(1);
    expect(lesson.grammar.units).toHaveLength(1);
  });

  it('thẻ chữ Hán: âm Hán Việt + nghĩa + ví dụ', () => {
    const c = lesson.kanji.cards[0];
    expect(c).toMatchObject({ id: 'dm101', front: '練', hanViet: 'LUYỆN', meaning: 'rèn luyện' });
    expect(c.examples[0].jp).toContain('れんしゅう');
  });

  it('thẻ từ vựng: tách cách đọc khỏi nghĩa', () => {
    const c = lesson.vocab.cards[0];
    expect(c).toMatchObject({ front: '復習', reading: 'ふくしゅう', hanViet: 'PHỤC TẬP', wordType: 'Danh từ' });
    expect(c.meaning).toBe('&ocirc;n tập');
  });

  it('câu trắc nghiệm, sắp xếp câu, nối từ', () => {
    const qs = lesson.grammar.units[0].questions;
    expect(qs.map((q: { kind: string }) => q.kind)).toEqual(['choice', 'order', 'match']);
    expect(qs[0]).toMatchObject({ answer: 1, source: '～ば～ほど' });
    expect(qs[1].tokens).toHaveLength(3);
    expect(qs[2].pairs[1]).toEqual({ left: '復習', right: 'ôn tập' });
  });

  it('bỏ câu không có đáp án đúng và các phần ngoài 3 phần chính', () => {
    const ids = lesson.grammar.units[0].questions.map((q: { id: string }) => q.id);
    expect(ids).not.toContain('dm304');
  });

  it('test cuối chương có gắn tiêu đề mondai', () => {
    expect(ch.tests[0].questions[0]).toMatchObject({ id: 'dm402', section: '問題1', part: 'test' });
  });

  it('mục lục đếm đúng', () => {
    const idx = buildIndex([ch]);
    expect(idx.chapters[0].lessons[0].counts).toEqual({ kanji: 1, vocab: 1, grammar: 0, questions: 3 });
    expect(idx.chapters[0].testQuestions).toBe(1);
  });
});

describe('textOf', () => {
  it('bỏ furigana và giải mã ký tự', () => {
    expect(textOf('<ruby>練習<rt>れんしゅう</rt></ruby>&nbsp;&ocirc;n')).toBe('練習 ôn');
  });
});
