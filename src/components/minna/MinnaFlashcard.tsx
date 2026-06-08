import React, { useState, useMemo, useEffect } from 'react';
import { Play, RotateCw, Check, X, ArrowRight, Home, Keyboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import { vocabId } from '@/data/minna';
import type { MinnaVocab } from '@/data/minna';

type Phase = 'setup' | 'play' | 'result';
type Mode = 'jp-to-vi' | 'vi-to-jp';
type Filter = 'all' | 'unlearned' | 'learned';

interface MinnaFlashcardProps {
  lesson: number;
  vocab: MinnaVocab[];
  onExit: () => void;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function MinnaFlashcard({ lesson, vocab, onExit }: MinnaFlashcardProps) {
  const learnedItems = useAppStore(s => s.learnedItems);
  const toggleLearned = useAppStore(s => s.toggleLearned);

  const [phase, setPhase] = useState<Phase>('setup');
  const [mode, setMode] = useState<Mode>('jp-to-vi');
  const [filter, setFilter] = useState<Filter>('all');
  const [deck, setDeck] = useState<Array<{ v: MinnaVocab; origIdx: number }>>([]);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [stats, setStats] = useState({ known: 0, unknown: 0 });

  const filteredVocab = useMemo(() => {
    return vocab
      .map((v, i) => ({ v, origIdx: i }))
      .filter(({ origIdx }) => {
        const id = vocabId(lesson, origIdx);
        const isLearned = learnedItems.includes(id);
        if (filter === 'learned' && !isLearned) return false;
        if (filter === 'unlearned' && isLearned) return false;
        return true;
      });
  }, [vocab, lesson, learnedItems, filter]);

  const handleStart = () => {
    const shuffled = shuffle(filteredVocab);
    setDeck(shuffled);
    setCardIdx(0);
    setFlipped(false);
    setStats({ known: 0, unknown: 0 });
    setPhase('play');
  };

  const handleMark = (knew: boolean) => {
    const current = deck[cardIdx];
    const id = vocabId(lesson, current.origIdx);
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

  const handleRestart = () => {
    setPhase('setup');
  };

  // Keyboard shortcuts during PLAY phase. Hook MUST be at top level.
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
        <h2 className="text-lg font-bold text-white">🃏 Luyện Flashcard — Bài {lesson}</h2>

        <div>
          <p className="text-sm font-semibold text-slate-400 mb-2">Hướng học</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setMode('jp-to-vi')}
              className={cn(
                'rounded-lg border-2 p-3 text-left transition-all',
                mode === 'jp-to-vi'
                  ? 'border-purple-500 bg-purple-900/30'
                  : 'border-slate-600 hover:border-slate-500'
              )}
            >
              <p className="font-semibold text-white text-sm">🇯🇵 → 🇻🇳</p>
              <p className="text-xs text-slate-400">Xem Nhật, nhớ nghĩa Việt</p>
            </button>
            <button
              onClick={() => setMode('vi-to-jp')}
              className={cn(
                'rounded-lg border-2 p-3 text-left transition-all',
                mode === 'vi-to-jp'
                  ? 'border-purple-500 bg-purple-900/30'
                  : 'border-slate-600 hover:border-slate-500'
              )}
            >
              <p className="font-semibold text-white text-sm">🇻🇳 → 🇯🇵</p>
              <p className="text-xs text-slate-400">Xem nghĩa Việt, nhớ Nhật</p>
            </button>
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-400 mb-2">Lọc</p>
          <div className="flex gap-2 flex-wrap">
            {([
              { val: 'all', label: 'Tất cả', count: vocab.length },
              { val: 'unlearned', label: 'Chưa thuộc', count: vocab.filter((_, i) => !learnedItems.includes(vocabId(lesson, i))).length },
              { val: 'learned', label: 'Đã thuộc', count: vocab.filter((_, i) => learnedItems.includes(vocabId(lesson, i))).length },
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

        <div className="flex gap-2">
          <Button variant="outline" onClick={onExit}>
            <Home className="h-4 w-4" /> Về chi tiết bài
          </Button>
          <Button
            className="flex-1"
            onClick={handleStart}
            disabled={filteredVocab.length === 0}
          >
            <Play className="h-4 w-4" /> Bắt đầu ({filteredVocab.length} thẻ)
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
          <p className="text-slate-400 mt-1">
            Đã thuộc {stats.known}/{total} thẻ
          </p>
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
            <Home className="h-4 w-4" /> Về chi tiết bài
          </Button>
          <Button className="flex-1" onClick={handleRestart}>
            <RotateCw className="h-4 w-4" /> Luyện lại
          </Button>
        </div>
      </div>
    );
  }

  // ============================== PLAY ==============================
  const card = deck[cardIdx];
  if (!card) return null;
  const { v } = card;

  // Front side: shows ONLY the question, no hints
  const isJpToVi = mode === 'jp-to-vi';
  // If word has kanji different from kana, show kanji. Otherwise show kana.
  const jpDisplay = v.kanji && v.kanji !== v.kana ? v.kanji : v.kana;
  const frontText = isJpToVi ? jpDisplay : (v.meaning_vi || v.meaning_en);
  const hasOnlyEnglish = !v.meaning_vi && !!v.meaning_en;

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
        className="rounded-xl border-2 border-slate-700 bg-slate-800 min-h-[280px] flex flex-col items-center justify-center cursor-pointer hover:border-purple-500 transition-colors p-6"
      >
        {!flipped ? (
          <>
            {/* FRONT — only question, no hint */}
            {isJpToVi && hasOnlyEnglish && (
              <span className="text-[10px] uppercase tracking-wider text-amber-500 mb-2">⚠ Chưa có nghĩa tiếng Việt</span>
            )}
            <p
              className={cn(
                'font-bold text-white text-center',
                isJpToVi ? 'text-5xl' : 'text-2xl leading-snug max-w-xl'
              )}
              style={isJpToVi ? { fontFamily: "'Noto Sans JP', sans-serif" } : undefined}
            >
              {frontText}
            </p>
            <p className="text-xs text-slate-500 mt-8 italic">Bấm để lật</p>
          </>
        ) : (
          <>
            {/* BACK — full reveal */}
            {isJpToVi ? (
              <>
                {/* Reading (kana) — only if kanji was on front */}
                {v.kanji && v.kanji !== v.kana && (
                  <p className="text-lg text-slate-400 mb-1" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
                    {v.kana}
                  </p>
                )}
                {/* Meaning primary */}
                {v.meaning_vi ? (
                  <p className="text-2xl font-bold text-purple-300 text-center mt-1">
                    {v.meaning_vi}
                  </p>
                ) : (
                  <p className="text-xl font-semibold text-slate-300 text-center mt-1 italic">
                    {v.meaning_en}
                    <span className="block text-[10px] uppercase tracking-wider text-amber-500 mt-1 not-italic">EN — chưa có bản dịch Việt</span>
                  </p>
                )}
                {/* Romaji small */}
                <p className="text-xs text-slate-500 mt-3 italic">{v.romaji}</p>
              </>
            ) : (
              <>
                {/* Kanji big (or kana if no kanji) */}
                <p className="text-4xl font-bold text-purple-300 text-center" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
                  {v.kanji || v.kana}
                </p>
                {/* Reading kana if different */}
                {v.kanji && v.kanji !== v.kana && (
                  <p className="text-lg text-slate-400 mt-2" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
                    {v.kana}
                  </p>
                )}
                <p className="text-xs text-slate-500 mt-3 italic">{v.romaji}</p>
              </>
            )}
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

      <Button variant="ghost" size="sm" className="w-full" onClick={onExit}>
        <Home className="h-4 w-4" /> Thoát flashcard
      </Button>
    </div>
  );
}
