import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { RichText } from './RichText';
import { PART_LABEL, type CourseCard } from '@/data/course';
import {
  formatDuration,
  GRADE_LABEL,
  MINUTE,
  previewIntervals,
  retrievability,
  type Grade,
} from '@/lib/srs';
import { buildCardQueue, type FlashcardMode } from '@/lib/course-queue';
import { canSpeak, speakJa } from '@/lib/speech';
import { cardKey, useSrsStore } from '@/store/useSrsStore';
import { cn } from '@/lib/utils';

/** Thẻ sẽ quay lại trong cùng lượt nếu đến hạn trong khoảng này (các bước học 1–10 phút). */
const REQUEUE_WITHIN = 20 * MINUTE;

interface FlashcardSessionProps {
  cards: CourseCard[];
  title: string;
  /** study: đến hạn + thẻ mới · review: chỉ thẻ đến hạn · cram: ôn sớm các thẻ sắp quên */
  mode: FlashcardMode;
  newLimit?: number;
  onExit: () => void;
}

const GRADE_STYLE: Record<Grade, string> = {
  1: 'border-red-500/60 bg-red-500/10 text-red-300 hover:bg-red-500/20',
  2: 'border-orange-500/60 bg-orange-500/10 text-orange-300 hover:bg-orange-500/20',
  3: 'border-green-500/60 bg-green-500/10 text-green-300 hover:bg-green-500/20',
  4: 'border-sky-500/60 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20',
};

export function FlashcardSession({ cards, title, mode, newLimit = 10, onExit }: FlashcardSessionProps) {
  const gradeCard = useSrsStore(s => s.gradeCard);
  const items = useSrsStore(s => s.items);
  const autoSpeak = useSrsStore(s => s.settings.autoSpeak);

  const [queue, setQueue] = useState<CourseCard[]>(() =>
    buildCardQueue(cards, useSrsStore.getState().items, mode, newLimit, Date.now()),
  );
  const [initialSize] = useState(() => queue.length);
  const [flipped, setFlipped] = useState(false);
  const [stats, setStats] = useState({ reviewed: 0, forgot: 0, fresh: 0 });

  const card = queue[0];
  const state = card ? items[cardKey(card.id)] : undefined;
  const preview = useMemo(() => (card && flipped ? previewIntervals(state, Date.now()) : null), [card, flipped, state]);

  const speakCard = useCallback((c: CourseCard) => speakJa(c.reading || c.front), []);

  const flip = useCallback(() => {
    if (!card || flipped) return;
    setFlipped(true);
    if (autoSpeak && card.part !== 'grammar') speakCard(card);
  }, [autoSpeak, card, flipped, speakCard]);

  const grade = useCallback(
    (g: Grade) => {
      if (!card || !flipped) return;
      const wasNew = !useSrsStore.getState().items[cardKey(card.id)];
      const next = gradeCard(card.id, g);
      setStats(s => ({ reviewed: s.reviewed + 1, forgot: s.forgot + (g === 1 ? 1 : 0), fresh: s.fresh + (wasNew ? 1 : 0) }));
      setQueue(([, ...rest]) => {
        if (next.due - Date.now() > REQUEUE_WITHIN) return rest;
        const at = Math.min(rest.length, 3);
        return [...rest.slice(0, at), card, ...rest.slice(at)];
      });
      setFlipped(false);
    },
    [card, flipped, gradeCard],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        flip();
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        grade(Number(e.key) as Grade);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flip, grade]);

  if (!card) {
    return (
      <SessionDone
        title={stats.reviewed === 0 ? 'Không có thẻ nào cần học lúc này' : 'Xong lượt học!'}
        lines={
          stats.reviewed === 0
            ? ['Thẻ mới và thẻ đến hạn đều đã học hết. Quay lại sau khi có thẻ đến hạn nhé.']
            : [
                `Đã ôn ${stats.reviewed} lượt, trong đó ${stats.fresh} thẻ mới.`,
                stats.forgot ? `Quên ${stats.forgot} lượt — các thẻ đó sẽ quay lại sớm hơn.` : 'Không quên thẻ nào. Tuyệt vời!',
              ]
        }
        onExit={onExit}
      />
    );
  }

  // Mỗi thẻ chỉ nằm trong hàng một lần, nên số thẻ đã xong hẳn = ban đầu − còn lại.
  const pct = initialSize ? Math.round(((initialSize - queue.length) / initialSize) * 100) : 0;
  const recall = state ? Math.round(retrievability(state, Date.now()) * 100) : null;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center gap-3">
        <button onClick={onExit} className="text-slate-400 hover:text-white text-sm" aria-label="Thoát">
          ✕ Thoát
        </button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
        </div>
        <span className="text-xs text-slate-400 tabular-nums">còn {queue.length}</span>
      </div>

      <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
        <span>{title}</span>
        <span>
          {PART_LABEL[card.part]} · {state ? (state.phase === 'review' ? `Ôn · độ nhớ ~${recall}%` : 'Đang học') : 'Thẻ mới'}
        </span>
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={flip}
        className={cn(
          'rounded-3xl border bg-slate-800/80 p-6 sm:p-8 min-h-[320px] flex flex-col transition-colors',
          flipped ? 'border-slate-600 cursor-default' : 'border-slate-700 cursor-pointer hover:border-slate-500',
        )}
      >
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <RichText
            html={card.frontHtml}
            furigana={false}
            className={cn(
              'font-bold text-white leading-tight',
              card.part === 'kanji' ? 'text-7xl sm:text-8xl' : card.part === 'vocab' ? 'text-5xl' : 'text-3xl sm:text-4xl',
            )}
          />
          {!flipped && <p className="mt-6 text-sm text-slate-500">Nhấn để lật thẻ · phím Space</p>}
        </div>

        {flipped && <CardBack card={card} onSpeak={() => speakCard(card)} />}
      </div>

      {flipped && preview ? (
        <div className="mt-4 grid grid-cols-4 gap-2">
          {([1, 2, 3, 4] as Grade[]).map(g => (
            <button
              key={g}
              onClick={() => grade(g)}
              className={cn('rounded-xl border px-2 py-3 text-center transition-colors', GRADE_STYLE[g])}
            >
              <div className="text-sm font-semibold">{GRADE_LABEL[g]}</div>
              <div className="text-xs opacity-80">{formatDuration(preview[g])}</div>
              <div className="mt-0.5 text-[10px] opacity-50">phím {g}</div>
            </button>
          ))}
        </div>
      ) : (
        <button
          onClick={flip}
          className="mt-4 w-full rounded-xl bg-slate-700 py-3 font-semibold text-white hover:bg-slate-600"
        >
          Lật thẻ
        </button>
      )}
    </div>
  );
}

