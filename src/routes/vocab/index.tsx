import { useMemo, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import {
  COMPOUND_WORDS,
  COMPOUND_TOPICS,
  COMPOUND_TOTAL,
  getWordsByTopic,
  searchCompounds,
  getTopicStats,
  compoundKey,
  topicByCode,
  type CompoundWord,
} from '@/data/compounds';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/vocab/')({
  component: VocabHome,
});

const JP = { fontFamily: "'Noto Sans JP', sans-serif" } as const;

function VocabHome() {
  const [search, setSearch] = useState('');
  const [topic, setTopic] = useState<string | null>(null);
  const learnedItems = useAppStore(s => s.learnedItems);
  const toggleLearned = useAppStore(s => s.toggleLearned);
  const isLearned = useAppStore(s => s.isLearned);

  const list = useMemo<CompoundWord[]>(() => {
    if (search.trim()) return searchCompounds(search);
    if (topic) return getWordsByTopic(topic);
    return COMPOUND_WORDS;
  }, [search, topic]);

  const stats = useMemo(() => getTopicStats(learnedItems), [learnedItems]);
  const totalLearned = COMPOUND_WORDS.filter(w => learnedItems.includes(compoundKey(w.id))).length;
  const pct = COMPOUND_TOTAL > 0 ? Math.round((totalLearned / COMPOUND_TOTAL) * 100) : 0;

  return (
    <div className="max-w-5xl mx-auto px-4 py-5">
      {/* Header */}
      <div className="flex items-start gap-3 mb-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-black flex items-center gap-2">
            🈴 Từ ghép N3 <span className="text-slate-500 font-bold" style={JP}>熟語</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Từ ghép Kanji hay gặp trong đề thi — kèm âm Hán Việt giúp nhớ nhanh.
          </p>
        </div>
        <Link
          to={'/vocab/quiz' as any}
          className="ml-auto shrink-0 flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-3 py-2 text-sm font-bold text-white hover:-translate-y-0.5 transition-transform"
        >
          ⚡ <span className="hidden xs:inline sm:inline">Quiz</span>
        </Link>
      </div>

      {/* Progress */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-3 mb-4">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-slate-400">Tiến độ học</span>
          <span className="text-slate-300 font-semibold">
            {totalLearned}/{COMPOUND_TOTAL} ({pct}%)
          </span>
        </div>
        <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-3">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">🔍</span>
        <input
          value={search}
          onChange={e => { setSearch(e.target.value); setTopic(null); }}
          placeholder="Tìm từ, cách đọc, Hán Việt, nghĩa..."
          className="w-full pl-9 pr-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-purple-500"
        />
      </div>

      {/* Topic chips — horizontal scroll on mobile */}
      <div className="flex gap-1.5 overflow-x-auto pb-2 mb-3 -mx-4 px-4" style={{ scrollbarWidth: 'none' }}>
        <button
          onClick={() => { setTopic(null); setSearch(''); }}
          className={cn(
            'shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors',
            !topic && !search ? 'bg-purple-600 text-white border-purple-600' : 'border-slate-700 text-slate-400 hover:border-slate-500'
          )}
        >
          📋 Tất cả <span className="opacity-70">{COMPOUND_TOTAL}</span>
        </button>
        {COMPOUND_TOPICS.map(t => {
          const st = stats.get(t.code);
          const active = topic === t.code && !search;
          return (
            <button
              key={t.code}
              onClick={() => { setTopic(t.code); setSearch(''); }}
              className={cn(
                'shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors',
                active ? 'bg-purple-600 text-white border-purple-600' : 'border-slate-700 text-slate-400 hover:border-slate-500'
              )}
            >
              <span>{t.icon}</span>
              <span className="whitespace-nowrap">{t.name}</span>
              <span className="opacity-70">{st?.learned}/{st?.total}</span>
            </button>
          );
        })}
      </div>

      {/* Word grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {list.map(w => {
          const learned = isLearned(compoundKey(w.id));
          const tp = topicByCode.get(w.topic);
          return (
            <div
              key={w.id}
              className={cn(
                'rounded-2xl border p-4 transition-colors',
                learned ? 'border-green-600 bg-green-950/20' : 'border-slate-700 bg-slate-800'
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-3xl font-bold leading-tight" style={JP}>{w.word}</div>
                  <div className="text-base text-blue-400 mt-0.5" style={JP}>{w.reading}</div>
                </div>
                {tp && (
                  <span className="shrink-0 text-[10px] px-2 py-0.5 rounded-full bg-slate-700/60 text-slate-300">
                    {tp.icon} {tp.name}
                  </span>
                )}
              </div>
              <div className="mt-2 text-xs font-bold uppercase tracking-wide text-amber-400">{w.han_viet}</div>
              <div className="text-sm text-slate-200 mt-0.5">{w.meaning_vi}</div>
              <button
                onClick={() => toggleLearned(compoundKey(w.id))}
                className={cn(
                  'mt-3 w-full py-1.5 rounded-lg text-xs font-semibold border transition-colors',
                  learned
                    ? 'bg-green-900/30 text-green-400 border-green-600 hover:bg-green-900/50'
                    : 'bg-slate-700/50 text-slate-300 border-slate-600 hover:border-green-600 hover:text-green-400'
                )}
              >
                {learned ? '✓ Đã học' : '+ Đánh dấu học'}
              </button>
            </div>
          );
        })}
      </div>

      {list.length === 0 && (
        <div className="text-center py-16 text-slate-500">
          <p className="text-4xl mb-3">🔍</p>
          <p>Không tìm thấy từ nào cho "{search}"</p>
        </div>
      )}
    </div>
  );
}
