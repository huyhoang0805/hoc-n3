import React, { useState, useCallback, useEffect } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { KANJI_GROUPS, KANJI_LIST, getKanjiByGroup } from '@/data/kanji';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/kanji/flashcard')({
  component: FlashcardPage,
});

type StudyMode = 'kanji-to-vi' | 'vi-to-kanji';
type FilterMode = 'all' | 'unlearned' | 'learned';

function FlashcardPage() {
  const learnedItems = useAppStore(s => s.learnedItems);
  const toggleLearned = useAppStore(s => s.toggleLearned);

  // Setup state
  const [started, setStarted] = useState(false);
  const [studyMode, setStudyMode] = useState<StudyMode>('kanji-to-vi');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [selectedGroups, setSelectedGroups] = useState<Set<string>>(new Set());
  const [shuffled, setShuffled] = useState(true);

  // Study state
  const [deck, setDeck] = useState<typeof KANJI_LIST>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Set<string>>(new Set());
  const [hard, setHard] = useState<Set<string>>(new Set());
  const [finished, setFinished] = useState(false);

  const buildDeck = useCallback(() => {
    let items = selectedGroups.size > 0
      ? KANJI_LIST.filter(k => selectedGroups.has(k.g))
      : KANJI_LIST;

    if (filterMode === 'unlearned') items = items.filter(k => !learnedItems.includes(k.id));
    if (filterMode === 'learned') items = items.filter(k => learnedItems.includes(k.id));

    if (shuffled) {
      items = [...items].sort(() => Math.random() - 0.5);
    }
    return items;
  }, [selectedGroups, filterMode, shuffled, learnedItems]);

  const start = () => {
    const d = buildDeck();
    if (d.length === 0) return;
    setDeck(d);
    setIndex(0);
    setFlipped(false);
    setKnown(new Set());
    setHard(new Set());
    setFinished(false);
    setStarted(true);
  };

  const handleFlip = () => setFlipped(f => !f);

  const handleMark = (status: 'known' | 'hard' | 'skip') => {
    const current = deck[index];
    if (status === 'known') {
      setKnown(s => new Set([...s, current.id]));
      if (!learnedItems.includes(current.id)) toggleLearned(current.id);
    } else if (status === 'hard') {
      setHard(s => new Set([...s, current.id]));
    }
    if (index + 1 >= deck.length) {
      setFinished(true);
    } else {
      setIndex(i => i + 1);
      setFlipped(false);
    }
  };

  const retryHard = () => {
    const hardItems = deck.filter(k => hard.has(k.id));
    if (hardItems.length === 0) return;
    setDeck(shuffled ? [...hardItems].sort(() => Math.random() - 0.5) : hardItems);
    setIndex(0);
    setFlipped(false);
    setKnown(new Set());
    setHard(new Set());
    setFinished(false);
  };

  const toggleGroup = (gid: string) => {
    setSelectedGroups(s => {
      const next = new Set(s);
      if (next.has(gid)) next.delete(gid);
      else next.add(gid);
      return next;
    });
  };

  if (!started) {
    return <FlashcardSetup
      studyMode={studyMode} setStudyMode={setStudyMode}
      filterMode={filterMode} setFilterMode={setFilterMode}
      selectedGroups={selectedGroups} toggleGroup={toggleGroup}
      shuffled={shuffled} setShuffled={setShuffled}
      learnedItems={learnedItems}
      onStart={start}
    />;
  }

  if (finished) {
    return <FlashcardResult
      deck={deck} known={known} hard={hard}
      learnedItems={learnedItems}
      onRetryHard={retryHard}
      onRestart={() => { start(); }}
      onBack={() => setStarted(false)}
    />;
  }

  const current = deck[index];
  const progress = ((index + 1) / deck.length) * 100;

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      {/* Top bar */}
      <div className="flex items-center gap-2 mb-2 flex-wrap">
        <button onClick={() => setStarted(false)} className="px-3 py-1 text-xs border border-slate-700 text-slate-400 rounded hover:border-rose-500 hover:text-rose-400 transition-colors">
          ✕ Thoát
        </button>
        <span className="flex-1 text-center text-sm text-slate-400">
          <strong className="text-slate-200">{index + 1}</strong> / {deck.length}
        </span>
        <span className="text-xs text-green-400 font-bold">✓ {known.size}</span>
        <span className="text-xs text-rose-400 font-bold">✗ {hard.size}</span>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-slate-700 rounded-full mb-5 overflow-hidden">
        <div className="h-full bg-purple-500 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
      </div>

      {/* Card */}
      <div className="relative mb-4" style={{ perspective: '1000px', height: '320px' }}>
        <div
          onClick={handleFlip}
          className="absolute inset-0 cursor-pointer transition-transform duration-500"
          style={{
            transformStyle: 'preserve-3d',
            transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          }}
        >
          {/* Front */}
          <div
            className="absolute inset-0 bg-slate-800 border border-slate-700 rounded-2xl flex flex-col items-center justify-center gap-3 p-5 text-center"
            style={{ backfaceVisibility: 'hidden' }}
          >
            {studyMode === 'kanji-to-vi' ? (
              <>
                <div className="text-[88px] font-black leading-none" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
                  {current.k}
                </div>
                <div className="text-xs text-slate-500">{current.st} nét · {current.rn}</div>
                <div className="absolute bottom-3 text-xs text-slate-600">Nhấn để lật</div>
              </>
            ) : (
              <>
                <div className="text-2xl font-bold text-slate-200">{current.vi}</div>
                <div className="text-sm text-slate-500">{current.rn}</div>
                <div className="absolute bottom-3 text-xs text-slate-600">Nhấn để lật</div>
              </>
            )}
          </div>

          {/* Back */}
          <div
            className="absolute inset-0 bg-slate-800 border border-purple-700/50 rounded-2xl flex flex-col items-center justify-center gap-2 p-5 text-center"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          >
            {studyMode === 'kanji-to-vi' ? (
              <>
                <div className="text-xl font-bold mb-1">{current.vi}</div>
                <div className="flex gap-2 flex-wrap justify-center mb-1">
                  {current.on && (
                    <span className="px-2 py-0.5 bg-orange-900/30 text-orange-300 border border-orange-700 rounded text-sm font-bold" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
                      音 {current.on}
                    </span>
                  )}
                  {current.kun && (
                    <span className="px-2 py-0.5 bg-green-900/30 text-green-300 border border-green-700 rounded text-sm font-bold" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
                      訓 {current.kun}
                    </span>
                  )}
                </div>
                {current.tip && (
                  <div className="text-xs text-purple-300 italic max-w-xs">💡 {current.tip}</div>
                )}
                {current.w[0] && (
                  <div className="bg-slate-700/50 rounded-lg px-3 py-2 text-left w-full max-w-xs mt-1">
                    <div className="font-bold text-sm" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>{current.w[0].word}</div>
                    <div className="text-xs text-blue-400" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>{current.w[0].reading}</div>
                    <div className="text-xs text-slate-400">{current.w[0].meaning}</div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="text-[72px] font-black leading-none mb-2" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
                  {current.k}
                </div>
                <div className="flex gap-2 flex-wrap justify-center">
                  {current.on && <span className="px-2 py-0.5 bg-orange-900/30 text-orange-300 border border-orange-700 rounded text-sm" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>音 {current.on}</span>}
                  {current.kun && <span className="px-2 py-0.5 bg-green-900/30 text-green-300 border border-green-700 rounded text-sm" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>訓 {current.kun}</span>}
                </div>
                {current.tip && <div className="text-xs text-purple-300 italic max-w-xs">{current.tip}</div>}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Controls */}
      {!flipped ? (
        <div className="text-center">
          <button onClick={handleFlip} className="px-6 py-2 bg-purple-600 text-white rounded-lg text-sm font-semibold hover:bg-purple-700">
            Xem đáp án
          </button>
        </div>
      ) : (
        <div className="flex gap-2 justify-center flex-wrap">
          <button onClick={() => handleMark('hard')} className="flex-1 py-2.5 rounded-lg text-sm font-semibold bg-rose-900/30 text-rose-400 border border-rose-700 hover:bg-rose-900/50 transition-all">
            ✗ Chưa thuộc
          </button>
          <button onClick={() => handleMark('skip')} className="px-4 py-2.5 rounded-lg text-sm bg-slate-700 text-slate-400 hover:bg-slate-600 transition-all">
            →
          </button>
          <button onClick={() => handleMark('known')} className="flex-1 py-2.5 rounded-lg text-sm font-semibold bg-green-900/30 text-green-400 border border-green-600 hover:bg-green-900/50 transition-all">
            ✓ Đã thuộc
          </button>
        </div>
      )}

      <div className="text-center text-xs text-slate-600 mt-3">
        ✓ {known.size} đã thuộc · ✗ {hard.size} cần ôn
      </div>
    </div>
  );
}

// ─── Setup Screen ───────────────────────────────────────────────────────────
interface SetupProps {
  studyMode: StudyMode; setStudyMode: (m: StudyMode) => void;
  filterMode: FilterMode; setFilterMode: (m: FilterMode) => void;
  selectedGroups: Set<string>; toggleGroup: (gid: string) => void;
  shuffled: boolean; setShuffled: (v: boolean) => void;
  learnedItems: string[];
  onStart: () => void;
}

function FlashcardSetup({ studyMode, setStudyMode, filterMode, setFilterMode, selectedGroups, toggleGroup, shuffled, setShuffled, learnedItems, onStart }: SetupProps) {
  const getCount = () => {
    let items = selectedGroups.size > 0 ? KANJI_LIST.filter(k => selectedGroups.has(k.g)) : KANJI_LIST;
    if (filterMode === 'unlearned') items = items.filter(k => !learnedItems.includes(k.id));
    if (filterMode === 'learned') items = items.filter(k => learnedItems.includes(k.id));
    return items.length;
  };

  const count = getCount();

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <div className="text-center mb-6">
        <div className="text-3xl mb-2">🃏</div>
        <h2 className="text-xl font-black">Flashcard Kanji</h2>
        <p className="text-sm text-slate-400 mt-1">Học kanji kiểu lật thẻ</p>
      </div>

      {/* Mode */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-3">
        <h3 className="text-sm font-bold mb-3 flex items-center gap-2">📋 Chế độ học</h3>
        <div className="flex gap-2 flex-wrap">
          {([['kanji-to-vi', '漢字 → Nghĩa'], ['vi-to-kanji', 'Nghĩa → 漢字']] as const).map(([val, label]) => (
            <button key={val} onClick={() => setStudyMode(val)}
              className={cn('px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all',
                studyMode === val ? 'bg-purple-600 text-white border-purple-600' : 'border-slate-600 text-slate-400 hover:border-purple-500 hover:text-slate-200')}
            >{label}</button>
          ))}
        </div>
      </div>

      {/* Filter */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-3">
        <h3 className="text-sm font-bold mb-3 flex items-center gap-2">🎯 Bộ thẻ</h3>
        <div className="flex gap-2 flex-wrap mb-3">
          {([['all', 'Tất cả'], ['unlearned', 'Chưa học'], ['learned', 'Đã học']] as const).map(([val, label]) => (
            <button key={val} onClick={() => setFilterMode(val)}
              className={cn('px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all',
                filterMode === val ? 'bg-purple-600 text-white border-purple-600' : 'border-slate-600 text-slate-400 hover:border-purple-500 hover:text-slate-200')}
            >{label}</button>
          ))}
        </div>
        <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-400">
          <input type="checkbox" checked={shuffled} onChange={e => setShuffled(e.target.checked)} className="accent-purple-500" />
          Xáo trộn thẻ
        </label>
      </div>

      {/* Group selector */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-4">
        <h3 className="text-sm font-bold mb-2 flex items-center gap-2">📚 Chọn nhóm <span className="text-slate-500 font-normal">(để trống = tất cả)</span></h3>
        <div className="flex gap-2 mb-2">
          <button onClick={() => KANJI_GROUPS.forEach(g => toggleGroup(g.id))} className="text-xs px-2 py-1 border border-slate-600 rounded text-slate-400 hover:border-purple-500">Chọn tất</button>
          <button onClick={() => { KANJI_GROUPS.forEach(g => { if (selectedGroups.has(g.id)) toggleGroup(g.id); }); }} className="text-xs px-2 py-1 border border-slate-600 rounded text-slate-400 hover:border-purple-500">Bỏ chọn</button>
        </div>
        <div className="grid grid-cols-2 gap-1 max-h-48 overflow-y-auto">
          {KANJI_GROUPS.map(g => {
            const cnt = getKanjiByGroup(g.id).length;
            const isOn = selectedGroups.has(g.id);
            return (
              <button key={g.id} onClick={() => toggleGroup(g.id)}
                className={cn('flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs border transition-all text-left',
                  isOn ? 'border-purple-500 bg-purple-900/20 text-slate-200' : 'border-slate-700 text-slate-400 hover:border-slate-600')}
              >
                <span>{g.icon}</span>
                <span className="truncate flex-1">{g.name}</span>
                <span className="text-slate-600">{cnt}</span>
              </button>
            );
          })}
        </div>
      </div>

      <button
        onClick={onStart}
        disabled={count === 0}
        className="w-full py-3.5 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl font-bold text-base hover:from-purple-700 hover:to-purple-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-purple-900/30"
      >
        🃏 Bắt đầu ({count} thẻ)
      </button>

      <div className="text-center mt-3">
        <Link to="/kanji/" className="text-xs text-slate-500 hover:text-slate-300">← Quay lại danh sách kanji</Link>
      </div>
    </div>
  );
}

// ─── Result Screen ───────────────────────────────────────────────────────────
interface ResultProps {
  deck: typeof KANJI_LIST;
  known: Set<string>;
  hard: Set<string>;
  learnedItems: string[];
  onRetryHard: () => void;
  onRestart: () => void;
  onBack: () => void;
}

function FlashcardResult({ deck, known, hard, onRetryHard, onRestart, onBack }: ResultProps) {
  const skipped = deck.length - known.size - hard.size;
  const pct = Math.round((known.size / deck.length) * 100);
  const medal = pct >= 90 ? '🏆' : pct >= 70 ? '🥈' : pct >= 50 ? '🥉' : '📖';

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 text-center mb-4">
        <span className="text-5xl block mb-3">{medal}</span>
        <div className="text-4xl font-black mb-1">{pct}%</div>
        <div className="text-sm text-slate-400 mb-4">Đã thuộc</div>
        <div className="h-2 bg-slate-700 rounded-full mb-4 overflow-hidden">
          <div className="h-full bg-green-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex gap-4 justify-center text-sm">
          <span className="text-green-400">✓ {known.size} đã thuộc</span>
          <span className="text-rose-400">✗ {hard.size} cần ôn</span>
          <span className="text-slate-500">→ {skipped} bỏ qua</span>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap mb-4">
        {hard.size > 0 && (
          <button onClick={onRetryHard} className="flex-1 py-2.5 rounded-xl font-semibold text-sm bg-rose-900/30 text-rose-400 border border-rose-700 hover:bg-rose-900/50">
            🔁 Ôn lại {hard.size} thẻ khó
          </button>
        )}
        <button onClick={onRestart} className="flex-1 py-2.5 rounded-xl font-semibold text-sm bg-purple-600 text-white hover:bg-purple-700">
          🔄 Học lại
        </button>
      </div>
      <button onClick={onBack} className="w-full py-2 rounded-xl text-sm text-slate-400 border border-slate-700 hover:border-slate-600">
        ← Về cài đặt
      </button>

      {/* Hard kanji list */}
      {hard.size > 0 && (
        <div className="mt-4 bg-slate-800 border border-slate-700 rounded-xl p-4">
          <h3 className="text-sm font-bold mb-3 text-rose-400">Kanji cần ôn lại</h3>
          <div className="flex flex-wrap gap-2">
            {deck.filter(k => hard.has(k.id)).map(k => (
              <div key={k.id} className="bg-slate-700/50 rounded-lg px-3 py-2 text-center min-w-[60px]">
                <div className="text-2xl font-bold" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>{k.k}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{k.vi.split(',')[0]}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
