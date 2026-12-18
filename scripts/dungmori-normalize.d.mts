// Khai báo kiểu cho dungmori-normalize.mjs để app (TypeScript) dùng chung bộ chuẩn hoá.
import type { CourseChapter, CourseIndex } from '../src/data/course/types';

export const COURSE_FORMAT: 'hoc-n3-course-v1';
export function decodeEntities(s: string): string;
export function textOf(html: string | null | undefined): string;
export function cleanHtml(html: string | null | undefined): string;
export function normalizeChapter(raw: unknown): CourseChapter;
export function buildIndex(chapters: CourseChapter[]): CourseIndex;
