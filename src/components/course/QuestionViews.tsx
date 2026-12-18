import { useEffect, useMemo, useRef, useState } from 'react';
import { RichText } from './RichText';
import type { ChoiceQuestion, MatchQuestion, OrderQuestion } from '@/data/course';
import { cn } from '@/lib/utils';
import { seededShuffle } from '@/lib/course-queue';

/** null = chưa trả lời xong; true/false = đã sẵn sàng kiểm tra và đúng/sai. */
export type AnswerChange = (correct: boolean | null) => void;

interface ViewProps<Q> {
  q: Q;
  /** Đã bấm Kiểm tra: khoá thao tác và tô màu kết quả */
  locked: boolean;
  onAnswerChange: AnswerChange;
}

/** Ô lựa chọn dạng khối nổi (kiểu Duolingo). */
const tileBase =
  'rounded-2xl border-2 border-b-4 bg-surface text-ink transition-colors disabled:cursor-default';

export function ChoiceView({ q, locked, onAnswerChange, selected, onSelect }: ViewProps<ChoiceQuestion> & {
  selected: number | null;
  onSelect: (i: number) => void;
}) {
  return (
    <div>
      <RichText html={q.prompt} className="text-2xl leading-relaxed text-ink" />
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {q.options.map((opt, i) => {
          const isAnswer = i === q.answer;
          const isPicked = i === selected;
          return (
            <button
              key={i}
              disabled={locked}
              onClick={() => {
                onSelect(i);
                onAnswerChange(i === q.answer);
              }}
              className={cn(
                tileBase,
                'flex items-center gap-3 px-4 py-3.5 text-left text-lg',
                !locked && isPicked && 'border-primary bg-primary/10',
                !locked && !isPicked && 'border-line hover:bg-raised',
                locked && isAnswer && 'border-good bg-good/10',
                locked && isPicked && !isAnswer && 'border-bad bg-bad/10',
                locked && !isAnswer && !isPicked && 'border-line opacity-50',
              )}
            >
              <span
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 text-xs font-bold',
                  isPicked ? 'border-primary text-primary' : 'border-line text-faint',
                )}
              >
                {i + 1}
              </span>
              <RichText html={opt} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function OrderView({ q, locked, onAnswerChange }: ViewProps<OrderQuestion>) {
  const bank = useMemo(
    () => seededShuffle([...q.tokens, ...q.extras].map((html, i) => ({ html, i })), q.id),
    [q],
  );
  const [picked, setPicked] = useState<number[]>([]);

  const update = (next: number[]) => {
    setPicked(next);
    if (next.length !== q.tokens.length) return onAnswerChange(null);
    const all = [...q.tokens, ...q.extras];
    onAnswerChange(next.every((idx, pos) => all[idx] === q.tokens[pos]));
  };

  return (
    <div>
      <p className="text-sm font-semibold text-muted">Sắp xếp thành câu đúng</p>
      {q.prompt && <RichText html={q.prompt} className="mt-1 text-xl text-ink" />}
      <div className="mt-5 flex min-h-[72px] flex-wrap items-start gap-2 border-b-2 border-line pb-3">
        {picked.length === 0 && <span className="self-center text-sm text-faint">Chạm vào các mảnh bên dưới…</span>}
        {picked.map(idx => (
          <button
            key={idx}
            disabled={locked}
            onClick={() => update(picked.filter(p => p !== idx))}
            className={cn(tileBase, 'border-line px-3 py-2 text-lg hover:bg-raised')}
          >
            <RichText html={bank.find(b => b.i === idx)!.html} />
          </button>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {bank.map(({ html, i }) => {
          const used = picked.includes(i);
          return (
            <button
              key={i}
              disabled={locked || used}
              onClick={() => update([...picked, i])}
              className={cn(
                tileBase,
                'px-3 py-2 text-lg',
                used ? 'border-raised bg-raised text-transparent' : 'border-line hover:bg-raised',
              )}
            >
              <RichText html={html} className={used ? 'invisible' : undefined} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function MatchView({ q, locked, onAnswerChange }: ViewProps<MatchQuestion>) {
  const left = useMemo(() => seededShuffle(q.pairs.map((p, i) => ({ html: p.left, i })), q.id + 'L'), [q]);
  const right = useMemo(() => seededShuffle(q.pairs.map((p, i) => ({ html: p.right, i })), q.id + 'R'), [q]);
  const [matched, setMatched] = useState<number[]>([]);
  const [sel, setSel] = useState<{ side: 'L' | 'R'; i: number } | null>(null);
  const [wrongFlash, setWrongFlash] = useState<{ l: number; r: number } | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const timer = useRef<number>();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const choose = (side: 'L' | 'R', i: number) => {
    if (locked || matched.includes(i)) return;
    if (!sel || sel.side === side) {
      setSel({ side, i });
      return;
    }
    const l = side === 'L' ? i : sel.i;
    const r = side === 'R' ? i : sel.i;
    setSel(null);
    if (l === r) {
      const next = [...matched, l];
      setMatched(next);
      if (next.length === q.pairs.length) onAnswerChange(mistakes === 0);
    } else {
      setMistakes(m => m + 1);
      setWrongFlash({ l, r });
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setWrongFlash(null), 500);
    }
  };

  const tile = (side: 'L' | 'R', item: { html: string; i: number }) => {
    const done = matched.includes(item.i);
    const active = sel?.side === side && sel.i === item.i;
    const wrong = wrongFlash && (side === 'L' ? wrongFlash.l : wrongFlash.r) === item.i;
    return (
      <button
        key={side + item.i}
        disabled={locked || done}
        onClick={() => choose(side, item.i)}
        className={cn(
          tileBase,
          'w-full px-3 py-3 text-center text-lg',
          done && 'border-good/40 bg-good/10 text-good opacity-60',
          !done && active && 'border-primary bg-primary/10',
          !done && wrong && 'border-bad bg-bad/10',
          !done && !active && !wrong && 'border-line hover:bg-raised',
        )}
      >
        <RichText html={item.html} />
      </button>
    );
  };

  return (
    <div>
      <RichText html={q.prompt} className="text-xl text-ink" />
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="space-y-2.5">{left.map(item => tile('L', item))}</div>
        <div className="space-y-2.5">{right.map(item => tile('R', item))}</div>
      </div>
      {mistakes > 0 && <p className="mt-3 text-sm font-semibold text-bad">Nối sai {mistakes} lần</p>}
    </div>
  );
}
