import React, { useState } from 'react';
import { Eye, EyeOff, Languages, Link2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import { getGrammarById } from '@/data/grammar';
import { InfoRenderer } from './InfoRenderer';
import type { ReadingPassage } from '@/data/reading';

interface PassageViewProps {
  passage: ReadingPassage;
  forceFuriganaOff?: boolean;
}

function FuriganaTextRenderer({ text, hints, show }: { text: string; hints: Record<string, string>; show: boolean }) {
  if (!show || Object.keys(hints).length === 0) {
    return <>{text}</>;
  }

  // Sort hints by length DESC to handle overlapping kanji compounds
  const sorted = Object.entries(hints).sort((a, b) => b[0].length - a[0].length);
  const sortedKeys = sorted.map(([k]) => k);

  // Tokenise the text into segments: matched (with reading) or plain
  type Segment = { text: string; reading?: string };
  const segments: Segment[] = [];

  let i = 0;
  while (i < text.length) {
    let matched = false;
    for (const key of sortedKeys) {
      if (text.startsWith(key, i)) {
        segments.push({ text: key, reading: hints[key] });
        i += key.length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      // Accumulate non-matching characters into one segment
      const last = segments[segments.length - 1];
      if (last && last.reading === undefined) {
        last.text += text[i];
      } else {
        segments.push({ text: text[i] });
      }
      i++;
    }
  }

  return (
    <>
      {segments.map((seg, idx) =>
        seg.reading ? (
          <ruby key={idx}>
            {seg.text}
            <rt className="text-[0.6em] text-slate-400 font-normal">{seg.reading}</rt>
          </ruby>
        ) : (
          <span key={idx}>{seg.text}</span>
        )
      )}
    </>
  );
}

const TYPE_META: Record<string, { label: string; icon: string; color: string }> = {
  short: { label: 'Short — 短文', icon: '📄', color: 'bg-green-900/40 text-green-400 border-green-700' },
  medium: { label: 'Medium — 中文', icon: '📃', color: 'bg-blue-900/40 text-blue-400 border-blue-700' },
  long: { label: 'Long — 長文', icon: '📜', color: 'bg-purple-900/40 text-purple-400 border-purple-700' },
  info: { label: 'Info — 情報検索', icon: '📋', color: 'bg-orange-900/40 text-orange-400 border-orange-700' },
};

export function PassageView({ passage, forceFuriganaOff }: PassageViewProps) {
  const showFuriganaGlobal = useAppStore(s => s.showFurigana);
  const showFurigana = forceFuriganaOff ? false : showFuriganaGlobal;
  const [showTranslation, setShowTranslation] = useState(false);

  const typeMeta = TYPE_META[passage.type] || TYPE_META.short;
  const relatedGrammar = passage.grammar_refs
    .map(id => getGrammarById(id))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  const scrollToGrammar = (grammarId: string) => {
    const url = `/grammar/${grammarId.split('-')[0]}#${grammarId}`;
    window.open(url, '_blank');
  };

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-800/50 overflow-hidden">
      {/* Header */}
      <div className="border-b border-slate-700 bg-slate-900/40 px-5 py-3 flex items-center gap-3 flex-wrap">
        <span className={cn('px-2.5 py-1 rounded text-xs font-semibold border', typeMeta.color)}>
          {typeMeta.icon} {typeMeta.label}
        </span>
        <h2 className="text-base font-bold text-white" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
          {passage.title}
        </h2>
        <span className="text-xs text-slate-500 ml-auto">難易度 {'★'.repeat(passage.difficulty)}</span>
      </div>

      {/* Body */}
      <div className="p-5 space-y-4">
        {passage.type === 'info' && passage.structured ? (
          <InfoRenderer structured={passage.structured} hints={passage.furigana_hints} showFurigana={showFurigana} />
        ) : (
          <div
            className="text-base text-slate-100 leading-loose whitespace-pre-line"
            style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
          >
            <FuriganaTextRenderer text={passage.text} hints={passage.furigana_hints} show={showFurigana} />
          </div>
        )}

        {/* Translation toggle */}
        <div className="pt-2 border-t border-slate-700/50">
          <button
            onClick={() => setShowTranslation(s => !s)}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors"
          >
            {showTranslation ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <Languages className="h-3.5 w-3.5" />
            {showTranslation ? 'Ẩn bản dịch' : 'Hiển thị bản dịch tiếng Việt'}
          </button>
          {showTranslation && (
            <div className="mt-3 p-3 rounded-lg bg-slate-900/60 border border-slate-700 text-sm text-slate-300 leading-relaxed whitespace-pre-line">
              {passage.translation_vi}
            </div>
          )}
        </div>

        {/* Grammar refs tag list */}
        {relatedGrammar.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <Link2 className="h-3 w-3" /> Ngữ pháp xuất hiện:
            </span>
            {relatedGrammar.map(item => (
              <button
                key={item.id}
                onClick={() => scrollToGrammar(item.id)}
                title={item.meaning_vi}
                className="text-xs px-2 py-1 rounded bg-purple-900/30 text-purple-300 border border-purple-700/50 hover:bg-purple-900/50 transition-colors"
                style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
              >
                {item.title}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
