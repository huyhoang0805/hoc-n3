import mimikaraData from './mimikara-n3-tests.json';
import { getGrammarById } from './grammar';
import type { Level } from './grammar';

export interface TestSet {
  id: string;
  title: string;
  level: Level;
  durationMinutes: number;
  source: string;
  questionCount: number;
}

export interface TestQuestion {
  id: number;
  /** Japanese sentence with `。。。` blank already inserted */
  sentence_blanked: string;
  /** Cleaned options for display */
  options: string[];
  /** Original options for display in result review (same as options for scraped data) */
  options_raw: string[];
  answer_index: number;
  /** Grammar item id from our 125-pattern dataset, if matched */
  grammarId?: string;
  /** Explanation — either from matched grammar item or fallback */
  explanation: string;
  /** Grammar pattern name for the correct answer */
  grammarTitle?: string;
}

interface RawTestQuestion {
  sentence: string;
  options: string[];
  answer_index: number;
  grammar_id?: string | null;
  grammar_explanation?: string | null;
  grammar_title?: string | null;
}

interface RawTest {
  id: string;
  title: string;
  level: Level;
  source: string;
  durationMinutes: number;
  questions: RawTestQuestion[];
}

interface RawData {
  source: string;
  tests: RawTest[];
}

const raw = mimikaraData as unknown as RawData;

export const TEST_SETS: TestSet[] = raw.tests.map(t => ({
  id: t.id,
  title: t.title,
  level: t.level,
  durationMinutes: t.durationMinutes,
  source: t.source,
  questionCount: t.questions.length,
}));

function buildExplanation(q: RawTestQuestion): string {
  const correctAnswer = q.options[q.answer_index];
  if (q.grammar_explanation) {
    return q.grammar_explanation;
  }
  return `Đáp án đúng: 「${correctAnswer}」. (Mẫu ngữ pháp này chưa có trong bộ dữ liệu 125 mẫu của app — anh có thể tra cứu từ điển hoặc google "${correctAnswer} 文法 N3" để xem giải thích chi tiết.)`;
}

export function getTestById(id: string): TestSet | undefined {
  return TEST_SETS.find(t => t.id === id);
}

export function getTestQuestions(testId: string): TestQuestion[] {
  const test = raw.tests.find(t => t.id === testId);
  if (!test) return [];
  return test.questions.map((q, idx) => {
    const matchedGrammar = q.grammar_id ? getGrammarById(q.grammar_id) : undefined;
    return {
      id: idx + 1,
      sentence_blanked: q.sentence,
      options: q.options,
      options_raw: q.options,
      answer_index: q.answer_index,
      grammarId: q.grammar_id ?? undefined,
      grammarTitle: matchedGrammar?.title ?? q.grammar_title ?? undefined,
      explanation: buildExplanation(q),
    };
  });
}

export interface TestResult {
  testId: string;
  date: string;
  durationMs: number;
  total: number;
  correct: number;
  answers: Array<{
    questionId: number;
    userAnswerIndex: number | null;
    correct: boolean;
  }>;
}

export { getGrammarById };
