import React, { useState } from 'react';
import { ChevronDown, ChevronUp, CheckCircle2, Circle, BookOpen, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/store/useAppStore';
import { FuriganaText } from './FuriganaText';
import { RelatedGrammarLinks } from './RelatedGrammarLinks';
import type { GrammarItem } from '@/data/grammar';

interface GrammarCardProps {
  item: GrammarItem;
  color: string;
  levelBadgeVariant: 'green' | 'blue' | 'red';
  searchQuery?: string;
}

const highlight = (text: string, query: string) => {
  if (!query) return text;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-yellow-500/30 text-yellow-300 rounded px-0.5">
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </>
  );
};

export function GrammarCard({ item, color, levelBadgeVariant, searchQuery = '' }: GrammarCardProps) {
  const [open, setOpen] = useState(false);
  const { isLearned, toggleLearned } = useAppStore();
  const learned = isLearned(item.id);

  const colorBorder: Record<string, string> = {
    green: 'border-l-green-500',
    blue: 'border-l-blue-500',
    red: 'border-l-rose-500',
  };

  const colorText: Record<string, string> = {
    green: 'text-green-400',
    blue: 'text-blue-400',
    red: 'text-rose-400',
  };

  return (
    <div
      id={item.id}
      className={cn(
        'rounded-xl border border-slate-700 bg-slate-800 overflow-hidden transition-all duration-200',
        'border-l-4 scroll-mt-32',
        colorBorder[color] || colorBorder.green,
        learned && 'opacity-80',
        'hover:border-slate-600'
      )}
    >
      {/* Header */}
      <div
        className="flex items-center gap-3 p-4 cursor-pointer select-none"
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span
              className={cn('text-lg font-bold', colorText[color] || colorText.green)}
              style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
            >
              {searchQuery ? highlight(item.title, searchQuery) : item.title}
            </span>
            {item.romaji && (
              <span className="text-xs text-slate-500 italic">({item.romaji})</span>
            )}
            <Badge variant={levelBadgeVariant}>
              {searchQuery ? highlight(item.meaning_vi, searchQuery) : item.meaning_vi}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 font-mono truncate">{item.structure}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={e => { e.stopPropagation(); toggleLearned(item.id); }}
            className={cn(
              'flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all',
              learned
                ? 'bg-emerald-900/50 text-emerald-400 border border-emerald-700'
                : 'bg-slate-700 text-slate-400 border border-slate-600 hover:border-slate-500'
            )}
          >
            {learned ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
            {learned ? 'Đã học' : 'Học rồi'}
          </button>
          <button className="text-slate-500 hover:text-slate-300 transition-colors">
            {open ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Body */}
      {open && (
        <div className="border-t border-slate-700/50 p-4 space-y-4 bg-slate-800/30">
          {/* Structure */}
          <div className="rounded-lg bg-slate-900/60 border border-slate-700 p-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Cấu trúc</p>
            <p className="text-sm font-mono text-purple-300">{item.structure}</p>
          </div>

          {/* Explanation */}
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <BookOpen className="h-3.5 w-3.5" /> Giải thích
            </p>
            <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">{item.explanation_vi}</p>
          </div>

          {/* Examples */}
          {item.examples.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Ví dụ</p>
              <div className="space-y-2">
                {item.examples.map((ex, i) => (
                  <div key={i} className="rounded-lg bg-slate-900/40 border border-slate-700/50 p-3">
                    <FuriganaText tokens={ex.furigana} className="text-base text-slate-200 font-medium leading-loose" />
                    <p className="text-sm text-slate-400 mt-1">{ex.vi}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          {item.notes && (
            <div className="rounded-lg bg-amber-900/20 border border-amber-800/50 p-3">
              <p className="text-xs font-semibold text-amber-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5" /> Lưu ý
              </p>
              <p className="text-sm text-amber-200/80 whitespace-pre-line">{item.notes}</p>
            </div>
          )}

          {/* Related */}
          <RelatedGrammarLinks relatedIds={item.related} />
        </div>
      )}
    </div>
  );
}
