import { useCallback, useEffect, useState } from 'react';
import { RichText } from './RichText';
import { ChoiceView, MatchView, OrderView } from './QuestionViews';
import { SessionDone } from './FlashcardSession';
import type { CourseQuestion } from '@/data/course';
import { useSrsStore } from '@/store/useSrsStore';
import { cn } from '@/lib/utils';

interface QuestionSessionProps {
  questions: CourseQuestion[];
  title: string;
  onExit: () => void;
}

interface QueueItem {
  q: CourseQuestion;
  retry: boolean;
  attempt: number;
}

type Status = 'answering' | 'correct' | 'wrong';

/** Câu sai được hỏi lại sau ngần này câu trong cùng lượt (giống Duolingo). */
const RETRY_GAP = 3;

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

function QuestionRound({ questions, title, onExit, onRetryWrong }: QuestionSessionProps & {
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

  const item = queue[0];

  const check = useCallback(() => {
    if (!item || status !== 'answering' || pending === null) return;
    const correct = pending;
    if (!(item.q.id in firstTry)) {
      answerQuestion(item.q.id, correct);
      setFirstTry(f => ({ ...f, [item.q.id]: correct }));
    }
    if (correct) setCleared(c => new Set(c).add(item.q.id));
    setStatus(correct ? 'correct' : 'wrong');
    setShowExplain(!correct);
  }, [answerQuestion, firstTry, item, pending, status]);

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
    return <SessionDone title="Chưa có câu hỏi nào" lines={['Phần này không có bài tập.']} onExit={onExit} />;
  }

  if (!item) {
    const wrong = questions.filter(q => firstTry[q.id] === false);
    const right = questions.length - wrong.length;
    return (
      <SessionDone
        title="Hoàn thành!"
        lines={[
          `Đúng ngay lần đầu ${right}/${questions.length} câu (${Math.round((right / questions.length) * 100)}%).`,
          wrong.length
            ? `${wrong.length} câu sai đã được đưa vào mục "Ôn câu sai" và sẽ quay lại theo lịch.`
            : 'Không sai câu nào!',
        ]}
        onExit={onExit}
      >
        {wrong.length > 0 && (
          <>
            <ul className="mt-4 max-h-48 space-y-1 overflow-y-auto text-left text-sm">
              {wrong.map(q => (
                <li key={q.id} className="rounded-lg bg-slate-900/60 px-3 py-1.5 text-slate-300">
                  <span className="text-red-300">✗</span> {q.source}
                </li>
              ))}
            </ul>
            <button
              onClick={() => onRetryWrong(wrong)}
              className="mt-4 w-full rounded-xl border border-orange-500/60 bg-orange-500/10 py-3 font-semibold text-orange-200 hover:bg-orange-500/20"
            >
              Làm lại {wrong.length} câu sai
            </button>
          </>
        )}
      </SessionDone>
    );
  }

  const q = item.q;
  const progress = Math.round((cleared.size / questions.length) * 100);
  const viewKey = `${q.id}-${item.attempt}`;
  const locked = status !== 'answering';

  return (
    <div className="mx-auto max-w-2xl pb-48">
      <div className="mb-5 flex items-center gap-3">
        <button onClick={onExit} className="text-sm text-slate-400 hover:text-white" aria-label="Thoát">
          ✕ Thoát
        </button>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-800">
          <div className="h-full rounded-full bg-green-500 transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
        <span className="text-xs tabular-nums text-slate-400">
          {cleared.size}/{questions.length}
        </span>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span>{title}</span>
        <span>·</span>
        <span>{q.source}</span>
        {q.section && <span className="rounded bg-slate-800 px-1.5 py-0.5">{q.section}</span>}
        {item.retry && <span className="rounded bg-orange-500/15 px-1.5 py-0.5 text-orange-300">↻ Làm lại câu sai</span>}
      </div>

      {q.kind === 'choice' && (
        <ChoiceView key={viewKey} q={q} locked={locked} onAnswerChange={setPending} selected={selected} onSelect={setSelected} />
      )}
      {q.kind === 'order' && <OrderView key={viewKey} q={q} locked={locked} onAnswerChange={setPending} />}
      {q.kind === 'match' && <MatchView key={viewKey} q={q} locked={locked} onAnswerChange={setPending} />}

      <div
        className={cn(
          'fixed inset-x-0 bottom-0 z-40 border-t-2 px-4 py-4 transition-colors',
          status === 'answering' && 'border-slate-800 bg-slate-900',
          status === 'correct' && 'border-green-700 bg-green-950',
          status === 'wrong' && 'border-red-700 bg-red-950',
        )}
      >
        <div className="mx-auto flex max-w-2xl flex-col gap-3">
          {status !== 'answering' && (
            <div>
              <div className={cn('text-lg font-bold', status === 'correct' ? 'text-green-300' : 'text-red-300')}>
                {status === 'correct' ? '✓ Chính xác!' : '✗ Chưa đúng'}
              </div>
              {status === 'wrong' && <CorrectAnswer q={q} />}
              {q.explain && (
                <button onClick={() => setShowExplain(s => !s)} className="mt-1 text-sm text-slate-300 underline">
                  {showExplain ? 'Ẩn giải thích' : 'Xem giải thích'}
                </button>
              )}
              {showExplain && q.explain && (
                <RichText html={q.explain} className="mt-2 max-h-40 overflow-y-auto rounded-lg bg-black/20 p-3 text-sm text-slate-200" />
              )}
            </div>
          )}
          <button
            onClick={status === 'answering' ? check : next}
            disabled={status === 'answering' && pending === null}
            className={cn(
              'w-full rounded-2xl py-3.5 text-base font-bold uppercase tracking-wide transition-colors disabled:cursor-not-allowed',
              status === 'answering' && 'bg-green-600 text-white hover:bg-green-500 disabled:bg-slate-700 disabled:text-slate-500',
              status === 'correct' && 'bg-green-500 text-green-950 hover:bg-green-400',
              status === 'wrong' && 'bg-red-500 text-red-950 hover:bg-red-400',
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
      <div className="mt-1 flex flex-wrap items-baseline gap-2 text-sm text-red-100">
        Đáp án đúng: <RichText html={q.options[q.answer]} className="rich-inline text-base font-semibold" />
      </div>
    );
  }
  if (q.kind === 'order') {
    return (
      <div className="mt-1 text-sm text-red-100">
        Câu đúng: <RichText html={q.tokens.join('')} className="rich-inline text-base font-semibold" />
      </div>
    );
  }
  return <div className="mt-1 text-sm text-red-100">Bạn đã nối sai ít nhất một cặp.</div>;
}
