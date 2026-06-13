import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import {
  FOCUS_PARTICLES,
  PARTICLE_PAIRS,
  FOCUS_PARTICLE_TOTAL,
  focusKey,
  type FocusParticle,
} from '@/data/n3focus';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/n3/particles')({
  component: N3ParticlesPage,
});

const JP = { fontFamily: "'Noto Sans JP', sans-serif" } as const;

function ParticleCard({ p }: { p: FocusParticle }) {
  const [open, setOpen] = useState(false);
  const isLearned = useAppStore(s => s.isLearned);
  const toggleLearned = useAppStore(s => s.toggleLearned);
  const learned = isLearned(focusKey(p.id));

  return (
    <div className={cn('rounded-2xl border transition-colors', learned ? 'border-green-600 bg-green-950/20' : 'border-slate-700 bg-slate-800')}>
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center gap-3 p-4 text-left">
        <div className="text-2xl font-bold shrink-0 text-amber-400" style={JP}>{p.title}</div>
        <div className="min-w-0 flex-1">
          <div className="text-sm text-slate-300">{p.meaning_vi}</div>
          <div className="text-xs text-slate-500 italic">{p.romaji}</div>
        </div>
        <span className={cn('shrink-0 text-slate-500 transition-transform', open && 'rotate-180')}>▾</span>
      </button>

      {open && (
        <div className="px-4 pb-4 -mt-1 space-y-3">
          <div className="text-xs text-slate-400">
            <span className="inline-block rounded bg-slate-700/60 px-2 py-0.5" style={JP}>{p.structure}</span>
          </div>
          <p className="text-sm text-slate-300">{p.explanation_vi}</p>
          <div className="space-y-2">
            {p.examples.map((ex, i) => (
              <div key={i} className="rounded-lg bg-slate-900/60 border border-slate-700/60 px-3 py-2">
                <div className="text-base" style={JP}>{ex.jp}</div>
                <div className="text-xs text-slate-500 italic">{ex.romaji}</div>
                <div className="text-sm text-slate-300 mt-0.5">{ex.vi}</div>
              </div>
            ))}
          </div>
          {p.notes && (
            <div className="text-xs text-purple-200 bg-purple-950/40 border-l-2 border-purple-500 rounded-r px-3 py-2">💡 {p.notes}</div>
          )}
          <button
            onClick={() => toggleLearned(focusKey(p.id))}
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

function N3ParticlesPage() {
  const learnedItems = useAppStore(s => s.learnedItems);
  const totalLearned = FOCUS_PARTICLES.filter(p => learnedItems.includes(focusKey(p.id))).length;
  const pct = FOCUS_PARTICLE_TOTAL > 0 ? Math.round((totalLearned / FOCUS_PARTICLE_TOTAL) * 100) : 0;

  return (
    <div className="max-w-3xl mx-auto px-4 py-5">
      <div className="flex items-start gap-3 mb-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-black">🧩 Trợ từ N3 <span className="text-slate-500 font-bold" style={JP}>助詞</span></h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Trợ từ nhấn & các cặp dễ nhầm hay bị test trong đề.</p>
        </div>
        <Link to={'/n3/quiz' as any} className="ml-auto shrink-0 flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-3 py-2 text-sm font-bold text-white hover:-translate-y-0.5 transition-transform">⚡ Điền</Link>
      </div>

      {/* Comparison pairs */}
      <h2 className="text-sm font-bold text-slate-300 mb-2">⚖️ Cặp trợ từ dễ nhầm</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5">
        {PARTICLE_PAIRS.map((pp, i) => (
          <div key={i} className="rounded-xl border border-slate-700 bg-slate-800 p-3">
            <div className="text-base font-bold text-amber-400" style={JP}>{pp.pair}</div>
            <div className="text-sm text-slate-300 mt-1">{pp.key_diff}</div>
            <div className="text-xs text-slate-400 mt-1.5" style={JP}>{pp.example}</div>
          </div>
        ))}
      </div>

      {/* Particles list */}
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-sm font-bold text-slate-300">📍 Trợ từ nhấn (取り立て助詞)</h2>
        <span className="text-xs text-slate-500">{totalLearned}/{FOCUS_PARTICLE_TOTAL} ({pct}%)</span>
      </div>
      <div className="flex flex-col gap-2.5">
        {FOCUS_PARTICLES.map(p => <ParticleCard key={p.id} p={p} />)}
      </div>
    </div>
  );
}
