import type { QuizDirection } from './card-quiz';

export type StudyMode = 'srs' | 'cram' | 'flip' | 'quiz' | 'match' | 'practice';

export interface StudyOptions {
  /** Trộn thứ tự thẻ / câu (khi ghép nhiều bài thì các bài xen lẫn nhau) */
  shuffle: boolean;
  /** Lật thẻ: mặt trước là nghĩa tiếng Việt */
  reverse: boolean;
  /** Trắc nghiệm: dạng câu hỏi */
  direction: QuizDirection;
  /** Số thẻ / câu tối đa (null = tất cả) */
  limit: number | null;
}

export const DEFAULT_STUDY_OPTIONS: StudyOptions = {
  shuffle: true,
  reverse: false,
  direction: 'mixed',
  limit: 20,
};

export interface ModeInfo {
  id: Exclude<StudyMode, 'cram'>;
  icon: string;
  title: string;
  desc: string;
  uses: 'cards' | 'questions';
  /** Số thẻ / câu tối thiểu để chơi được */
  min: number;
}

export const STUDY_MODES: ModeInfo[] = [
  { id: 'srs', icon: '🧠', title: 'Học thẻ', desc: 'Lật thẻ, chấm Quên/Khó/Nhớ/Dễ, app tự hẹn ngày ôn', uses: 'cards', min: 1 },
  { id: 'flip', icon: '🃏', title: 'Lật thẻ', desc: 'Lướt nhanh, chia Đã thuộc / Chưa thuộc', uses: 'cards', min: 1 },
  { id: 'quiz', icon: '✅', title: 'Trắc nghiệm', desc: 'Chọn nghĩa, chọn từ, chọn cách đọc', uses: 'cards', min: 3 },
  { id: 'match', icon: '⚡', title: 'Ghép thẻ', desc: 'Ghép từ với nghĩa, đua với thời gian', uses: 'cards', min: 2 },
  { id: 'practice', icon: '✍️', title: 'Bài tập', desc: 'Câu hỏi của bài giảng, câu sai được hỏi lại', uses: 'questions', min: 1 },
];

export const LIMIT_CHOICES: (number | null)[] = [10, 20, 50, null];
