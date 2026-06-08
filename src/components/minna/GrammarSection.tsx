import React, { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronDown, ChevronRight, BookOpen, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';
import { GRAMMAR_ITEMS } from '@/data/grammar';
import { levelToUrl } from '@/types';
import type { MinnaGrammar } from '@/data/minna';

interface GrammarSectionProps {
  grammar: MinnaGrammar[];
}

function findRelatedGrammarItem(title: string) {
  // Normalize title: extract significant Japanese chars
  const normalized = title.replace(/[\s（）()0-9.,。、:：~〜～]/g, '').toLowerCase();
  // Try to find a grammar item whose title contains the same kana/kanji pattern
  for (const item of GRAMMAR_ITEMS) {
    const itemTitle = item.title.replace(/[\s（）()0-9.,。、:：~〜～]/g, '').toLowerCase();
    if (!itemTitle) continue;
    if (normalized.includes(itemTitle) || itemTitle.includes(normalized.slice(0, 4))) {
      return item;
    }
  }
  return null;
}

export function GrammarSection({ grammar }: GrammarSectionProps) {
  if (grammar.length === 0) {
    return (
      <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-6 text-center text-slate-500 text-sm">
        Bài này chưa có ngữ pháp được scrape từ nguồn.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-800/50 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-700 bg-slate-900/40">
        <h2 className="text-base font-bold text-white">
          📖 Ngữ pháp <span className="text-xs text-slate-500 font-normal ml-2">({grammar.length} mẫu)</span>
        </h2>
      </div>
      <div className="divide-y divide-slate-700/50">
        {grammar.map((g, i) => (
          <GrammarItem key={i} grammar={g} index={i} />
        ))}
      </div>
    </div>
  );
}

function GrammarItem({ grammar, index }: { grammar: MinnaGrammar; index: number }) {
  const [open, setOpen] = useState(index < 2);
  const related = findRelatedGrammarItem(grammar.title);

  return (
    <div>
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-slate-700/30 transition-colors"
      >
        <div className="mt-0.5">
          {open ? <ChevronDown className="h-4 w-4 text-slate-400" /> : <ChevronRight className="h-4 w-4 text-slate-400" />}
        </div>
        <h3
          className="flex-1 text-sm font-semibold text-purple-300"
          style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
        >
          {index + 1}. {grammar.title}
        </h3>
      </button>

      {open && (
        <div className="px-4 pb-4 pl-11 space-y-3">
          {grammar.body && (
            <div
              className="text-sm text-slate-300 leading-relaxed whitespace-pre-line"
              style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
            >
              {grammar.body}
            </div>
          )}

          {related && (
            <Link
              to={'/grammar/$level' as any}
              params={{ level: levelToUrl(related.level) }}
              hash={related.id}
              target="_blank"
              className="inline-flex items-center gap-1.5 text-xs text-purple-400 hover:text-purple-300 transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Xem chi tiết mẫu trong Grammar: {related.title}</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
