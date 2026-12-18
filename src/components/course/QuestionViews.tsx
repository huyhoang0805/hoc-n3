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

export function ChoiceView({ q, locked, onAnswerChange, selected, onSelect }: ViewProps<ChoiceQuestion> & {
  selected: number | null;
  onSelect: (i: number) => void;
}) {
  return (
    <div>
      <RichText html={q.prompt} className="text-xl leading-relaxed text-white" />
      <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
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
                'flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-lg transition-colors',
                !locked && isPicked && 'border-sky-500 bg-sky-500/10',
                !locked && !isPicked && 'border-slate-700 bg-slate-800 hover:border-slate-500',
                locked && isAnswer && 'border-green-500 bg-green-500/15',
                locked && isPicked && !isAnswer && 'border-red-500 bg-red-500/15',
                locked && !isAnswer && !isPicked && 'border-slate-800 bg-slate-800/50 opacity-60',
              )}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-600 text-xs text-slate-400">
                {i + 1}
              </span>
              <RichText html={opt} className="text-slate-100" />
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
      <p className="text-sm text-slate-400">Sắp xếp thành câu đúng:</p>
      {q.prompt && <RichText html={q.prompt} className="mt-1 text-lg text-white" />}
      <div
        className={cn(
          'mt-4 flex min-h-[64px] flex-wrap gap-2 rounded-2xl border-2 border-dashed p-3',
          locked ? 'border-slate-700' : 'border-slate-600',
        )}
      >
        {picked.length === 0 && <span className="self-center text-sm text-slate-500">Chạm vào các mảnh bên dưới…</span>}
        {picked.map(idx => (
          <button
            key={idx}
            disabled={locked}
            onClick={() => update(picked.filter(p => p !== idx))}
            className="rounded-xl border border-slate-500 bg-slate-700 px-3 py-2 text-lg text-white hover:bg-slate-600"
          >
            <RichText html={bank.find(b => b.i === idx)!.html} />
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {bank.map(({ html, i }) => {
          const used = picked.includes(i);
          return (
            <button
              key={i}
              disabled={locked || used}
              onClick={() => update([...picked, i])}
              className={cn(
                'rounded-xl border px-3 py-2 text-lg transition-colors',
                used ? 'border-slate-800 bg-slate-800 text-transparent' : 'border-slate-600 bg-slate-800 text-white hover:border-slate-400',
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
          'w-full rounded-xl border-2 px-3 py-2.5 text-center text-lg transition-colors',
          done && 'border-green-600/50 bg-green-600/10 text-green-300 opacity-60',
          !done && active && 'border-sky-500 bg-sky-500/10',
          !done && wrong && 'border-red-500 bg-red-500/15',
          !done && !active && !wrong && 'border-slate-700 bg-slate-800 hover:border-slate-500',
        )}
      >
        <RichText html={item.html} className="text-slate-100" />
      </button>
    );
  };

  return (
    <div>
      <RichText html={q.prompt} className="text-lg text-white" />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="space-y-2">{left.map(item => tile('L', item))}</div>
        <div className="space-y-2">{right.map(item => tile('R', item))}</div>
      </div>
      {mistakes > 0 && <p className="mt-3 text-sm text-red-300">Nối sai {mistakes} lần</p>}
    </div>
  );
}
