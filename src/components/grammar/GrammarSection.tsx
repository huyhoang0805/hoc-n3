import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { GrammarCard } from './GrammarCard';
import { useAppStore } from '@/store/useAppStore';
import type { GrammarSection as GrammarSectionType } from '@/data/grammar';

interface GrammarSectionProps {
  section: GrammarSectionType;
  color: string;
  levelBadgeVariant: 'green' | 'blue' | 'red';
  searchQuery?: string;
  defaultOpen?: boolean;
}

export function GrammarSection({
  section,
  color,
  levelBadgeVariant,
  searchQuery = '',
  defaultOpen = true,
}: GrammarSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const learnedItems = useAppStore(s => s.learnedItems);
  const learned = section.items.filter(i => learnedItems.includes(i.id)).length;

  const colorText: Record<string, string> = {
    green: 'text-green-400',
    blue: 'text-blue-400',
    red: 'text-rose-400',
  };

  // Filter items by search query
  const q = searchQuery.toLowerCase().trim();
  const filteredItems = q
    ? section.items.filter(item =>
        item.title.toLowerCase().includes(q) ||
        item.romaji.toLowerCase().includes(q) ||
        item.meaning_vi.toLowerCase().includes(q) ||
        item.explanation_vi.toLowerCase().includes(q) ||
        item.structure.toLowerCase().includes(q)
      )
    : section.items;

  if (filteredItems.length === 0) return null;

  return (
    <div id={section.id} className="mb-6 scroll-mt-32">
      <button
        className="w-full flex items-center gap-3 mb-3 group"
        onClick={() => setOpen(o => !o)}
      >
        <span className={cn('text-base font-bold', colorText[color] || colorText.green)}>
          {section.icon} {section.title}
        </span>
        <span className="text-xs text-slate-500">
          {learned}/{section.items.length}
        </span>
        <div className="flex-1 h-px bg-slate-700 group-hover:bg-slate-600 transition-colors" />
        {open ? (
          <ChevronDown className="h-4 w-4 text-slate-500" />
        ) : (
          <ChevronRight className="h-4 w-4 text-slate-500" />
        )}
      </button>

      {open && (
        <div className="space-y-3">
          {filteredItems.map(item => (
            <GrammarCard
              key={item.id}
              item={item}
              color={color}
              levelBadgeVariant={levelBadgeVariant}
              searchQuery={searchQuery}
            />
          ))}
        </div>
      )}
    </div>
  );
}
