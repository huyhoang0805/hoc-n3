import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { SAMPLE_CHAPTERS } from './sample';
import { BUNDLE_FILENAME, indexFromChapters, makeBundle, mergeChapters, parseCourseFile } from './bundle';
import { partQuestions, type CourseCard, type CourseChapter, type CourseIndex, type CourseLesson, type CourseQuestion } from './types';
import { idbClear, idbGet, idbReplaceAll } from '@/lib/idb';

export * from './types';

/**
 * Nguồn dữ liệu khoá học, theo thứ tự ưu tiên:
 *  1. imported — bộ dữ liệu người dùng tự nạp trên thiết bị này (lưu trong IndexedDB, không lên server)
 *  2. bundled  — file trong src/data/dungmori/ (chỉ có khi chạy trên máy sau `npm run import:dungmori`;
 *                thư mục này nằm trong .gitignore nên bản deploy từ git không có)
 *  3. sample   — 1 bài mẫu tự soạn
 */
export type CourseSource = 'imported' | 'bundled' | 'sample';

const indexModules = import.meta.glob<CourseIndex>('../dungmori/index.json', { eager: true, import: 'default' });
const chapterModules = import.meta.glob<CourseChapter>('../dungmori/ch*.json', { import: 'default' });
const bundledIndex = Object.values(indexModules)[0] as CourseIndex | undefined;

/** Thứ tự chương trong khoá, kể cả chương chưa có dữ liệu. */
export const COURSE_CHAPTER_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

interface CourseDataState {
  source: CourseSource;
  index: CourseIndex;
  importedAt: string | null;
  /** Tăng mỗi lần đổi nguồn để các trang tải lại chương */
  version: number;
}

const fallback = (): Omit<CourseDataState, 'version'> => ({
  source: bundledIndex ? 'bundled' : 'sample',
  index: bundledIndex ?? indexFromChapters(SAMPLE_CHAPTERS, 'sample'),
  importedAt: null,
});

export const useCourseData = create<CourseDataState>(() => ({ ...fallback(), version: 0 }));

export const useCourseIndex = () => useCourseData(s => s.index);

interface ImportMeta {
  importedAt: string;
  chapters: number[];
}

/** Gọi một lần khi khởi động app: nếu thiết bị đã nạp bộ dữ liệu thì dùng nó. */
export async function initCourseData(): Promise<void> {
  try {
    const meta = await idbGet<ImportMeta>('meta');
    const index = meta ? await idbGet<CourseIndex>('index') : undefined;
    if (meta && index) {
      useCourseData.setState(s => ({ source: 'imported', index, importedAt: meta.importedAt, version: s.version + 1 }));
    }
  } catch {
    // Không có IndexedDB (chế độ riêng tư…): dùng nguồn dự phòng
  }
}

const cache = new Map<string, CourseChapter>();

export async function loadChapter(chapter: number): Promise<CourseChapter | undefined> {
  const { source, version } = useCourseData.getState();
  const key = `${version}:${chapter}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let data: CourseChapter | undefined;
  if (source === 'imported') data = await idbGet<CourseChapter>(`ch${chapter}`);
  else if (source === 'bundled') data = await chapterModules[`../dungmori/ch${chapter}.json`]?.();
  else data = SAMPLE_CHAPTERS.find(c => c.chapter === chapter);
  if (data) cache.set(key, data);
  return data;
}

export async function loadAllChapters(): Promise<CourseChapter[]> {
  const { index } = useCourseData.getState();
  const list = await Promise.all(index.chapters.map(c => loadChapter(c.chapter)));
  return list.filter((c): c is CourseChapter => !!c);
}

function switchTo(next: Omit<CourseDataState, 'version'>) {
  cache.clear();
  useCourseData.setState(s => ({ ...next, version: s.version + 1 }));
}

/**
 * Nạp file người dùng chọn vào thiết bị này. Chương trùng số được thay bằng bản mới, chương khác
 * đã nạp trước đó được giữ lại. Trả về số chương / thẻ sau khi nạp.
 */
export async function importCourseFile(file: File): Promise<{ chapters: number; cards: number }> {
  const incoming = parseCourseFile(await file.text());
  const existing = useCourseData.getState().source === 'imported' ? await loadAllChapters() : [];
  const chapters = mergeChapters(existing, incoming);
  const index = indexFromChapters(chapters);
  const importedAt = new Date().toISOString();
  await idbReplaceAll([
    ['meta', { importedAt, chapters: chapters.map(c => c.chapter) } satisfies ImportMeta],
    ['index', index],
    ...chapters.map(c => [`ch${c.chapter}`, c] as [string, unknown]),
  ]);
  // Xin trình duyệt đừng tự xoá dữ liệu khi thiếu dung lượng (Chrome/Android; Safari bỏ qua)
  navigator.storage?.persist?.().catch(() => undefined);
  switchTo({ source: 'imported', index, importedAt });
  return { chapters: chapters.length, cards: index.chapters.reduce((n, c) => n + c.lessons.reduce((m, l) => m + l.cardIds.length, 0), 0) };
}

/** Xoá bộ dữ liệu đã nạp trên thiết bị này (không đụng tới tiến độ học). */
export async function clearImportedCourse(): Promise<void> {
  await idbClear();
  switchTo(fallback());
}

/** Tải về MỘT file chứa mọi chương đang dùng, để nạp sang thiết bị khác. */
export async function exportCourseBundle(): Promise<void> {
  const chapters = await loadAllChapters();
  const blob = new Blob([JSON.stringify(makeBundle(chapters))], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = BUNDLE_FILENAME;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 2000);
}

type LoadState<T> = { data: T | undefined; loading: boolean; error: string | null };

function useAsync<T>(fn: () => Promise<T | undefined>, deps: unknown[]): LoadState<T> {
  const [state, setState] = useState<LoadState<T>>({ data: undefined, loading: true, error: null });
  useEffect(() => {
    let alive = true;
    setState(s => ({ ...s, loading: true, error: null }));
    fn().then(
      data => alive && setState({ data, loading: false, error: null }),
      err => alive && setState({ data: undefined, loading: false, error: String(err?.message ?? err) }),
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

export function useChapter(chapter: number) {
  const version = useCourseData(s => s.version);
  return useAsync(() => loadChapter(chapter), [chapter, version]);
}

export function useAllChapters() {
  const version = useCourseData(s => s.version);
  return useAsync(loadAllChapters, [version]);
}

export function findLesson(chapter: CourseChapter | undefined, bai: number): CourseLesson | undefined {
  return chapter?.lessons.find(l => l.bai === bai);
}

export function allCards(chapters: CourseChapter[]): CourseCard[] {
  return chapters.flatMap(ch => ch.lessons.flatMap(l => [...l.kanji.cards, ...l.vocab.cards, ...l.grammar.cards]));
}

export function allQuestions(chapters: CourseChapter[]): CourseQuestion[] {
  return chapters.flatMap(ch => [
    ...ch.lessons.flatMap(l => [...partQuestions(l.kanji), ...partQuestions(l.vocab), ...partQuestions(l.grammar)]),
    ...ch.tests.flatMap(t => t.questions),
  ]);
}
