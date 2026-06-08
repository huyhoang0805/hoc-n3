import React, { useState } from 'react';
import { CheckCircle2, Circle, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import { vocabId } from '@/data/minna';
import type { MinnaVocab } from '@/data/minna';

interface VocabTableProps {
  lesson: number;
  vocab: MinnaVocab[];
}

export function VocabTable({ lesson, vocab }: VocabTableProps) {
  const learnedItems = useAppStore(s => s.learnedItems);
  const toggleLearned = useAppStore(s => s.toggleLearned);
  const [filter, setFilter] = useState('');
  const [showOnly, setShowOnly] = useState<'all' | 'learned' | 'unlearned'>('all');

  const learnedCount = vocab.filter((_, i) => learnedItems.includes(vocabId(lesson, i))).length;

  const q = filter.toLowerCase().trim();
  const filtered = vocab
    .map((v, i) => ({ v, i }))
    .filter(({ v, i }) => {
      const id = vocabId(lesson, i);
      const isLearned = learnedItems.includes(id);
      if (showOnly === 'learned' && !isLearned) return false;
      if (showOnly === 'unlearned' && isLearned) return false;
      if (!q) return true;
      return (
        v.kana.includes(q) ||
        (v.kanji && v.kanji.includes(q)) ||
        v.meaning_vi.toLowerCase().includes(q) ||
        v.meaning_en.toLowerCase().includes(q) ||
        v.romaji.toLowerCase().includes(q)
      );
    });

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-800/50 overflow-hidden">
      {/* Toolbar */}
      <div className="px-4 py-3 border-b border-slate-700 bg-slate-900/40 flex items-center gap-3 flex-wrap">
        <h2 className="text-base font-bold text-white">
          📝 Từ vựng
          <span className="text-xs text-slate-500 font-normal ml-2">
            ({learnedCount}/{vocab.length} thuộc)
          </span>
        </h2>
        <div className="relative ml-auto">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
          <input
            type="text"
            placeholder="Lọc từ..."
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="pl-7 pr-2 py-1 bg-slate-800 border border-slate-700 rounded text-xs text-slate-200 placeholder-slate-500 focus:border-purple-500 focus:outline-none w-32"
          />
        </div>
        <div className="flex gap-1 text-xs">
          {(['all', 'unlearned', 'learned'] as const).map(opt => (
            <button
              key={opt}
              onClick={() => setShowOnly(opt)}
              className={cn(
                'px-2 py-1 rounded',
                showOnly === opt
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
              )}
            >
              {opt === 'all' ? 'Tất cả' : opt === 'unlearned' ? 'Chưa thuộc' : 'Đã thuộc'}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-slate-900/95 backdrop-blur">
            <tr className="text-left text-xs uppercase text-slate-500">
              <th className="px-3 py-2 w-8"></th>
              <th className="px-3 py-2 w-12">#</th>
              <th className="px-3 py-2">Kana</th>
              <th className="px-3 py-2">Kanji</th>
              <th className="px-3 py-2">Romaji</th>
              <th className="px-3 py-2">Nghĩa</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(({ v, i }) => {
              const id = vocabId(lesson, i);
              const learned = learnedItems.includes(id);
              return (
                <tr
                  key={i}
                  className={cn(
                    'border-t border-slate-700/50 hover:bg-slate-700/30 transition-colors',
                    learned && 'bg-emerald-900/10'
                  )}
                >
                  <td className="px-3 py-2 text-center">
                    <button
                      onClick={() => toggleLearned(id)}
                      className={cn(
                        'p-1 rounded transition-colors',
                        learned
                          ? 'text-emerald-400 hover:text-emerald-300'
                          : 'text-slate-500 hover:text-slate-300'
                      )}
                      title={learned ? 'Đã thuộc' : 'Đánh dấu đã thuộc'}
                    >
                      {learned ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                    </button>
                  </td>
                  <td className="px-3 py-2 text-slate-500 text-xs">{i + 1}</td>
                  <td className="px-3 py-2 text-slate-200" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
                    {v.kana}
                  </td>
                  <td className="px-3 py-2 text-purple-300" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
                    {v.kanji || '—'}
                  </td>
                  <td className="px-3 py-2 text-slate-500 text-xs italic">{v.romaji}</td>
                  <td className="px-3 py-2 text-slate-300">
                    {v.meaning_vi || <span className="text-slate-500 italic">{v.meaning_en}</span>}
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center text-slate-500 py-8">
                  Không tìm thấy từ nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
