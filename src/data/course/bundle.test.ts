import { describe, expect, it } from 'vitest';
import { BUNDLE_FORMAT, indexFromChapters, makeBundle, mergeChapters, parseCourseFile } from './bundle';
import { SAMPLE_CHAPTERS } from './sample';
import type { CourseChapter } from './types';

const ch1 = SAMPLE_CHAPTERS[0];
const ch2: CourseChapter = { ...ch1, chapter: 2, lessons: ch1.lessons.map(l => ({ ...l, key: 'c2b1', chapter: 2 })) };

// Dữ liệu thô giả lập theo cấu trúc của script thu thập (nội dung tự viết).
const raw = {
  format: 'dungmori-raw-v1',
  course: 'jlpt-n3',
  chapter: 3,
  scrapedAt: null,
  menu: [],
  errors: [],
  lessons: [
    {
      id: 1, slug: 'x', name: 'Flashcards chữ Hán', type: 'flashcard', stage: 'Chương 3', category: 'Bài 1', group: 'Chữ Hán',
      components: [{ id: 7, type: 17, value: { word: '試', meaning: 'THÍ', kanji_meaning: 'thử', example: [], meaning_example: ['x'] }, answers: [] }],
    },
  ],
};

describe('parseCourseFile', () => {
  it('đọc bộ gộp do app/`export:dungmori` xuất ra', () => {
    const text = JSON.stringify(makeBundle([ch2, ch1]));
    const out = parseCourseFile(text);
    expect(out.map(c => c.chapter)).toEqual([1, 2]);
    expect(JSON.parse(text).format).toBe(BUNDLE_FORMAT);
  });

  it('đọc thẳng file thô của script thu thập và chuẩn hoá luôn', () => {
    const bundle = parseCourseFile(JSON.stringify({ format: 'dungmori-raw-bundle-v1', chapters: [raw] }));
    expect(bundle[0].chapter).toBe(3);
    expect(bundle[0].lessons[0].kanji.cards[0]).toMatchObject({ front: '試', hanViet: 'THÍ' });
    expect(parseCourseFile(JSON.stringify(raw))[0].chapter).toBe(3);
  });

  it('đọc một chương lẻ', () => {
    expect(parseCourseFile(JSON.stringify(ch1))).toHaveLength(1);
  });

  it('báo lỗi rõ ràng với file sai', () => {
    expect(() => parseCourseFile('not json')).toThrow('JSON');
    expect(() => parseCourseFile('{"format":"khac"}')).toThrow('định dạng');
    expect(() => parseCourseFile(JSON.stringify({ format: BUNDLE_FORMAT, chapters: [] }))).toThrow('không có chương');
    expect(() => parseCourseFile(JSON.stringify({ format: BUNDLE_FORMAT, chapters: [ch1, { bad: true }] }))).toThrow('hỏng');
    expect(() => parseCourseFile(JSON.stringify({ format: BUNDLE_FORMAT, chapters: [ch1, ch1] }))).toThrow('trùng');
  });
});

describe('mergeChapters', () => {
  it('giữ chương cũ, chương trùng số thì lấy bản mới', () => {
    const newer = { ...ch1, scrapedAt: 'new' };
    const merged = mergeChapters([ch1, ch2], [newer]);
    expect(merged.map(c => c.chapter)).toEqual([1, 2]);
    expect(merged[0].scrapedAt).toBe('new');
  });
});

describe('indexFromChapters', () => {
  it('mục lục đếm thẻ và câu hỏi', () => {
    const idx = indexFromChapters([ch1]);
    expect(idx.chapters[0].lessons[0].counts).toEqual({ kanji: 4, vocab: 6, grammar: 2, questions: 6 });
  });
});
