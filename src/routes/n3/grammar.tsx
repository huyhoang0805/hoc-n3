import { useMemo, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import {
  FOCUS_GRAMMAR,
  FOCUS_GROUPS_WITH_ITEMS,
  FOCUS_GRAMMAR_TOTAL,
  getGrammarByGroup,
  searchFocusGrammar,
  focusKey,
  type FocusGrammar,
} from '@/data/n3focus';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/n3/grammar')({
  component: N3GrammarPage,
});

const JP = { fontFamily: "'Noto Sans JP', sans-serif" } as const;

function GrammarCard({ g }: { g: FocusGrammar }) {
  const [open, setOpen] = useState(false);
  const isLearned = useAppStore(s => s.isLearned);
  const toggleLearned = useAppStore(s => s.toggleLearned);
  const learned = isLearned(focusKey(g.id));

  return (
    <div className={cn('rounded-2xl border transition-colors', learned ? 'border-green-600 bg-green-950/20' : 'border-slate-700 bg-slate-800')}>
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center gap-3 p-4 text-left">
        <div className="min-w-0 flex-1">
          <div className="text-lg font-bold leading-tight" style={JP}>{g.title}</div>
          <div className="text-sm text-slate-300 mt-0.5">{g.meaning_vi}</div>
        </div>
        <span className={cn('shrink-0 text-slate-500 transition-transform', open && 'rotate-180')}>▾</span>
      </button>

      {open && (
        <div className="px-4 pb-4 -mt-1 space-y-3">
          <div className="text-xs text-slate-400">
            <span className="inline-block rounded bg-slate-700/60 px-2 py-0.5 mr-1.5" style={JP}>{g.structure}</span>
          </div>
          <p className="text-sm text-slate-300">{g.explanation_vi}</p>

          <div className="space-y-2">
            {g.examples.map((ex, i) => (
              <div key={i} className="rounded-lg bg-slate-900/60 border border-slate-700/60 px-3 py-2">
                <div className="text-base" style={JP}>{ex.jp}</div>
                <div className="text-xs text-slate-500 italic">{ex.romaji}</div>
                <div className="text-sm text-slate-300 mt-0.5">{ex.vi}</div>
              </div>
            ))}
          </div>

          {g.notes && (
            <div className="text-xs text-purple-200 bg-purple-950/40 border-l-2 border-purple-500 rounded-r px-3 py-2">
              💡 {g.notes}
            </div>
          )}

          <button
            onClick={() => toggleLearned(focusKey(g.id))}
            className={cn('w-full py-1.5 rounded-lg text-xs font-semibold border transition-colors',
              learned ? 'bg-green-900/30 text-green-400 border-green-600 hover:bg-green-900/50'
                : 'bg-slate-700/50 text-slate-300 border-slate-600 hover:border-green-600 hover:text-green-400')}
          >
            {learned ? '✓ Đã học' : '+ Đánh dấu học'}
          </button>
        </div>
      )}
    </div>
  );
}

function N3GrammarPage() {
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState<string | null>(null);
  const learnedItems = useAppStore(s => s.learnedItems);

  const list = useMemo<FocusGrammar[]>(() => {
    if (search.trim()) return searchFocusGrammar(search);
    if (group) return getGrammarByGroup(group);
    return FOCUS_GRAMMAR;
  }, [search, group]);

  const totalLearned = FOCUS_GRAMMAR.filter(g => learnedItems.includes(focusKey(g.id))).length;
  const pct = FOCUS_GRAMMAR_TOTAL > 0 ? Math.round((totalLearned / FOCUS_GRAMMAR_TOTAL) * 100) : 0;

  return (
    <div className="max-w-3xl mx-auto px-4 py-5">
      <div className="flex items-start gap-3 mb-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-black">🎯 Ngữ pháp N3 trọng tâm</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Các mẫu N3 hay gặp trong đề — thể て, tương phản, căn cứ, kính ngữ...</p>
        </div>
        <Link to={'/n3/quiz' as any} className="ml-auto shrink-0 flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-3 py-2 text-sm font-bold text-white hover:-translate-y-0.5 transition-transform">⚡ Quiz</Link>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-xl p-3 mb-4">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-slate-400">Tiến độ học</span>
          <span className="text-slate-300 font-semibold">{totalLearned}/{FOCUS_GRAMMAR_TOTAL} ({pct}%)</span>
        </div>
        <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="relative mb-3">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">🔍</span>
        <input value={search} onChange={e => { setSearch(e.target.value); setGroup(null); }}
          placeholder="Tìm mẫu ngữ pháp, nghĩa..."
          className="w-full pl-9 pr-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-purple-500" />
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-2 mb-3 -mx-4 px-4" style={{ scrollbarWidth: 'none' }}>
        <button onClick={() => { setGroup(null); setSearch(''); }}
          className={cn('shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors',
            !group && !search ? 'bg-purple-600 text-white border-purple-600' : 'border-slate-700 text-slate-400 hover:border-slate-500')}>
          📋 Tất cả {FOCUS_GRAMMAR_TOTAL}
        </button>
        {FOCUS_GROUPS_WITH_ITEMS.map(g => (
          <button key={g.code} onClick={() => { setGroup(g.code); setSearch(''); }}
            className={cn('shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap',
              group === g.code && !search ? 'bg-purple-600 text-white border-purple-600' : 'border-slate-700 text-slate-400 hover:border-slate-500')}>
            <span>{g.icon}</span><span>{g.name}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2.5">
        {list.map(g => <GrammarCard key={g.id} g={g} />)}
      </div>

      {list.length === 0 && (
        <div className="text-center py-16 text-slate-500"><p className="text-4xl mb-3">🔍</p><p>Không tìm thấy mẫu nào cho "{search}"</p></div>
      )}
    </div>
  );
}
