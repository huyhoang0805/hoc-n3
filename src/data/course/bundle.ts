// Bộ dữ liệu gộp: một file duy nhất chứa mọi chương, để nạp vào app trên bất kỳ thiết bị nào.
import { normalizeChapter } from '../../../scripts/dungmori-normalize.mjs';
import { partQuestions, type CourseChapter, type CourseIndex } from './types';

export const BUNDLE_FORMAT = 'hoc-n3-course-bundle-v1';
export const BUNDLE_FILENAME = 'hoc-n3-khoa-n3.json';

export interface CourseBundle {
  format: typeof BUNDLE_FORMAT;
  exportedAt: string;
  chapters: CourseChapter[];
}

export function indexFromChapters(chapters: CourseChapter[], source = 'dungmori'): CourseIndex {
  return {
    format: 'hoc-n3-course-v1',
    source,
    importedAt: new Date().toISOString(),
    chapters: [...chapters]
      .sort((a, b) => a.chapter - b.chapter)
      .map(ch => ({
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

export function makeBundle(chapters: CourseChapter[]): CourseBundle {
  return {
    format: BUNDLE_FORMAT,
    exportedAt: new Date().toISOString(),
    chapters: [...chapters].sort((a, b) => a.chapter - b.chapter),
  };
}

function isChapter(x: unknown): x is CourseChapter {
  const c = x as CourseChapter;
  return !!c && c.format === 'hoc-n3-course-v1' && Number.isInteger(c.chapter) && Array.isArray(c.lessons) && Array.isArray(c.tests);
}

/**
 * Đọc nội dung file người dùng chọn. Chấp nhận:
 *  - bộ gộp đã chuẩn hoá (hoc-n3-course-bundle-v1, do nút "Xuất" hoặc `npm run export:dungmori` tạo)
 *  - file thô từ script thu thập (dungmori-raw-bundle-v1 / dungmori-raw-v1): chuẩn hoá ngay tại đây
 *  - một chương đã chuẩn hoá (hoc-n3-course-v1)
 */
export function parseCourseFile(text: string): CourseChapter[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('File không phải JSON hợp lệ.');
  }
  const d = data as { format?: string; chapters?: unknown[] };
  let chapters: unknown[];
  switch (d?.format) {
    case BUNDLE_FORMAT:
      chapters = d.chapters ?? [];
      break;
    case 'hoc-n3-course-v1':
      chapters = [d];
      break;
    case 'dungmori-raw-bundle-v1':
      chapters = (d.chapters ?? []).map(raw => normalizeChapter(raw));
      break;
    case 'dungmori-raw-v1':
      chapters = [normalizeChapter(d)];
      break;
    default:
      throw new Error('Không nhận ra định dạng file. Hãy chọn file hoc-n3-khoa-n3.json hoặc dungmori-n3-all.json.');
  }
  const valid = chapters.filter(isChapter);
  if (valid.length === 0) throw new Error('File không có chương nào dùng được.');
  if (valid.length !== chapters.length) throw new Error('Một số chương trong file bị hỏng, chưa nạp gì cả.');
  const numbers = valid.map(c => c.chapter);
  if (new Set(numbers).size !== numbers.length) throw new Error('File có chương bị trùng.');
  return valid;
}

/** Gộp chương mới vào chương đã có (cùng số chương thì bản mới thay bản cũ). */
export function mergeChapters(existing: CourseChapter[], incoming: CourseChapter[]): CourseChapter[] {
  const byNo = new Map(existing.map(c => [c.chapter, c]));
  for (const c of incoming) byNo.set(c.chapter, c);
  return [...byNo.values()].sort((a, b) => a.chapter - b.chapter);
}
