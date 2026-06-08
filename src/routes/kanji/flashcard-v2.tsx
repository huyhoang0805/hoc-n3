import { useState, useCallback, useMemo, useEffect } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import {
  FLASH_V2_ALL,
  KANJI_V2,
  VOCAB_V2,
  TOPICS_V2,
  TOPIC_NAME_MAP,
  FLASH_V2_META,
  type FlashV2Item,
  type FuriganaToken,
} from '@/data/flashcard-v2';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/kanji/flashcard-v2')({
  component: FlashcardV2Page,
});

type StudyMode = 'word-to-vi' | 'word-to-reading' | 'reading-to-word';
type CategoryFilter = 'all' | 'kanji' | 'vocab';
type LearnedFilter = 'all' | 'unlearned' | 'learned';

const STUDY_MODE_LABELS: Record<StudyMode, string> = {
  'word-to-vi': '漢字 → Nghĩa',
  'word-to-reading': '漢字 → Cách đọc',
  'reading-to-word': 'Cách đọc → 漢字',
};

function FlashcardV2Page() {
  const learnedItems = useAppStore(s => s.learnedItems);
  const toggleLearned = useAppStore(s => s.toggleLearned);

  // Setup state
  const [started, setStarted] = useState(false);
  const [studyMode, setStudyMode] = useState<StudyMode>('word-to-vi');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [learnedFilter, setLearnedFilter] = useState<LearnedFilter>('all');
  const [selectedTopics, setSelectedTopics] = useState<Set<string>>(new Set());
  const [shuffled, setShuffled] = useState(true);
  const [useRange, setUseRange] = useState(false);
  const [rangeFrom, setRangeFrom] = useState(1);
  const [rangeTo, setRangeTo] = useState(20);
  const [useSample, setUseSample] = useState(false);
  const [sampleSize, setSampleSize] = useState(20);

  // Study state
  const [deck, setDeck] = useState<FlashV2Item[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Set<string>>(new Set());
  const [hard, setHard] = useState<Set<string>>(new Set());
  const [finished, setFinished] = useState(false);

  // Base filtered pool (before range / sample) — used for STT count display
  const baseFiltered = useMemo(() => {
    let items: FlashV2Item[] = FLASH_V2_ALL;
    if (categoryFilter === 'kanji') items = items.filter(i => i.category === 'kanji');
    if (categoryFilter === 'vocab') items = items.filter(i => i.category === 'vocab');
    if (selectedTopics.size > 0) {
      items = items.filter(i => i.category === 'vocab' && selectedTopics.has(i.topic));
    }
    if (learnedFilter === 'learned') items = items.filter(i => learnedItems.includes(i.id));
    if (learnedFilter === 'unlearned') items = items.filter(i => !learnedItems.includes(i.id));
    return items;
  }, [categoryFilter, selectedTopics, learnedFilter, learnedItems]);

  // Clamp range inputs to baseFiltered length
  useEffect(() => {
    const max = Math.max(1, baseFiltered.length);
    if (rangeTo > max) setRangeTo(max);
    if (rangeFrom > max) setRangeFrom(max);
    if (rangeFrom < 1) setRangeFrom(1);
  }, [baseFiltered.length, rangeFrom, rangeTo]);

  const buildDeck = useCallback((): FlashV2Item[] => {
    let items = [...baseFiltered];

    if (useRange) {
      const from = Math.max(1, Math.min(rangeFrom, items.length));
      const to = Math.max(from, Math.min(rangeTo, items.length));
      items = items.slice(from - 1, to);
    }

    if (useSample && sampleSize > 0 && sampleSize < items.length) {
      // Random sample without replacement
      const pool = [...items];
      const picked: FlashV2Item[] = [];
      for (let i = 0; i < sampleSize && pool.length > 0; i++) {
        const idx = Math.floor(Math.random() * pool.length);
        picked.push(pool[idx]);
        pool.splice(idx, 1);
      }
      items = picked;
    }

    if (shuffled) {
      items = [...items].sort(() => Math.random() - 0.5);
    }
    return items;
  }, [baseFiltered, useRange, rangeFrom, rangeTo, useSample, sampleSize, shuffled]);

  const previewCount = useMemo(() => {
    let n = baseFiltered.length;
    if (useRange) {
      const from = Math.max(1, Math.min(rangeFrom, n));
      const to = Math.max(from, Math.min(rangeTo, n));
      n = to - from + 1;
    }
    if (useSample && sampleSize > 0 && sampleSize < n) n = sampleSize;
    return n;
  }, [baseFiltered.length, useRange, rangeFrom, rangeTo, useSample, sampleSize]);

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

  const toggleTopic = (key: string) => {
    setSelectedTopics(s => {
      const next = new Set(s);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  if (!started) {
    return (
      <FlashV2Setup
        studyMode={studyMode} setStudyMode={setStudyMode}
        categoryFilter={categoryFilter} setCategoryFilter={setCategoryFilter}
        learnedFilter={learnedFilter} setLearnedFilter={setLearnedFilter}
        selectedTopics={selectedTopics} toggleTopic={toggleTopic}
        shuffled={shuffled} setShuffled={setShuffled}
        useRange={useRange} setUseRange={setUseRange}
        rangeFrom={rangeFrom} setRangeFrom={setRangeFrom}
        rangeTo={rangeTo} setRangeTo={setRangeTo}
        useSample={useSample} setUseSample={setUseSample}
        sampleSize={sampleSize} setSampleSize={setSampleSize}
        baseCount={baseFiltered.length}
        previewCount={previewCount}
        onStart={start}
      />
    );
  }

  if (finished) {
    return (
      <FlashV2Result
        deck={deck} known={known} hard={hard}
        onRetryHard={retryHard}
        onRestart={start}
        onBack={() => setStarted(false)}
      />
    );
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
      <div className="relative mb-4" style={{ perspective: '1000px', height: '380px' }}>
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
            className="absolute inset-0 bg-slate-800 border border-slate-700 rounded-2xl flex flex-col p-5"
            style={{ backfaceVisibility: 'hidden' }}
          >
            <CardBadges item={current} />
            <div className="flex-1 flex flex-col items-center justify-center text-center">
              <CardFront item={current} mode={studyMode} />
            </div>
            <div className="text-center text-xs text-slate-600">Nhấn để lật</div>
          </div>

          {/* Back */}
          <div
            className="absolute inset-0 bg-slate-800 border border-purple-700/50 rounded-2xl flex flex-col p-5 overflow-y-auto"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          >
            <CardBadges item={current} />
            <div className="flex-1 flex flex-col items-center justify-start text-center gap-2">
              <CardBack item={current} mode={studyMode} />
            </div>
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

// ─── Card sub-components ────────────────────────────────────────────────────

function CardBadges({ item }: { item: FlashV2Item }) {
  return (
    <div className="flex items-center justify-between mb-2 text-[10px] uppercase tracking-wider">
      <span className={cn(
        'px-2 py-0.5 rounded border',
        item.category === 'kanji'
          ? 'bg-blue-900/30 text-blue-300 border-blue-700'
          : 'bg-amber-900/30 text-amber-300 border-amber-700'
      )}>
        {item.category === 'kanji' ? 'Kanji đơn' : 'Vocab'}
      </span>
      <span className="text-slate-500">
        {item.category === 'vocab' ? TOPIC_NAME_MAP[item.topic] ?? item.topic : '—'}
      </span>
    </div>
  );
}

function CardFront({ item, mode }: { item: FlashV2Item; mode: StudyMode }) {
  if (mode === 'reading-to-word') {
    const reading = item.category === 'kanji'
      ? [...item.kunyomi, ...item.onyomi][0] ?? ''
      : item.reading;
    return (
      <div className="text-4xl md:text-5xl font-bold text-slate-100" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
        {reading}
      </div>
    );
  }
  // word-to-vi & word-to-reading both show the word on front
  return (
    <div className="text-[88px] font-black leading-none" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
      {item.word}
    </div>
  );
}

function CardBack({ item, mode }: { item: FlashV2Item; mode: StudyMode }) {
  if (item.category === 'kanji') {
    return <KanjiBack item={item} mode={mode} />;
  }
  return <VocabBack item={item} mode={mode} />;
}

function KanjiBack({ item, mode }: { item: Extract<FlashV2Item, { category: 'kanji' }>; mode: StudyMode }) {
  return (
    <>
      {/* Show the kanji prominently if mode hides it on front */}
      {mode === 'reading-to-word' && (
        <div className="text-[64px] font-black leading-none mb-1" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
          {item.word}
        </div>
      )}
      <div className="text-base font-bold text-slate-100">{item.meaning_vi}</div>
      <div className="text-xs text-slate-400 italic">{item.meaning_en}</div>
      <div className="flex gap-2 flex-wrap justify-center mt-1">
        {item.onyomi.length > 0 && (
          <span className="px-2 py-0.5 bg-orange-900/30 text-orange-300 border border-orange-700 rounded text-xs font-bold" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
            音 {item.onyomi.join('・')}
          </span>
        )}
        {item.kunyomi.length > 0 && (
          <span className="px-2 py-0.5 bg-green-900/30 text-green-300 border border-green-700 rounded text-xs font-bold" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
            訓 {item.kunyomi.join('・')}
          </span>
        )}
      </div>
      <div className="flex gap-3 text-xs text-slate-400 mt-1">
        <span>Hán Việt: <strong className="text-purple-300">{item.han_viet}</strong></span>
        <span>· {item.stroke_count} nét</span>
      </div>
    </>
  );
}

function VocabBack({ item, mode }: { item: Extract<FlashV2Item, { category: 'vocab' }>; mode: StudyMode }) {
  return (
    <>
      {mode === 'reading-to-word' && (
        <div className="text-5xl font-black leading-none mb-1" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
          {item.word}
        </div>
      )}
      <div className="text-base font-bold text-slate-100">{item.meaning_vi}</div>
      <div className="text-xs text-slate-400 italic">{item.meaning_en}</div>
      <div className="flex gap-2 flex-wrap justify-center mt-1">
        {item.all_readings.map(r => (
          <span key={r} className="px-2 py-0.5 bg-blue-900/30 text-blue-300 border border-blue-700 rounded text-xs font-bold" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
            {r}
          </span>
        ))}
      </div>
      {item.example && (
        <div className="bg-slate-700/40 rounded-lg px-3 py-2 mt-2 w-full max-w-xs text-left">
          <FuriganaSentence tokens={item.example.furigana} />
          <div className="text-xs text-slate-400 mt-1">{item.example.vi}</div>
        </div>
      )}
    </>
  );
}

function FuriganaSentence({ tokens }: { tokens: FuriganaToken[] }) {
  return (
    <div className="text-sm leading-relaxed" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
      {tokens.map((t, i) => t.reading
        ? <ruby key={i}>{t.text}<rt className="text-[10px] text-purple-300">{t.reading}</rt></ruby>
        : <span key={i}>{t.text}</span>
      )}
    </div>
  );
}

// ─── Setup screen ───────────────────────────────────────────────────────────

interface SetupProps {
  studyMode: StudyMode; setStudyMode: (m: StudyMode) => void;
  categoryFilter: CategoryFilter; setCategoryFilter: (c: CategoryFilter) => void;
  learnedFilter: LearnedFilter; setLearnedFilter: (l: LearnedFilter) => void;
  selectedTopics: Set<string>; toggleTopic: (k: string) => void;
  shuffled: boolean; setShuffled: (v: boolean) => void;
  useRange: boolean; setUseRange: (v: boolean) => void;
  rangeFrom: number; setRangeFrom: (n: number) => void;
  rangeTo: number; setRangeTo: (n: number) => void;
  useSample: boolean; setUseSample: (v: boolean) => void;
  sampleSize: number; setSampleSize: (n: number) => void;
  baseCount: number;
  previewCount: number;
  onStart: () => void;
}

function FlashV2Setup(p: SetupProps) {
  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <div className="text-center mb-6">
        <div className="text-3xl mb-2">📖</div>
        <h2 className="text-xl font-black">Flashcard V2 — Từ vựng</h2>
        <p className="text-sm text-slate-400 mt-1">
          {FLASH_V2_META.totalKanji} kanji đơn · {FLASH_V2_META.totalVocab} từ ghép · 16 chủ đề
        </p>
      </div>

      {/* Study mode */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-3">
        <h3 className="text-sm font-bold mb-3">📋 Chế độ học</h3>
        <div className="flex gap-2 flex-wrap">
          {(Object.entries(STUDY_MODE_LABELS) as [StudyMode, string][]).map(([val, label]) => (
            <button key={val} onClick={() => p.setStudyMode(val)}
              className={cn('px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all',
                p.studyMode === val ? 'bg-purple-600 text-white border-purple-600' : 'border-slate-600 text-slate-400 hover:border-purple-500 hover:text-slate-200')}
            >{label}</button>
          ))}
        </div>
      </div>

      {/* Category */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-3">
        <h3 className="text-sm font-bold mb-3">🎴 Loại thẻ</h3>
        <div className="flex gap-2 flex-wrap">
          {([['all', `Tất cả (${FLASH_V2_META.total})`], ['kanji', `Kanji đơn (${FLASH_V2_META.totalKanji})`], ['vocab', `Vocab ghép (${FLASH_V2_META.totalVocab})`]] as const).map(([val, label]) => (
            <button key={val} onClick={() => p.setCategoryFilter(val)}
              className={cn('px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all',
                p.categoryFilter === val ? 'bg-purple-600 text-white border-purple-600' : 'border-slate-600 text-slate-400 hover:border-purple-500 hover:text-slate-200')}
            >{label}</button>
          ))}
        </div>
        {p.selectedTopics.size > 0 && p.categoryFilter === 'kanji' && (
          <p className="text-[11px] text-amber-400 mt-2">⚠ Đang chọn topic — kanji đơn không có topic, deck sẽ rỗng.</p>
        )}
      </div>

      {/* Learned filter */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-3">
        <h3 className="text-sm font-bold mb-3">🎯 Trạng thái</h3>
        <div className="flex gap-2 flex-wrap">
          {([['all', 'Tất cả'], ['unlearned', 'Chưa học'], ['learned', 'Đã học']] as const).map(([val, label]) => (
            <button key={val} onClick={() => p.setLearnedFilter(val)}
              className={cn('px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all',
                p.learnedFilter === val ? 'bg-purple-600 text-white border-purple-600' : 'border-slate-600 text-slate-400 hover:border-purple-500 hover:text-slate-200')}
            >{label}</button>
          ))}
        </div>
      </div>

      {/* Topics */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-3">
        <h3 className="text-sm font-bold mb-2">📚 Chủ đề <span className="text-slate-500 font-normal text-xs">(chỉ áp dụng cho vocab; để trống = tất cả)</span></h3>
        <div className="flex gap-2 mb-2">
          <button onClick={() => TOPICS_V2.forEach(t => p.selectedTopics.has(t.key) || p.toggleTopic(t.key))} className="text-xs px-2 py-1 border border-slate-600 rounded text-slate-400 hover:border-purple-500">Chọn tất</button>
          <button onClick={() => TOPICS_V2.forEach(t => { if (p.selectedTopics.has(t.key)) p.toggleTopic(t.key); })} className="text-xs px-2 py-1 border border-slate-600 rounded text-slate-400 hover:border-purple-500">Bỏ chọn</button>
        </div>
        <div className="grid grid-cols-2 gap-1 max-h-40 overflow-y-auto">
          {TOPICS_V2.map(t => {
            const isOn = p.selectedTopics.has(t.key);
            return (
              <button key={t.key} onClick={() => p.toggleTopic(t.key)}
                className={cn('flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs border transition-all text-left',
                  isOn ? 'border-purple-500 bg-purple-900/20 text-slate-200' : 'border-slate-700 text-slate-400 hover:border-slate-600')}
              >
                <span className="truncate flex-1">{t.name_vi}</span>
                <span className="text-slate-600">{t.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Range + Sample + Shuffle */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-4 space-y-3">
        <h3 className="text-sm font-bold">⚙ Tùy chọn deck</h3>

        <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
          <input type="checkbox" checked={p.useRange} onChange={e => p.setUseRange(e.target.checked)} className="accent-purple-500" />
          Giới hạn theo STT (sau filter)
        </label>
        {p.useRange && (
          <div className="flex items-center gap-2 pl-6 text-xs text-slate-400">
            <span>Từ #</span>
            <input
              type="number" min={1} max={p.baseCount}
              value={p.rangeFrom}
              onChange={e => p.setRangeFrom(Math.max(1, Number(e.target.value) || 1))}
              className="w-16 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-slate-200"
            />
            <span>đến #</span>
            <input
              type="number" min={1} max={p.baseCount}
              value={p.rangeTo}
              onChange={e => p.setRangeTo(Math.max(1, Number(e.target.value) || 1))}
              className="w-16 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-slate-200"
            />
            <span className="text-slate-500">/ {p.baseCount}</span>
          </div>
        )}

        <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
          <input type="checkbox" checked={p.useSample} onChange={e => p.setUseSample(e.target.checked)} className="accent-purple-500" />
          Lấy ngẫu nhiên N từ
        </label>
        {p.useSample && (
          <div className="flex items-center gap-2 pl-6 text-xs text-slate-400">
            <span>N =</span>
            <input
              type="number" min={1}
              value={p.sampleSize}
              onChange={e => p.setSampleSize(Math.max(1, Number(e.target.value) || 1))}
              className="w-20 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-slate-200"
            />
            <span className="text-slate-500">từ pool đã lọc</span>
          </div>
        )}

        <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
          <input type="checkbox" checked={p.shuffled} onChange={e => p.setShuffled(e.target.checked)} className="accent-purple-500" />
          Xáo trộn thẻ
        </label>
      </div>

      <button
        onClick={p.onStart}
        disabled={p.previewCount === 0}
        className="w-full py-3.5 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl font-bold text-base hover:from-purple-700 hover:to-purple-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-purple-900/30"
      >
        📖 Bắt đầu ({p.previewCount} thẻ)
      </button>

      <div className="text-center mt-3">
        <Link to="/kanji/" className="text-xs text-slate-500 hover:text-slate-300">← Quay lại danh sách kanji</Link>
      </div>
    </div>
  );
}

// ─── Result screen ──────────────────────────────────────────────────────────

interface ResultProps {
  deck: FlashV2Item[];
  known: Set<string>;
  hard: Set<string>;
  onRetryHard: () => void;
  onRestart: () => void;
  onBack: () => void;
}

function FlashV2Result({ deck, known, hard, onRetryHard, onRestart, onBack }: ResultProps) {
  const skipped = deck.length - known.size - hard.size;
  const pct = deck.length === 0 ? 0 : Math.round((known.size / deck.length) * 100);
  const medal = pct >= 90 ? '🏆' : pct >= 70 ? '🥈' : pct >= 50 ? '🥉' : '📖';

  // Topic breakdown
  const topicStats = useMemo(() => {
    const stats = new Map<string, { total: number; known: number }>();
    deck.forEach(item => {
      const key = item.category === 'vocab' ? item.topic : '__kanji__';
      const cur = stats.get(key) ?? { total: 0, known: 0 };
      cur.total += 1;
      if (known.has(item.id)) cur.known += 1;
      stats.set(key, cur);
    });
    return Array.from(stats.entries())
      .map(([key, s]) => ({
        key,
        label: key === '__kanji__' ? 'Kanji đơn' : (TOPIC_NAME_MAP[key] ?? key),
        ...s,
        pct: Math.round((s.known / s.total) * 100),
      }))
      .sort((a, b) => b.total - a.total);
  }, [deck, known]);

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

      {/* Topic breakdown */}
      {topicStats.length > 1 && (
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-4">
          <h3 className="text-sm font-bold mb-3 text-slate-300">Theo chủ đề</h3>
          <div className="space-y-2">
            {topicStats.map(t => (
              <div key={t.key} className="text-xs">
                <div className="flex justify-between mb-1">
                  <span className="text-slate-300">{t.label}</span>
                  <span className="text-slate-500">{t.known}/{t.total} · {t.pct}%</span>
                </div>
                <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={cn('h-full rounded-full transition-all', t.pct >= 70 ? 'bg-green-500' : t.pct >= 40 ? 'bg-amber-500' : 'bg-rose-500')}
                    style={{ width: `${t.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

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

      {hard.size > 0 && (
        <div className="mt-4 bg-slate-800 border border-slate-700 rounded-xl p-4">
          <h3 className="text-sm font-bold mb-3 text-rose-400">Cần ôn lại</h3>
          <div className="flex flex-wrap gap-2">
            {deck.filter(k => hard.has(k.id)).map(k => (
              <div key={k.id} className="bg-slate-700/50 rounded-lg px-3 py-2 text-center min-w-[64px]">
                <div className="text-xl font-bold" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>{k.word}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{k.meaning_vi.split(',')[0]}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
