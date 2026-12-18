import { useCallback, useEffect, useMemo, useState } from 'react';
import { RichText } from './RichText';
import { CardDetails } from './CardDetails';
import { speakCard } from '@/lib/speech';
import { SessionDone } from './SessionDone';
import { SessionHeader } from './SessionHeader';
import { PART_LABEL, type CourseCard } from '@/data/course';
import { formatDuration, GRADE_LABEL, MINUTE, previewIntervals, retrievability, type Grade } from '@/lib/srs';
import { buildCardQueue, type FlashcardMode } from '@/lib/course-queue';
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
  shuffle?: boolean;
  onExit: () => void;
}

const GRADE_STYLE: Record<Grade, string> = {
  1: 'border-bad/50 bg-bad/10 text-bad hover:bg-bad/15',
  2: 'border-warn/50 bg-warn/10 text-warn hover:bg-warn/15',
  3: 'border-good/50 bg-good/10 text-good hover:bg-good/15',
  4: 'border-info/50 bg-info/10 text-info hover:bg-info/15',
};

export function FlashcardSession({ cards, title, mode, newLimit = 10, shuffle = false, onExit }: FlashcardSessionProps) {
  const gradeCard = useSrsStore(s => s.gradeCard);
  const items = useSrsStore(s => s.items);
  const autoSpeak = useSrsStore(s => s.settings.autoSpeak);

  const [queue, setQueue] = useState<CourseCard[]>(() =>
    buildCardQueue(cards, useSrsStore.getState().items, mode, newLimit, Date.now(), shuffle),
  );
  const [initialSize] = useState(() => queue.length);
  const [flipped, setFlipped] = useState(false);
  const [stats, setStats] = useState({ reviewed: 0, forgot: 0, fresh: 0 });

  const card = queue[0];
  const state = card ? items[cardKey(card.id)] : undefined;
  const preview = useMemo(() => (card && flipped ? previewIntervals(state, Date.now()) : null), [card, flipped, state]);

  const flip = useCallback(() => {
    if (!card || flipped) return;
    setFlipped(true);
    if (autoSpeak && card.part !== 'grammar') speakCard(card);
  }, [autoSpeak, card, flipped]);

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
        icon={stats.reviewed === 0 ? '🌱' : '🎉'}
        title={stats.reviewed === 0 ? 'Không có thẻ nào cần học lúc này' : 'Xong lượt học!'}
        lines={
          stats.reviewed === 0
            ? ['Thẻ mới và thẻ đến hạn đều đã học hết. Quay lại khi có thẻ đến hạn nhé.']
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
  const pct = initialSize ? ((initialSize - queue.length) / initialSize) * 100 : 0;
  const recall = state ? Math.round(retrievability(state, Date.now()) * 100) : null;

  return (
    <div className="mx-auto max-w-2xl">
      <SessionHeader progress={pct} label={`còn ${queue.length}`} onExit={onExit} />

      <div className="mb-2 flex items-center justify-between text-xs text-faint">
        <span>{title}</span>
        <span>
          {PART_LABEL[card.part]} ·{' '}
          {state ? (state.phase === 'review' ? `Ôn · độ nhớ ~${recall}%` : 'Đang học') : <span className="font-semibold text-primary">Thẻ mới</span>}
        </span>
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={flip}
        className={cn(
          'panel flex min-h-[340px] flex-col p-6 sm:p-8 transition-colors',
          flipped ? 'cursor-default' : 'cursor-pointer hover:border-primary/50',
        )}
      >
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <RichText
            html={card.frontHtml}
            furigana={false}
            className={cn(
              'font-bold leading-tight text-ink',
              card.part === 'kanji' ? 'text-7xl sm:text-8xl' : card.part === 'vocab' ? 'text-5xl' : 'text-3xl sm:text-4xl',
            )}
          />
          {!flipped && <p className="mt-6 text-sm text-faint">Nhấn để lật thẻ · phím Space</p>}
        </div>
        {flipped && (
          <div className="mt-6 border-t border-line pt-5">
            <CardDetails card={card} />
          </div>
        )}
      </div>

      {flipped && preview ? (
        <div className="mt-4 grid grid-cols-4 gap-2">
          {([1, 2, 3, 4] as Grade[]).map(g => (
            <button
              key={g}
              onClick={() => grade(g)}
              className={cn('rounded-2xl border-2 px-2 py-3 text-center transition-colors', GRADE_STYLE[g])}
            >
              <div className="text-sm font-bold">{GRADE_LABEL[g]}</div>
              <div className="text-xs opacity-80">{formatDuration(preview[g])}</div>
              <div className="mt-0.5 text-[10px] opacity-60">phím {g}</div>
            </button>
          ))}
        </div>
      ) : (
        <button onClick={flip} className="btn-primary mt-4 w-full">
          Lật thẻ
        </button>
      )}
    </div>
  );
}
