import React, { useState, useMemo } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { KANJI_GROUPS, KANJI_LIST, getKanjiByGroup, searchKanji } from '@/data/kanji';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/kanji/')({
  component: KanjiHome,
});

function KanjiHome() {
  const [search, setSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [selectedKanji, setSelectedKanji] = useState<(typeof KANJI_LIST)[0] | null>(null);
  const learnedItems = useAppStore(s => s.learnedItems);
  const toggleLearned = useAppStore(s => s.toggleLearned);

  const displayList = useMemo(() => {
    if (search.trim()) return searchKanji(search);
    if (selectedGroup) return getKanjiByGroup(selectedGroup);
    return KANJI_LIST;
  }, [search, selectedGroup]);

  const totalLearned = KANJI_LIST.filter(k => learnedItems.includes(k.id)).length;

  return (
    <div className="flex min-h-[calc(100vh-112px)]">
      {/* Sidebar */}
      <aside className="w-52 flex-shrink-0 bg-slate-800 border-r border-slate-700 overflow-y-auto sticky top-[112px] h-[calc(100vh-112px)]">
        <div className="p-3">
          {/* Stats */}
          <div className="bg-slate-900 rounded-lg p-3 mb-3 text-center">
            <div className="text-2xl font-black text-purple-400">{totalLearned}</div>
            <div className="text-xs text-slate-500">/ {KANJI_LIST.length} đã học</div>
            <div className="mt-2 h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-purple-500 rounded-full transition-all"
                style={{ width: `${(totalLearned / KANJI_LIST.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Links */}
          <Link
            to="/kanji/flashcard"
            className="flex items-center gap-2 w-full px-3 py-2 mb-1 rounded-lg bg-purple-600 text-white text-sm font-semibold hover:bg-purple-700 transition-colors"
          >
            🃏 Flashcard
          </Link>
          <Link
            to="/kanji/flashcard-v2"
            className="flex items-center gap-2 w-full px-3 py-2 mb-1 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors"
          >
            📖 Flashcard V2 (Từ vựng)
          </Link>
          <Link
            to="/kanji/quiz"
            className="flex items-center gap-2 w-full px-3 py-2 mb-3 rounded-lg bg-slate-700 text-slate-300 text-sm font-semibold hover:bg-slate-600 transition-colors"
          >
            ⚡ Quiz Kanji
          </Link>

          {/* Group list */}
          <p className="text-xs uppercase tracking-widest text-slate-500 font-bold px-1 mb-2">Bộ thủ & Chủ đề</p>
          <button
            onClick={() => { setSelectedGroup(null); setSearch(''); }}
            className={cn(
              'flex items-center justify-between w-full px-3 py-1.5 rounded text-xs mb-0.5 transition-colors',
              !selectedGroup && !search
                ? 'bg-purple-900/40 text-purple-300 border-l-2 border-purple-500'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
            )}
          >
            <span>📚 Tất cả</span>
            <span className="text-slate-500">{KANJI_LIST.length}</span>
          </button>
          {KANJI_GROUPS.map(g => {
            const items = getKanjiByGroup(g.id);
            const learned = items.filter(k => learnedItems.includes(k.id)).length;
            const isActive = selectedGroup === g.id;
            return (
              <button
                key={g.id}
                onClick={() => { setSelectedGroup(g.id); setSearch(''); }}
                className={cn(
                  'flex items-center justify-between w-full px-3 py-1.5 rounded text-xs mb-0.5 transition-colors border-l-2',
                  isActive
                    ? 'border-purple-500 bg-purple-900/30 text-slate-200'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                )}
              >
                <span className="flex items-center gap-1.5 truncate">
                  <span>{g.icon}</span>
                  <span className="truncate">{g.name}</span>
                </span>
                <span className="text-slate-500 ml-1 flex-shrink-0">
                  {learned}/{items.length}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 p-5">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <div>
            <h1 className="text-xl font-black">
              {selectedGroup
                ? `${KANJI_GROUPS.find(g => g.id === selectedGroup)?.icon} ${KANJI_GROUPS.find(g => g.id === selectedGroup)?.name}`
                : '🈳 Kanji N3'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {selectedGroup
                ? KANJI_GROUPS.find(g => g.id === selectedGroup)?.desc
                : 'Học Kanji theo bộ thủ và chủ đề'}
            </p>
          </div>
          <div className="ml-auto relative">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs">🔍</span>
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setSelectedGroup(null); }}
              placeholder="Tìm kanji, nghĩa, âm đọc..."
              className="pl-7 pr-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-purple-500 w-56"
            />
          </div>
        </div>

        {/* Kanji grid */}
        <div className="grid gap-1.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))' }}>
          {displayList.map(item => {
            const learned = learnedItems.includes(item.id);
            return (
              <button
                key={item.id}
                onClick={() => setSelectedKanji(item)}
                className={cn(
                  'relative bg-slate-800 border rounded-lg py-2 px-1 text-center hover:border-purple-500 hover:scale-105 transition-all',
                  learned ? 'border-green-600 bg-green-950/30' : 'border-slate-700'
                )}
              >
                <span className="absolute top-0.5 right-1 text-[10px] text-slate-600">{item.st}</span>
                <div className="text-[28px] font-bold leading-none mb-0.5" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
                  {item.k}
                </div>
                <div className="text-[9px] text-blue-400 leading-none" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
                  {item.on}
                </div>
                <div className="text-[9px] text-slate-500 truncate px-0.5 mt-0.5 leading-none">
                  {item.vi.split(',')[0]}
                </div>
              </button>
            );
          })}
        </div>

        {displayList.length === 0 && (
          <div className="text-center py-16 text-slate-500">
            <p className="text-4xl mb-3">🔍</p>
            <p>Không tìm thấy kanji nào cho "{search}"</p>
          </div>
        )}
      </main>

      {/* Detail panel */}
      {selectedKanji && (
        <KanjiDetailPanel
          item={selectedKanji}
          learned={learnedItems.includes(selectedKanji.id)}
          onToggleLearned={() => toggleLearned(selectedKanji.id)}
          onClose={() => setSelectedKanji(null)}
          onPrev={() => {
            const idx = displayList.findIndex(k => k.id === selectedKanji.id);
            if (idx > 0) setSelectedKanji(displayList[idx - 1]);
          }}
          onNext={() => {
            const idx = displayList.findIndex(k => k.id === selectedKanji.id);
            if (idx < displayList.length - 1) setSelectedKanji(displayList[idx + 1]);
          }}
          hasPrev={displayList.findIndex(k => k.id === selectedKanji.id) > 0}
          hasNext={displayList.findIndex(k => k.id === selectedKanji.id) < displayList.length - 1}
        />
      )}
    </div>
  );
}

interface DetailPanelProps {
  item: (typeof KANJI_LIST)[0];
  learned: boolean;
  onToggleLearned: () => void;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
}

function KanjiDetailPanel({ item, learned, onToggleLearned, onClose, onPrev, onNext, hasPrev, hasNext }: DetailPanelProps) {
  return (
    <aside className="w-1/3 flex-shrink-0 bg-slate-800 border-l border-slate-700 overflow-y-auto sticky top-[112px] h-[calc(100vh-112px)] p-4">
      {/* Nav */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex gap-1">
          <button
            onClick={onPrev}
            disabled={!hasPrev}
            className="px-2 py-1 text-xs bg-slate-700 text-slate-300 rounded disabled:opacity-30 hover:bg-slate-600"
          >
            ← Trước
          </button>
          <button
            onClick={onNext}
            disabled={!hasNext}
            className="px-2 py-1 text-xs bg-slate-700 text-slate-300 rounded disabled:opacity-30 hover:bg-slate-600"
          >
            Sau →
          </button>
        </div>
        <button onClick={onClose} className="text-slate-500 hover:text-slate-300 text-lg leading-none">✕</button>
      </div>

      {/* Main kanji */}
      <div className="text-center mb-4">
        <div
          className="text-8xl font-black leading-none mb-2"
          style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
        >
          {item.k}
        </div>
        <div className="text-lg font-bold text-slate-200 mb-2">{item.vi}</div>
        <div className="flex gap-1.5 justify-center flex-wrap mb-2">
          <span className="px-2 py-0.5 rounded text-xs border border-yellow-600 text-yellow-400">
            🔑 {item.rad} {item.rn}
          </span>
          <span className="px-2 py-0.5 rounded text-xs border border-blue-600 text-blue-400">
            {item.st} nét
          </span>
        </div>
        <div className="flex gap-1.5 justify-center flex-wrap">
          {item.on && (
            <span className="px-2 py-0.5 rounded text-xs bg-orange-900/30 text-orange-300 border border-orange-700" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
              音 {item.on}
            </span>
          )}
          {item.kun && (
            <span className="px-2 py-0.5 rounded text-xs bg-green-900/30 text-green-300 border border-green-700" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
              訓 {item.kun}
            </span>
          )}
        </div>
      </div>

      {/* Mnemonic tip */}
      {item.tip && (
        <div className="bg-purple-950/40 border-l-2 border-purple-500 px-3 py-2 rounded-r-lg mb-4 text-xs text-purple-200 italic">
          💡 {item.tip}
        </div>
      )}

      {/* Example words */}
      <p className="text-xs uppercase tracking-widest text-slate-500 font-bold mb-2">Từ vựng</p>
      <div className="grid grid-cols-1 gap-2 mb-4">
        {item.w.map((word, i) => (
          <div key={i} className="bg-slate-700/50 rounded-lg px-3 py-2">
            <div className="font-bold text-xl" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>{word.word}</div>
            <div className="text-xl text-blue-400" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>{word.reading}</div>
            <div className="text-xl text-slate-400 mt-0.5">{word.meaning}</div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={onToggleLearned}
          className={cn(
            'flex-1 py-2 rounded-lg text-sm font-semibold border transition-all',
            learned
              ? 'bg-green-900/30 text-green-400 border-green-600 hover:bg-green-900/50'
              : 'bg-slate-700 text-slate-300 border-slate-600 hover:border-green-600 hover:text-green-400'
          )}
        >
          {learned ? '✓ Đã học' : '+ Đánh dấu học'}
        </button>
      </div>
    </aside>
  );
}
