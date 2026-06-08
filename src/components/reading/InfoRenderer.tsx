import React from 'react';
import type { InfoStructured } from '@/data/reading';

interface InfoRendererProps {
  structured: InfoStructured;
  hints: Record<string, string>;
  showFurigana: boolean;
}

function renderWithFurigana(text: string, hints: Record<string, string>, show: boolean): React.ReactNode {
  if (!show || !text) return text;
  const sorted = Object.entries(hints).sort((a, b) => b[0].length - a[0].length);
  const sortedKeys = sorted.map(([k]) => k);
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
      const last = segments[segments.length - 1];
      if (last && last.reading === undefined) {
        last.text += text[i];
      } else {
        segments.push({ text: text[i] });
      }
      i++;
    }
  }
  return segments.map((seg, idx) =>
    seg.reading ? (
      <ruby key={idx}>
        {seg.text}
        <rt className="text-[0.6em] text-slate-400 font-normal">{seg.reading}</rt>
      </ruby>
    ) : (
      <span key={idx}>{seg.text}</span>
    )
  );
}

export function InfoRenderer({ structured, hints, showFurigana }: InfoRendererProps) {
  return (
    <div className="space-y-4" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
      {/* Header */}
      <div className="text-center pb-3 border-b border-slate-700">
        <h3 className="text-lg font-bold text-white">
          {renderWithFurigana(structured.header, hints, showFurigana)}
        </h3>
      </div>

      {/* Key-value sections */}
      {structured.sections && structured.sections.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {structured.sections.map((s, i) => (
            <div key={i} className="rounded-lg bg-slate-900/60 border border-slate-700 p-3">
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">
                {renderWithFurigana(s.label, hints, showFurigana)}
              </p>
              <p className="text-sm text-slate-200 font-semibold">
                {renderWithFurigana(s.value, hints, showFurigana)}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Table */}
      {structured.table && (
        <div className="rounded-lg border border-slate-700 overflow-hidden">
          {structured.table.caption && (
            <p className="bg-slate-900/60 px-3 py-2 text-sm font-semibold text-slate-300 border-b border-slate-700">
              {renderWithFurigana(structured.table.caption, hints, showFurigana)}
            </p>
          )}
          <table className="w-full text-sm">
            <thead className="bg-slate-900/40">
              <tr>
                {structured.table.headers.map((h, i) => (
                  <th key={i} className="px-3 py-2 text-left text-slate-300 font-semibold border-b border-slate-700">
                    {renderWithFurigana(h, hints, showFurigana)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {structured.table.rows.map((row, i) => (
                <tr key={i} className="border-b border-slate-700/50 last:border-0 hover:bg-slate-900/30">
                  {row.map((cell, j) => (
                    <td key={j} className="px-3 py-2 text-slate-200">
                      {renderWithFurigana(cell, hints, showFurigana)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Fees */}
      {structured.fees && structured.fees.length > 0 && (
        <div className="rounded-lg bg-emerald-900/20 border border-emerald-800/50 p-3">
          <p className="text-xs text-emerald-400 uppercase tracking-wider mb-2 font-semibold">料金</p>
          <ul className="space-y-1 text-sm text-slate-200">
            {structured.fees.map((f, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-emerald-500 mt-0.5">•</span>
                <span>{renderWithFurigana(f, hints, showFurigana)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Notes */}
      {structured.notes && structured.notes.length > 0 && (
        <div className="rounded-lg bg-amber-900/20 border border-amber-800/50 p-3">
          <p className="text-xs text-amber-400 uppercase tracking-wider mb-2 font-semibold">注意事項</p>
          <ul className="space-y-1 text-sm text-slate-200">
            {structured.notes.map((n, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-amber-500 mt-0.5">•</span>
                <span>{renderWithFurigana(n, hints, showFurigana)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