function CardBack({ card, onSpeak }: { card: CourseCard; onSpeak: () => void }) {
  return (
    <div className="mt-6 border-t border-slate-700 pt-5 space-y-3">
      <div className="flex flex-wrap items-center justify-center gap-2 text-center">
        {card.reading && <span className="text-2xl text-emerald-300">{card.reading}</span>}
        {card.hanViet && (
          <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-sm font-semibold tracking-wide text-amber-300">
            {card.hanViet}
          </span>
        )}
        {card.wordType && <span className="rounded-md bg-slate-700 px-2 py-0.5 text-xs text-slate-300">{card.wordType}</span>}
        {canSpeak && card.part !== 'grammar' && (
          <button
            onClick={e => {
              e.stopPropagation();
              onSpeak();
            }}
            className="rounded-full bg-slate-700 px-2.5 py-1 text-sm hover:bg-slate-600"
            aria-label="Nghe phát âm"
          >
            🔊
          </button>
        )}
      </div>
      <RichText html={card.meaning} className="text-center text-lg text-slate-100" />
      {card.examples.length > 0 && (
        <ul className="space-y-2 pt-1">
          {card.examples.slice(0, 4).map((ex, i) => (
            <li key={i} className="rounded-xl bg-slate-900/60 px-4 py-2.5">
              <RichText html={ex.jp} className="text-base text-slate-100" />
              {ex.vi && <RichText html={ex.vi} className="mt-0.5 text-sm text-slate-400" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SessionDone({ title, lines, onExit, children }: { title: string; lines: string[]; onExit: () => void; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-slate-700 bg-slate-800/80 p-8 text-center">
      <div className="text-5xl">🎉</div>
      <h2 className="mt-3 text-xl font-bold text-white">{title}</h2>
      <div className="mt-2 space-y-1 text-sm text-slate-300">
        {lines.map((l, i) => (
          <p key={i}>{l}</p>
        ))}
      </div>
      {children}
      <button onClick={onExit} className="mt-6 w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-500">
        Quay lại
      </button>
    </div>
  );
}
