import React from 'react';
import { Link2 } from 'lucide-react';
import { getGrammarById } from '@/data/grammar';

interface RelatedGrammarLinksProps {
  relatedIds: string[];
}

export function RelatedGrammarLinks({ relatedIds }: RelatedGrammarLinksProps) {
  if (!relatedIds || relatedIds.length === 0) return null;

  const related = relatedIds
    .map(id => getGrammarById(id))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  if (related.length === 0) return null;

  const handleClick = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      el.classList.add('ring-2', 'ring-purple-500');
      setTimeout(() => el.classList.remove('ring-2', 'ring-purple-500'), 1500);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <span className="text-xs text-slate-500 flex items-center gap-1">
        <Link2 className="h-3 w-3" /> Mẫu liên quan:
      </span>
      {related.map(item => (
        <button
          key={item.id}
          onClick={() => handleClick(item.id)}
          className="text-xs px-2 py-1 rounded bg-purple-900/30 text-purple-300 border border-purple-700/50 hover:bg-purple-900/50 transition-colors"
          style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
        >
          {item.title}
        </button>
      ))}
    </div>
  );
}
