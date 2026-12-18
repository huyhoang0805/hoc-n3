import { useCallback, useEffect, useState } from 'react';
import { RichText } from './RichText';
import { CardDetails } from './CardDetails';
import { speakCard } from '@/lib/speech';
import { SessionDone } from './SessionDone';
import { SessionHeader } from './SessionHeader';
import type { CourseCard } from '@/data/course';
import { meaningHtml } from '@/lib/card-quiz';
import { shuffleArray } from '@/lib/course-queue';
import { cn } from '@/lib/utils';

interface FlipDeckProps {
  cards: CourseCard[];
  title: string;
  shuffle: boolean;
  /** true: mặt trước là nghĩa tiếng Việt, đoán từ tiếng Nhật */
  reverse: boolean;
  onExit: () => void;
}

/**
 * Lật thẻ tự do (như Quizlet): lướt nhanh, tự đánh dấu Đã thuộc / Chưa thuộc, rồi học lại riêng
 * các thẻ chưa thuộc. Không ảnh hưởng lịch ôn.
 */
export function FlipDeck({ cards, title, shuffle, reverse, onExit }: FlipDeckProps) {
  const order = useCallback((list: CourseCard[]) => (shuffle ? shuffleArray(list) : list), [shuffle]);
  const [round, setRound] = useState(() => ({ no: 1, cards: order(cards) }));
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<string[]>([]);
  const [unknown, setUnknown] = useState<string[]>([]);

  const card = round.cards[index];

  const mark = useCallback(
    (isKnown: boolean) => {
      if (!card) return;
      (isKnown ? setKnown : setUnknown)(list => [...list, card.id]);
      setFlipped(false);
      setIndex(i => i + 1);
    },
    [card],
  );

  const startRound = (list: CourseCard[]) => {
    setRound(r => ({ no: r.no + 1, cards: order(list) }));
    setIndex(0);
    setKnown([]);
    setUnknown([]);
    setFlipped(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!card) return;
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        setFlipped(f => !f);
      } else if (e.key === 'ArrowLeft' || e.key === '1') mark(false);
      else if (e.key === 'ArrowRight' || e.key === '2') mark(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [card, mark]);

  if (!card) {
    const left = round.cards.filter(c => unknown.includes(c.id));
    return (
      <SessionDone
        icon={left.length === 0 ? '🏆' : '💪'}
        title={left.length === 0 ? 'Bạn đã thuộc hết!' : `Lượt ${round.no} xong`}
        lines={[`Đã thuộc ${known.length} · Chưa thuộc ${left.length} / ${round.cards.length} thẻ`]}
        onExit={onExit}
      >
        <div className="mt-4 grid gap-2">
          {left.length > 0 && (
            <button onClick={() => startRound(left)} className="btn-bad w-full">
              Học lại {left.length} thẻ chưa thuộc
            </button>
          )}
          <button onClick={() => startRound(cards)} className="btn-ghost w-full">
            Lật lại tất cả {cards.length} thẻ
          </button>
        </div>
      </SessionDone>
    );
  }

  const frontSide = reverse ? (
    <RichText html={meaningHtml(card)} className="text-2xl font-semibold leading-relaxed text-ink sm:text-3xl" />
  ) : (
    <RichText
      html={card.frontHtml}
      furigana={false}
      className={cn('font-bold leading-tight text-ink', card.part === 'kanji' ? 'text-8xl' : card.part === 'vocab' ? 'text-5xl sm:text-6xl' : 'text-4xl')}
    />
  );

  return (
    <div className="mx-auto max-w-2xl">
      <SessionHeader progress={(index / round.cards.length) * 100} label={`${index + 1}/${round.cards.length}`} onExit={onExit} />

      <div className="mb-3 flex items-center justify-between text-sm font-semibold">
        <span className="rounded-full border-2 border-bad/40 px-3 py-0.5 text-bad">{unknown.length} chưa thuộc</span>
        <span className="text-xs font-normal text-faint">{title}{round.no > 1 ? ` · lượt ${round.no}` : ''}</span>
        <span className="rounded-full border-2 border-good/40 px-3 py-0.5 text-good">{known.length} đã thuộc</span>
      </div>

      <div className="flip-scene">
        <div
          role="button"
          tabIndex={0}
          aria-label="Lật thẻ"
          onClick={() => setFlipped(f => !f)}
          className={cn('flip-card h-[400px] cursor-pointer select-none', flipped && 'is-flipped')}
        >
          <div className="flip-face panel flex flex-col items-center justify-center p-8 text-center">
            {frontSide}
            <p className="absolute bottom-4 text-xs text-faint">Nhấn hoặc Space để lật</p>
          </div>
          <div className="flip-face flip-back panel overflow-y-auto p-6">
            <div className="mb-4 text-center">
              <RichText
                html={card.frontHtml}
                furigana={false}
                className={cn('font-bold text-ink', card.part === 'kanji' ? 'text-5xl' : 'text-3xl')}
              />
            </div>
            <CardDetails card={card} examples={3} />
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-[1fr_auto_1fr] gap-3">
        <button onClick={() => mark(false)} className="btn-ghost border-bad/50 text-bad">
          ✗ Chưa thuộc <span className="hidden text-xs opacity-60 sm:inline">←</span>
        </button>
        <button
          onClick={() => speakCard(card)}
          className="btn-ghost px-4"
          aria-label="Nghe phát âm"
          disabled={card.part === 'grammar'}
        >
          🔊
        </button>
        <button onClick={() => mark(true)} className="btn-ghost border-good/50 text-good">
          ✓ Đã thuộc <span className="hidden text-xs opacity-60 sm:inline">→</span>
        </button>
      </div>
    </div>
  );
}
