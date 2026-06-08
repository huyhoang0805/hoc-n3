import React from 'react';
import type { Furigana } from '@/data/grammar';
import { useAppStore } from '@/store/useAppStore';

interface FuriganaTextProps {
  tokens: Furigana[];
  forceShow?: boolean;
  className?: string;
}

export function FuriganaText({ tokens, forceShow, className }: FuriganaTextProps) {
  const showFurigana = useAppStore(s => s.showFurigana);
  const show = forceShow ?? showFurigana;

  return (
    <span className={className} style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
      {tokens.map((token, i) =>
        token.reading && show ? (
          <ruby key={i}>
            {token.text}
            <rt className="text-[0.6em] text-slate-400 font-normal">{token.reading}</rt>
          </ruby>
        ) : (
          <span key={i}>{token.text}</span>
        )
      )}
    </span>
  );
}
