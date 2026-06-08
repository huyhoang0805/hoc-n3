import React, { useState, useMemo } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MINNA_LESSONS, getLessonsByLevel, MINNA_TOTALS } from '@/data/minna';
import { LessonCard } from '@/components/minna/LessonCard';
import { useAppStore } from '@/store/useAppStore';
import { vocabId, lessonId } from '@/data/minna';
import type { MinnaLevel } from '@/data/minna';

type LevelFilter = 'all' | 'N5' | 'N4';

export const Route = createFileRoute('/minna/' as any)({
  component: MinnaPage,
});

function MinnaPage() {
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all');
  const [search, setSearch] = useState('');
  const learnedItems = useAppStore(s => s.learnedItems);

  const lessons = useMemo(() => {
    let list = levelFilter === 'all'
      ? MINNA_LESSONS
      : getLessonsByLevel(levelFilter as MinnaLevel);
    const q = search.toLowerCase().trim();
    if (q) {
      list = list.filter(l => {
        if (String(l.lesson).includes(q)) return true;
        return l.vocab.some(v =>
          v.kana.includes(q) ||
          (v.kanji && v.kanji.includes(q)) ||
          v.meaning_vi.toLowerCase().includes(q) ||
          v.meaning_en.toLowerCase().includes(q)
        );
      });
    }
    return list;
  }, [levelFilter, search]);

  // Overall progress stats
  let totalVocab = 0;
  let totalLearned = 0;
  let completedLessons = 0;
  MINNA_LESSONS.forEach(l => {
    totalVocab += l.vocab_count;
    l.vocab.forEach((_, i) => {
      if (learnedItems.includes(vocabId(l.lesson, i))) totalLearned++;
    });
    if (learnedItems.includes(lessonId(l.lesson))) completedLessons++;
  });
  const pct = totalVocab ? Math.round((totalLearned / totalVocab) * 100) : 0;

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white mb-1">📚 Minna no Nihongo — 50 bài</h1>
        <p className="text-slate-400 text-sm">
          Giáo trình sơ cấp chuẩn — Quyển I (N5, bài 1-25) + Quyển II (N4, bài 26-50).
          {' '}{MINNA_TOTALS.vocab} từ vựng + {MINNA_TOTALS.grammar} mẫu ngữ pháp.
        </p>
      </div>

      {/* Overall progress */}
      <div className="rounded-xl border border-purple-700/50 bg-purple-900/10 p-4 mb-6">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-2">
          <div>
            <p className="text-sm text-slate-400">Tiến độ tổng</p>
            <p className="text-xl font-bold text-purple-300">{totalLearned}/{totalVocab} từ ({pct}%)</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-slate-400">Bài hoàn thành</p>
            <p className="text-xl font-bold text-emerald-400">{completedLessons}/50</p>
          </div>
        </div>
        <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
          <div className="h-full bg-purple-500 transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap mb-5">
        <div className="flex gap-1">
          {([
            { val: 'all', label: 'Tất cả' },
            { val: 'N5', label: 'N5 (Quyển I)' },
            { val: 'N4', label: 'N4 (Quyển II)' },
          ] as { val: LevelFilter; label: string }[]).map(opt => (
            <button
              key={opt.val}
              onClick={() => setLevelFilter(opt.val)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                levelFilter === opt.val
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <Link
          to={'/minna/kanji' as any}
          className="px-3 py-1.5 rounded-lg text-sm font-medium bg-amber-700 text-white hover:bg-amber-600 transition-colors flex items-center gap-1"
        >
          🈳 Học Kanji theo bài
        </Link>
        <div className="relative ml-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Tìm bài, kana, kanji, nghĩa..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 pr-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:border-purple-500 focus:outline-none w-64"
          />
        </div>
      </div>

      {/* Lesson grid */}
      {lessons.length === 0 ? (
        <div className="text-center py-12 text-slate-500">
          <p className="text-4xl mb-3">🔍</p>
          <p>Không tìm thấy bài nào.</p>
        </div>
      ) : (
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {lessons.map(l => (
            <LessonCard key={l.lesson} lesson={l} />
          ))}
        </div>
      )}
    </main>
  );
}
