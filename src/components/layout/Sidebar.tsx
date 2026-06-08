import React from 'react';
import { cn } from '@/lib/utils';
import type { GrammarSection } from '@/data/grammar';
import { useAppStore } from '@/store/useAppStore';

interface SidebarProps {
  sections: GrammarSection[];
  activeSection?: string;
  onSectionClick: (sectionId: string) => void;
  color: string;
}

const colorMap: Record<string, string> = {
  green: 'text-green-400 bg-green-900/30 border-green-700',
  blue: 'text-blue-400 bg-blue-900/30 border-blue-700',
  red: 'text-rose-400 bg-rose-900/30 border-rose-700',
};

export function Sidebar({ sections, activeSection, onSectionClick, color }: SidebarProps) {
  const learnedItems = useAppStore(s => s.learnedItems);

  return (
    <aside className="hidden lg:block w-60 shrink-0">
      <div className="sticky top-28 space-y-1 pr-2">
        <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
          Mục lục
        </p>
        {sections.map(section => {
          const learned = section.items.filter(i => learnedItems.includes(i.id)).length;
          const isActive = activeSection === section.id;

          return (
            <button
              key={section.id}
              onClick={() => onSectionClick(section.id)}
              className={cn(
                'w-full text-left px-3 py-2 rounded-lg text-sm transition-all',
                isActive
                  ? `${colorMap[color] || colorMap.green} border`
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              )}
            >
              <div className="font-medium truncate text-xs leading-tight">
                {section.title.replace(/^🔹 /, '')}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {learned}/{section.items.length} đã học
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
