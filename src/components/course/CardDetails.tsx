import { RichText } from './RichText';
import type { CourseCard } from '@/data/course';
import { canSpeak, speakCard } from '@/lib/speech';

/** Mặt sau của thẻ: cách đọc, Hán Việt, nghĩa, ví dụ. Dùng chung cho mọi chế độ thẻ. */
export function CardDetails({ card, examples = 4 }: { card: CourseCard; examples?: number }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-center gap-2 text-center">
        {card.reading && <span className="text-2xl font-medium text-primary">{card.reading}</span>}
        {card.hanViet && (
          <span className="rounded-lg bg-warn/15 px-2 py-0.5 text-sm font-bold tracking-wide text-warn">{card.hanViet}</span>
        )}
        {card.wordType && <span className="rounded-lg bg-raised px-2 py-0.5 text-xs text-muted">{card.wordType}</span>}
        {canSpeak && card.part !== 'grammar' && (
          <button
            onClick={e => {
              e.stopPropagation();
              speakCard(card);
            }}
            className="rounded-full bg-raised px-2.5 py-1 text-sm hover:bg-line"
            aria-label="Nghe phát âm"
          >
            🔊
          </button>
        )}
      </div>
      <RichText html={card.meaning} className="text-center text-lg font-medium text-ink" />
      {card.examples.length > 0 && examples > 0 && (
        <ul className="space-y-2 pt-1 text-left">
          {card.examples.slice(0, examples).map((ex, i) => (
            <li key={i} className="rounded-xl bg-raised/70 px-4 py-2.5">
              <RichText html={ex.jp} className="text-base text-ink" />
              {ex.vi && <RichText html={ex.vi} className="mt-0.5 text-sm text-muted" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
