import { useEffect, useMemo, useRef, useState } from 'react';
import { SessionDone } from './SessionDone';
import { SessionHeader } from './SessionHeader';
import type { CourseCard } from '@/data/course';
import { matchPairs, type MatchPair } from '@/lib/card-quiz';
import { shuffleArray } from '@/lib/course-queue';
import { cn } from '@/lib/utils';

interface MatchGameProps {
  cards: CourseCard[];
  title: string;
  shuffle: boolean;
  /** Tổng số cặp tối đa (null = tất cả) */
  limit: number | null;
  onExit: () => void;
}

const PAIRS_PER_ROUND = 6;
const PENALTY_MS = 1000;

interface Tile {
  key: string;
  pairId: string;
  text: string;
  jp: boolean;
}

function roundTiles(pairs: MatchPair[]): Tile[] {
  return shuffleArray(
    pairs.flatMap(p => [
      { key: p.id + ':L', pairId: p.id, text: p.left, jp: true },
      { key: p.id + ':R', pairId: p.id, text: p.right, jp: false },
    ]),
  );
}

const fmt = (ms: number) => `${Math.floor(ms / 1000)},${Math.floor((ms % 1000) / 100)} giây`;

/** Trò "Ghép thẻ" (như Quizlet Match): ghép tiếng Nhật với nghĩa nhanh nhất có thể, sai cộng 1 giây. */
export function MatchGame({ cards, title, shuffle, limit, onExit }: MatchGameProps) {
  const [game, setGame] = useState(0);
  const pairs = useMemo(() => {
    const all = matchPairs(shuffle || game > 0 ? shuffleArray(cards) : cards);
    return limit ? all.slice(0, limit) : all;
  }, [cards, shuffle, limit, game]);
  const rounds = useMemo(() => {
    const out: MatchPair[][] = [];
    for (let i = 0; i < pairs.length; i += PAIRS_PER_ROUND) out.push(pairs.slice(i, i + PAIRS_PER_ROUND));
    // Gộp lượt cuối quá ít cặp vào lượt trước cho đỡ hụt hẫng
    if (out.length > 1 && out[out.length - 1].length < 3) out[out.length - 2].push(...out.pop()!);
    return out;
  }, [pairs]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [tiles, setTiles] = useState<Tile[]>(() => roundTiles(rounds[0] ?? []));
  const [done, setDone] = useState<Set<string>>(() => new Set());
  const [selected, setSelected] = useState<Tile | null>(null);
  const [wrong, setWrong] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const flashTimer = useRef<number>();

  useEffect(() => {
    if (finishedAt) return;
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [finishedAt]);
  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  const restart = () => {
    setGame(g => g + 1);
    setRoundIdx(0);
    setDone(new Set());
    setSelected(null);
    setWrong([]);
    setMistakes(0);
    setStartedAt(Date.now());
    setNow(Date.now());
    setFinishedAt(null);
  };

  // Khi đổi ván (game) hoặc sang lượt mới: chia lại ô
  useEffect(() => {
    setTiles(roundTiles(rounds[roundIdx] ?? []));
  }, [rounds, roundIdx]);

  const choose = (tile: Tile) => {
    if (done.has(tile.pairId) || finishedAt) return;
    if (!selected) return setSelected(tile);
    if (selected.key === tile.key) return setSelected(null);
    if (selected.pairId === tile.pairId) {
      const next = new Set(done).add(tile.pairId);
      setDone(next);
      setSelected(null);
      const round = rounds[roundIdx];
      if (round.every(p => next.has(p.id))) {
        if (roundIdx + 1 < rounds.length) window.setTimeout(() => setRoundIdx(i => i + 1), 250);
        else setFinishedAt(Date.now());
      }
    } else {
      setMistakes(m => m + 1);
      setWrong([selected.key, tile.key]);
      setSelected(null);
      window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setWrong([]), 450);
    }
  };

  if (pairs.length < 2) {
    return <SessionDone icon="🌱" title="Chưa đủ thẻ để chơi" lines={['Cần ít nhất 2 thẻ.']} onExit={onExit} />;
  }

  const elapsed = (finishedAt ?? now) - startedAt + mistakes * PENALTY_MS;

  if (finishedAt) {
    return (
      <SessionDone
        icon="⚡"
        title={`Xong trong ${fmt(elapsed)}`}
        lines={[`${pairs.length} cặp · sai ${mistakes} lần (+${mistakes} giây)`]}
        onExit={onExit}
      >
        <button onClick={restart} className="btn-ghost mt-4 w-full">
          Chơi lại (xáo bài mới)
        </button>
      </SessionDone>
    );
  }

  const matchedCount = done.size;

  return (
    <div className="mx-auto max-w-3xl">
      <SessionHeader
        progress={(matchedCount / pairs.length) * 100}
        label={<span className="text-base text-ink">{fmt(elapsed)}</span>}
        onExit={onExit}
      />
      <div className="mb-4 flex justify-between text-xs text-faint">
        <span>{title}</span>
        <span>
          Lượt {roundIdx + 1}/{rounds.length} · {matchedCount}/{pairs.length} cặp
          {mistakes > 0 && <span className="text-bad"> · sai {mistakes}</span>}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {tiles.map(t => {
          const isDone = done.has(t.pairId);
          const isSel = selected?.key === t.key;
          const isWrong = wrong.includes(t.key);
          return (
            <button
              key={t.key}
              onClick={() => choose(t)}
              disabled={isDone}
              className={cn(
                'flex min-h-[96px] items-center justify-center rounded-2xl border-2 border-b-4 bg-surface px-3 py-2 text-center transition-all',
                t.jp ? 'text-2xl font-bold' : 'text-sm font-medium',
                isDone && 'pointer-events-none scale-95 border-transparent bg-transparent text-transparent',
                !isDone && isSel && 'border-primary bg-primary/10 text-ink',
                !isDone && isWrong && 'animate-pulse border-bad bg-bad/10 text-ink',
                !isDone && !isSel && !isWrong && 'border-line text-ink hover:bg-raised',
              )}
            >
              {t.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}
