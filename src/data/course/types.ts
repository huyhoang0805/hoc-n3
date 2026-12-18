// Định dạng dữ liệu khoá học (khớp với scripts/dungmori-normalize.mjs).

export type CoursePart = 'kanji' | 'vocab' | 'grammar';
export type QuestionPart = CoursePart | 'test';

export const PART_LABEL: Record<CoursePart, string> = {
  kanji: 'Chữ Hán',
  vocab: 'Từ vựng',
  grammar: 'Ngữ pháp',
};

export const PART_ICON: Record<CoursePart, string> = {
  kanji: '漢',
  vocab: '語',
  grammar: '文',
};

export interface CardExample {
  /** HTML tiếng Nhật (có thể chứa <ruby>) */
  jp: string;
  /** HTML nghĩa tiếng Việt */
  vi?: string;
  audio?: string;
}

export interface CourseCard {
  id: string;
  part: CoursePart;
  /** Tên bộ flashcard gốc, ví dụ "Flashcards từ vựng 1" */
  deck: string;
  frontHtml: string;
  front: string;
  reading?: string;
  /** HTML */
  meaning: string;
  hanViet?: string;
  wordType?: string;
  audio?: string;
  examples: CardExample[];
  /** Ngữ pháp: các nghĩa gây nhiễu dùng cho câu hỏi trắc nghiệm */
  distractors?: string[];
}

interface QuestionBase {
  id: string;
  part: QuestionPart;
  /** Tên bài gốc, ví dụ "～ば～ほど" */
  source: string;
  section?: string;
  explain?: string;
}

export interface ChoiceQuestion extends QuestionBase {
  kind: 'choice';
  prompt: string;
  options: string[];
  answer: number;
}

export interface OrderQuestion extends QuestionBase {
  kind: 'order';
  /** Câu tiếng Việt cần dịch / gợi ý */
  prompt: string;
  /** Các mảnh câu theo đúng thứ tự */
  tokens: string[];
  /** Mảnh gây nhiễu */
  extras: string[];
}

export interface MatchQuestion extends QuestionBase {
  kind: 'match';
  prompt: string;
  pairs: { left: string; right: string }[];
}

export type CourseQuestion = ChoiceQuestion | OrderQuestion | MatchQuestion;

export interface CourseUnit {
  id: string;
  title: string;
  questions: CourseQuestion[];
}

export interface CourseTest {
  id: string;
  title: string;
  questions: CourseQuestion[];
}

export interface CoursePartData {
  cards: CourseCard[];
  /** Mỗi video bài giảng và bài tập đi kèm */
  units: CourseUnit[];
  tests: CourseTest[];
}

export interface CourseLesson {
  key: string;
  chapter: number;
  bai: number;
  kanji: CoursePartData;
  vocab: CoursePartData;
  grammar: CoursePartData;
}

export interface CourseChapter {
  format: 'hoc-n3-course-v1';
  source: string;
  chapter: number;
  scrapedAt: string | null;
  lessons: CourseLesson[];
  tests: CourseTest[];
}

export interface CourseIndexLesson {
  key: string;
  bai: number;
  kanjiPreview: string;
  grammarTitles: string[];
  cardIds: string[];
  counts: { kanji: number; vocab: number; grammar: number; questions: number };
}

export interface CourseIndexChapter {
  chapter: number;
  testQuestions: number;
  lessons: CourseIndexLesson[];
}

export interface CourseIndex {
  format: 'hoc-n3-course-v1';
  source: string;
  importedAt: string;
  chapters: CourseIndexChapter[];
}

export function partQuestions(part: CoursePartData): CourseQuestion[] {
  return [...part.units.flatMap(u => u.questions), ...part.tests.flatMap(t => t.questions)];
}
