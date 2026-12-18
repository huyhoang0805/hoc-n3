import { useCallback, useEffect, useState } from 'react';
import { RichText } from './RichText';
import { ChoiceView, MatchView, OrderView } from './QuestionViews';
import { SessionDone } from './SessionDone';
import { SessionHeader } from './SessionHeader';
import type { CourseQuestion } from '@/data/course';
import { useSrsStore } from '@/store/useSrsStore';
import { cn } from '@/lib/utils';

interface QuestionSessionProps {
  questions: CourseQuestion[];
  title: string;
  onExit: () => void;
  /**
   * true (mặc định): lần trả lời đầu được ghi vào lịch ôn ("Ôn câu sai").
   * false: luyện tự do, ví dụ câu trắc nghiệm sinh từ flashcard.
   */
  trackSrs?: boolean;
}

interface QueueItem {
  q: CourseQuestion;
  retry: boolean;
  attempt: number;
}

type Status = 'answering' | 'correct' | 'wrong';

/** Câu sai được hỏi lại sau ngần này câu trong cùng lượt (giống Duolingo). */
const RETRY_GAP = 3;

const PRAISE = ['Chính xác!', 'Tuyệt vời!', 'Giỏi lắm!', 'Đúng rồi!'];

/**
 * Lượt luyện câu hỏi kiểu Duolingo:
 *  - Trả lời sai → câu đó quay lại sau vài câu, phải đúng mới xong lượt.
 *  - Chỉ lần trả lời ĐẦU TIÊN được tính vào lịch ôn: sai thì vào hàng "Ôn câu sai"
 *    (đến hạn sau 10 phút), đúng thì hẹn ôn lại sau 2 ngày rồi giãn dần.
 */
export function QuestionSession(props: QuestionSessionProps) {
  const [round, setRound] = useState({ id: 0, questions: props.questions });
  return (
    <QuestionRound
      key={round.id}
      {...props}
      questions={round.questions}
      onRetryWrong={wrong => setRound(r => ({ id: r.id + 1, questions: wrong }))}
    />
  );
}

