import { useState } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import {
  allCards,
  allQuestions,
  useAllChapters,
  useChapter,
  type CourseChapter,
  type CourseQuestion,
} from '@/data/course';
import { FlashcardSession } from '@/components/course/FlashcardSession';
import { QuestionSession } from '@/components/course/QuestionSession';
import { formatDuration, isDue } from '@/lib/srs';
import { cardKey, questionKey, useSrsStore } from '@/store/useSrsStore';

type ReviewMode = 'cards' | 'questions' | 'test';

export const Route = createFileRoute('/course/review')({
  validateSearch: (search: Record<string, unknown>): { mode: ReviewMode; chapter?: number } => ({
    mode: search.mode === 'questions' || search.mode === 'test' ? search.mode : 'cards',
    chapter: Number(search.chapter) || undefined,
  }),
  component: ReviewPage,
});

function ReviewPage() {
  const { mode, chapter } = Route.useSearch();
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      {mode === 'test' ? <ChapterTest chapterNo={chapter ?? 1} /> : <DueReview mode={mode} />}
    </main>
  );
}

function useBack() {
  const navigate = useNavigate();
  return () => navigate({ to: '/course' });
}

function DueReview({ mode }: { mode: 'cards' | 'questions' }) {
  const { data, loading } = useAllChapters();
  if (loading || !data) return <p className="py-12 text-center text-slate-400">Đang tải dữ liệu các chương…</p>;
  return mode === 'cards' ? <CardReview chapters={data} /> : <QuestionReview chapters={data} />;
}

function CardReview({ chapters }: { chapters: CourseChapter[] }) {
  const back = useBack();
  const [cards] = useState(() => allCards(chapters));
  const [dueCount] = useState(() => {
    const items = useSrsStore.getState().items;
    const now = Date.now();
    return cards.filter(c => isDue(items[cardKey(c.id)], now)).length;
  });
  const [cram, setCram] = useState(false);

  if (dueCount === 0 && !cram) {
    const items = useSrsStore.getState().items;
    const next = cards
      .map(c => items[cardKey(c.id)]?.due)
      .filter((d): d is number => d != null)
      .sort((a, b) => a - b)[0];
    return (
      <EmptyState
        title="Chưa có thẻ nào đến hạn"
        text={
          next
            ? `Thẻ tiếp theo đến hạn sau ${formatDuration(next - Date.now())}. Ôn đúng lúc sắp quên hiệu quả hơn ôn liên tục.`
            : 'Bạn chưa học thẻ nào. Vào một bài trong Khoá N3 và bấm "Học thẻ" để bắt đầu.'
        }
        action={next ? { label: 'Vẫn muốn ôn: ôn sớm 15 thẻ sắp quên nhất', onClick: () => setCram(true) } : undefined}
      />
    );
  }

  return <FlashcardSession cards={cards} title={cram ? 'Ôn sớm' : 'Ôn thẻ đến hạn'} mode={cram ? 'cram' : 'review'} onExit={back} />;
}

function QuestionReview({ chapters }: { chapters: CourseChapter[] }) {
  const back = useBack();
  const [questions] = useState<CourseQuestion[]>(() => {
    const items = useSrsStore.getState().items;
    const now = Date.now();
    return allQuestions(chapters)
      .filter(q => isDue(items[questionKey(q.id)], now))
      .sort((a, b) => items[questionKey(a.id)]!.due - items[questionKey(b.id)]!.due)
      .slice(0, 30);
  });

  if (questions.length === 0) {
    return (
      <EmptyState
        title="Không có câu nào cần ôn"
        text="Câu làm sai sẽ quay lại đây sau 10 phút; câu làm đúng quay lại sau vài ngày để củng cố."
      />
    );
  }
  return <QuestionSession questions={questions} title="Ôn câu sai & câu đến hạn" onExit={back} />;
}

function ChapterTest({ chapterNo }: { chapterNo: number }) {
  const back = useBack();
  const { data, loading } = useChapter(chapterNo);
  if (loading) return <p className="py-12 text-center text-slate-400">Đang tải…</p>;
  const questions = data?.tests.flatMap(t => t.questions) ?? [];
  if (questions.length === 0) return <EmptyState title={`Chương ${chapterNo} chưa có bài test`} text="" />;
  return <QuestionSession questions={questions} title={`Test tổng hợp Chương ${chapterNo}`} onExit={back} />;
}

function EmptyState({ title, text, action }: { title: string; text: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-slate-700 bg-slate-800/60 p-8 text-center">
      <div className="text-5xl">🌱</div>
      <h2 className="mt-3 text-xl font-bold text-white">{title}</h2>
      {text && <p className="mt-2 text-sm text-slate-400">{text}</p>}
      {action && (
        <button onClick={action.onClick} className="mt-5 w-full rounded-xl bg-slate-700 py-3 text-sm font-semibold text-white hover:bg-slate-600">
          {action.label}
        </button>
      )}
      <Link to="/course" className="mt-3 block text-sm text-emerald-400 underline">
        ← Về Khoá N3
      </Link>
    </div>
  );
}
