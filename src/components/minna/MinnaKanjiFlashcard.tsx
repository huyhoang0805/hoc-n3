import React, { useState, useMemo, useEffect } from 'react';
import { Play, RotateCw, Check, X, ArrowRight, Home, Shuffle, Keyboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import { MINNA_LESSONS, getLessonByNumber, vocabId } from '@/data/minna';
import type { MinnaVocab } from '@/data/minna';

type Phase = 'setup' | 'play' | 'result';
type Filter = 'all' | 'unlearned' | 'learned';

interface Props {
  initialLessons?: number[];
  onExit: () => void;
}

interface KanjiCard {
  lesson: number;
  idx: number;
  vocab: MinnaVocab;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildCards(lessonNos: number[], onlyWithKanji: boolean): KanjiCard[] {
  const cards: KanjiCard[] = [];
  lessonNos.forEach(no => {
    const lesson = getLessonByNumber(no);
    if (!lesson) return;
    lesson.vocab.forEach((v, idx) => {
      if (onlyWithKanji && !v.kanji) return;
      cards.push({ lesson: no, idx, vocab: v });
    });
  });
  return cards;
}

export function MinnaKanjiFlashcard({ initialLessons, onExit }: Props) {
  const learnedItems = useAppStore(s => s.learnedItems);
  const toggleLearned = useAppStore(s => s.toggleLearned);

  const [phase, setPhase] = useState<Phase>('setup');
  const [selectedLessons, setSelectedLessons] = useState<number[]>(initialLessons ?? []);
  const [filter, setFilter] = useState<Filter>('all');
  const [onlyWithKanji, setOnlyWithKanji] = useState(true);
  const [shuffleOn, setShuffleOn] = useState(true);

  const allCards = useMemo(
    () => buildCards(selectedLessons, onlyWithKanji),
    [selectedLessons, onlyWithKanji]
  );

  const filteredCards = useMemo(() => {
    return allCards.filter(c => {
      const id = vocabId(c.lesson, c.idx);
      const isLearned = learnedItems.includes(id);
      if (filter === 'learned' && !isLearned) return false;
      if (filter === 'unlearned' && isLearned) return false;
      return true;
    });
  }, [allCards, learnedItems, filter]);

  const [deck, setDeck] = useState<KanjiCard[]>([]);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [stats, setStats] = useState({ known: 0, unknown: 0 });

  const handleStart = () => {
    const d = shuffleOn ? shuffle(filteredCards) : filteredCards;
    setDeck(d);
    setCardIdx(0);
    setFlipped(false);
    setStats({ known: 0, unknown: 0 });
    setPhase('play');
  };

  const handleMark = (knew: boolean) => {
    const c = deck[cardIdx];
    const id = vocabId(c.lesson, c.idx);
    if (knew) {
      if (!learnedItems.includes(id)) toggleLearned(id);
      setStats(s => ({ ...s, known: s.known + 1 }));
    } else {
      if (learnedItems.includes(id)) toggleLearned(id);
      setStats(s => ({ ...s, unknown: s.unknown + 1 }));
    }
    if (cardIdx + 1 >= deck.length) {
      setPhase('result');
    } else {
      setCardIdx(i => i + 1);
      setFlipped(false);
    }
  };

  const toggleLesson = (no: number) => {
    setSelectedLessons(prev =>
      prev.includes(no) ? prev.filter(x => x !== no) : [...prev, no].sort((a, b) => a - b)
    );
  };

  // Keyboard shortcuts during PLAY phase. Hook MUST be at top level, before any early returns.
  useEffect(() => {
    if (phase !== 'play') return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (e.key === 'ArrowUp' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setFlipped(f => !f);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleMark(true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleMark(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, cardIdx, deck]);

  // ============================== SETUP ==============================
  if (phase === 'setup') {
    return (
      <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-6 space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-lg font-bold text-white">🈳 Học Kanji từ vựng theo bài Minna</h2>
          <span className="text-sm text-slate-400">
            {allCards.length} từ
            {selectedLessons.length > 0 && ` từ ${selectedLessons.length} bài`}
          </span>
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-400 mb-2">Chọn bài (có thể chọn nhiều)</p>
          <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-1.5 max-h-[280px] overflow-y-auto p-1 rounded border border-slate-700 bg-slate-900/40">
            {MINNA_LESSONS.map(l => {
              const selected = selectedLessons.includes(l.lesson);
              return (
                <button
                  key={l.lesson}
                  onClick={() => toggleLesson(l.lesson)}
                  className={cn(
                    'h-10 rounded text-sm font-semibold transition-all border',
                    selected
                      ? l.level === 'N5'
                        ? 'border-green-500 bg-green-900/40 text-green-300'
                        : 'border-blue-500 bg-blue-900/40 text-blue-300'
                      : 'border-slate-700 bg-slate-800 text-slate-400 hover:border-slate-500'
                  )}
                  title={`Bài ${l.lesson} (${l.level})`}
                >
                  {l.lesson}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2 mt-2 flex-wrap text-xs">
            <button
              onClick={() => setSelectedLessons(MINNA_LESSONS.filter(l => l.level === 'N5').map(l => l.lesson))}
              className="px-2 py-1 rounded bg-green-900/40 text-green-300 border border-green-700 hover:bg-green-900/60"
            >
              + N5 (1-25)
            </button>
            <button
              onClick={() => setSelectedLessons(MINNA_LESSONS.filter(l => l.level === 'N4').map(l => l.lesson))}
              className="px-2 py-1 rounded bg-blue-900/40 text-blue-300 border border-blue-700 hover:bg-blue-900/60"
            >
              + N4 (26-50)
            </button>
            <button
              onClick={() => setSelectedLessons(MINNA_LESSONS.map(l => l.lesson))}
              className="px-2 py-1 rounded bg-purple-900/40 text-purple-300 border border-purple-700 hover:bg-purple-900/60"
            >
              + Tất cả 50 bài
            </button>
            <button
              onClick={() => setSelectedLessons([])}
              className="px-2 py-1 rounded bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-700"
            >
              Xoá chọn
            </button>
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-400 mb-2">Lọc</p>
          <div className="flex gap-2 flex-wrap">
            {([
              { val: 'all', label: 'Tất cả', count: allCards.length },
              { val: 'unlearned', label: 'Chưa thuộc', count: allCards.filter(c => !learnedItems.includes(vocabId(c.lesson, c.idx))).length },
              { val: 'learned', label: 'Đã thuộc', count: allCards.filter(c => learnedItems.includes(vocabId(c.lesson, c.idx))).length },
            ] as { val: Filter; label: string; count: number }[]).map(opt => (
              <button
                key={opt.val}
                onClick={() => setFilter(opt.val)}
                className={cn(
                  'rounded-lg border-2 px-3 py-2 text-sm transition-all',
                  filter === opt.val
                    ? 'border-purple-500 bg-purple-900/30 text-purple-300'
                    : 'border-slate-600 text-slate-400 hover:border-slate-500'
                )}
              >
                {opt.label} ({opt.count})
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyWithKanji}
              onChange={e => setOnlyWithKanji(e.target.checked)}
              className="rounded border-slate-600 bg-slate-800 text-purple-500 focus:ring-purple-500"
            />
            Chỉ học từ có chữ Kanji (ẩn các từ chỉ có hiragana/katakana)
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={shuffleOn}
              onChange={e => setShuffleOn(e.target.checked)}
              className="rounded border-slate-600 bg-slate-800 text-purple-500 focus:ring-purple-500"
            />
            <Shuffle className="h-4 w-4" />
            Xáo trộn thứ tự (shuffle)
          </label>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" onClick={onExit}>
            <Home className="h-4 w-4" /> Quay lại
          </Button>
          <Button
            className="flex-1"
            onClick={handleStart}
            disabled={filteredCards.length === 0}
          >
            <Play className="h-4 w-4" /> Bắt đầu ({filteredCards.length} thẻ)
          </Button>
        </div>
      </div>
    );
  }

  // ============================== RESULT ==============================
  if (phase === 'result') {
    const total = stats.known + stats.unknown;
    const pct = total > 0 ? Math.round((stats.known / total) * 100) : 0;
    return (
      <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-6 space-y-5 text-center">
        <div className="text-6xl">{pct >= 80 ? '🏆' : pct >= 60 ? '🥈' : '📚'}</div>
        <div>
          <p className="text-2xl font-bold text-white">{pct}%</p>
          <p className="text-slate-400 mt-1">Đã thuộc {stats.known}/{total} từ</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-emerald-900/30 border border-emerald-700 p-3">
            <p className="text-2xl font-bold text-emerald-400">{stats.known}</p>
            <p className="text-xs text-emerald-600">Đã thuộc</p>
          </div>
          <div className="rounded-lg bg-red-900/30 border border-red-700 p-3">
            <p className="text-2xl font-bold text-red-400">{stats.unknown}</p>
            <p className="text-xs text-red-600">Chưa thuộc</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onExit}>
            <Home className="h-4 w-4" /> Quay lại
          </Button>
          <Button className="flex-1" onClick={() => setPhase('setup')}>
            <RotateCw className="h-4 w-4" /> Luyện lại
          </Button>
        </div>
      </div>
    );
  }

  // ============================== PLAY ==============================
  const card = deck[cardIdx];
  if (!card) return null;
  const { vocab } = card;
  const front = vocab.kanji || vocab.kana;
  const hasKanji = !!vocab.kanji && vocab.kanji !== vocab.kana;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-slate-400">
        <span>Thẻ {cardIdx + 1}/{deck.length}</span>
        <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-purple-500 transition-all"
            style={{ width: `${((cardIdx + 1) / deck.length) * 100}%` }}
          />
        </div>
        <span className="text-emerald-400 text-xs">✓ {stats.known}</span>
        <span className="text-red-400 text-xs">✗ {stats.unknown}</span>
      </div>

      <div
        onClick={() => setFlipped(f => !f)}
        className="rounded-xl border-2 border-slate-700 bg-slate-800 min-h-[300px] flex flex-col items-center justify-center cursor-pointer hover:border-purple-500 transition-colors p-6"
      >
        <span className="absolute mt-[-260px] text-[10px] uppercase tracking-wider text-slate-500">
          Bài {card.lesson}
        </span>

        {!flipped ? (
          <>
            {/* FRONT — kanji (or kana) only */}
            <p
              className="text-7xl font-black text-white text-center"
              style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
            >
              {front}
            </p>
            <p className="text-xs text-slate-500 mt-10 italic">Bấm để lật</p>
          </>
        ) : (
          <>
            {/* BACK — kanji + hiragana + meaning */}
            <p
              className="text-5xl font-black text-purple-300 mb-3"
              style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
            >
              {front}
            </p>
            {hasKanji && (
              <p
                className="text-2xl text-slate-300 mb-2"
                style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
              >
                {vocab.kana}
              </p>
            )}
            <p className="text-xl font-semibold text-emerald-300 text-center mt-2">
              {vocab.meaning_vi || vocab.meaning_en}
            </p>
            <p className="text-xs text-slate-500 mt-3 italic">{vocab.romaji}</p>
            <p className="text-xs text-slate-500 mt-6 italic">Bấm để lật lại</p>
          </>
        )}
      </div>

      {!flipped ? (
        <Button className="w-full" variant="outline" onClick={() => setFlipped(true)}>
          <RotateCw className="h-4 w-4" /> Lật thẻ
        </Button>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            onClick={() => handleMark(false)}
            className="border-red-600 text-red-400 hover:bg-red-900/30"
          >
            <X className="h-4 w-4" /> Chưa thuộc
          </Button>
          <Button
            onClick={() => handleMark(true)}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <Check className="h-4 w-4" /> Đã thuộc
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      <div className="flex items-center justify-center gap-3 text-[10px] text-slate-500 pt-1">
        <Keyboard className="h-3 w-3" />
        <span><kbd className="px-1 py-0.5 bg-slate-800 border border-slate-700 rounded text-[10px]">←</kbd> Chưa thuộc</span>
        <span><kbd className="px-1 py-0.5 bg-slate-800 border border-slate-700 rounded text-[10px]">↑</kbd> Lật thẻ</span>
        <span><kbd className="px-1 py-0.5 bg-slate-800 border border-slate-700 rounded text-[10px]">→</kbd> Đã thuộc</span>
      </div>

      <Button variant="ghost" size="sm" className="w-full" onClick={() => setPhase('setup')}>
        ← Đổi bài / Chỉnh setup
      </Button>
    </div>
  );
}