function QuestionRound({ questions, title, onExit, onRetryWrong, trackSrs = true }: QuestionSessionProps & {
  onRetryWrong: (wrong: CourseQuestion[]) => void;
}) {
  const answerQuestion = useSrsStore(s => s.answerQuestion);
  const [queue, setQueue] = useState<QueueItem[]>(() => questions.map(q => ({ q, retry: false, attempt: 0 })));
  const [status, setStatus] = useState<Status>('answering');
  const [pending, setPending] = useState<boolean | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [firstTry, setFirstTry] = useState<Record<string, boolean>>({});
  const [cleared, setCleared] = useState<Set<string>>(() => new Set());
  const [showExplain, setShowExplain] = useState(false);
  const [streak, setStreak] = useState(0);

  const item = queue[0];

  const check = useCallback(() => {
    if (!item || status !== 'answering' || pending === null) return;
    const correct = pending;
    if (!(item.q.id in firstTry)) {
      if (trackSrs) answerQuestion(item.q.id, correct);
      setFirstTry(f => ({ ...f, [item.q.id]: correct }));
    }
    if (correct) setCleared(c => new Set(c).add(item.q.id));
    setStreak(s => (correct ? s + 1 : 0));
    setStatus(correct ? 'correct' : 'wrong');
    setShowExplain(!correct);
  }, [answerQuestion, firstTry, item, pending, status, trackSrs]);

  const next = useCallback(() => {
    if (!item || status === 'answering') return;
    setQueue(([head, ...rest]) => {
      if (status === 'correct') return rest;
      const at = Math.min(rest.length, RETRY_GAP);
      return [...rest.slice(0, at), { q: head.q, retry: true, attempt: head.attempt + 1 }, ...rest.slice(at)];
    });
    setStatus('answering');
    setPending(null);
    setSelected(null);
    setShowExplain(false);
  }, [item, status]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (status === 'answering') check();
        else next();
      } else if (item?.q.kind === 'choice' && status === 'answering' && /^[1-9]$/.test(e.key)) {
        const i = Number(e.key) - 1;
        if (i < item.q.options.length) {
          setSelected(i);
          setPending(i === item.q.answer);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [check, item, next, status]);

  if (questions.length === 0) {
    return <SessionDone icon="🌱" title="Chưa có câu hỏi nào" lines={['Phần đã chọn không có bài tập.']} onExit={onExit} />;
  }

  if (!item) {
    const wrong = questions.filter(q => firstTry[q.id] === false);
    const right = questions.length - wrong.length;
    return (
      <SessionDone
        icon={wrong.length === 0 ? '🏆' : '🎉'}
        title="Hoàn thành!"
        lines={[
          `Đúng ngay lần đầu ${right}/${questions.length} câu (${Math.round((right / questions.length) * 100)}%).`,
          wrong.length
            ? trackSrs
              ? `${wrong.length} câu sai đã được đưa vào mục "Ôn câu sai" và sẽ quay lại theo lịch.`
              : `${wrong.length} câu sai — bấm bên dưới để luyện lại ngay.`
            : 'Không sai câu nào!',
        ]}
        onExit={onExit}
      >
        {wrong.length > 0 && (
          <>
            <ul className="mt-4 max-h-48 space-y-1 overflow-y-auto text-left text-sm">
              {wrong.map(q => (
                <li key={q.id} className="rounded-lg bg-raised px-3 py-1.5 text-muted">
                  <span className="font-bold text-bad">✗</span> {q.source}
                </li>
              ))}
            </ul>
            <button onClick={() => onRetryWrong(wrong)} className="btn-ghost mt-4 w-full">
              Làm lại {wrong.length} câu sai
            </button>
          </>
        )}
      </SessionDone>
    );
  }

  const q = item.q;
  const progress = (cleared.size / questions.length) * 100;
  const viewKey = `${q.id}-${item.attempt}`;
  const locked = status !== 'answering';

  return (
    <div className="mx-auto max-w-2xl pb-52">
      <SessionHeader
        progress={progress}
        label={`${cleared.size}/${questions.length}`}
        onExit={onExit}
        extra={streak >= 3 ? <span className="text-sm font-bold text-warn">🔥 {streak}</span> : undefined}
      />

      <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-faint">
        <span>{title}</span>
        <span>·</span>
        <span>{q.source}</span>
        {q.section && <span className="rounded-md bg-raised px-1.5 py-0.5 font-semibold text-muted">{q.section}</span>}
        {item.retry && <span className="rounded-md bg-warn/15 px-1.5 py-0.5 font-semibold text-warn">↻ Làm lại câu sai</span>}
      </div>

      {q.kind === 'choice' && (
        <ChoiceView key={viewKey} q={q} locked={locked} onAnswerChange={setPending} selected={selected} onSelect={setSelected} />
      )}
      {q.kind === 'order' && <OrderView key={viewKey} q={q} locked={locked} onAnswerChange={setPending} />}
      {q.kind === 'match' && <MatchView key={viewKey} q={q} locked={locked} onAnswerChange={setPending} />}

      <div
        className={cn(
          'fixed inset-x-0 bottom-0 z-40 border-t-2 bg-surface px-4 py-4 transition-colors',
          status === 'answering' && 'border-line',
          status === 'correct' && 'border-good/40',
          status === 'wrong' && 'border-bad/40',
        )}
      >
        <div
          className={cn(
            'mx-auto flex max-w-2xl flex-col gap-3 rounded-2xl',
            status === 'correct' && 'bg-good/10 p-3',
            status === 'wrong' && 'bg-bad/10 p-3',
          )}
        >
          {status !== 'answering' && (
            <div>
              <div className={cn('text-lg font-extrabold', status === 'correct' ? 'text-good' : 'text-bad')}>
                {status === 'correct' ? `✓ ${PRAISE[cleared.size % PRAISE.length]}` : '✗ Chưa đúng'}
              </div>
              {status === 'wrong' && <CorrectAnswer q={q} />}
              {q.explain && (
                <button onClick={() => setShowExplain(s => !s)} className="mt-1 text-sm font-semibold text-muted underline">
                  {showExplain ? 'Ẩn giải thích' : 'Xem giải thích'}
                </button>
              )}
              {showExplain && q.explain && (
                <RichText html={q.explain} className="mt-2 max-h-40 overflow-y-auto rounded-xl bg-surface p-3 text-sm text-ink" />
              )}
            </div>
          )}
          <button
            onClick={status === 'answering' ? check : next}
            disabled={status === 'answering' && pending === null}
            className={cn(
              'w-full uppercase tracking-wide',
              status === 'answering' && 'btn-good',
              status === 'correct' && 'btn-good',
              status === 'wrong' && 'btn-bad',
            )}
          >
            {status === 'answering' ? 'Kiểm tra' : 'Tiếp tục'}
          </button>
        </div>
      </div>
    </div>
  );
}

function CorrectAnswer({ q }: { q: CourseQuestion }) {
  if (q.kind === 'choice') {
    return (
      <div className="mt-1 flex flex-wrap items-baseline gap-2 text-sm text-ink">
        Đáp án đúng: <RichText html={q.options[q.answer]} className="rich-inline text-base font-bold" />
      </div>
    );
  }
  if (q.kind === 'order') {
    return (
      <div className="mt-1 text-sm text-ink">
        Câu đúng: <RichText html={q.tokens.join('')} className="rich-inline text-base font-bold" />
      </div>
    );
  }
  return <div className="mt-1 text-sm text-ink">Bạn đã nối sai ít nhất một cặp.</div>;
}
