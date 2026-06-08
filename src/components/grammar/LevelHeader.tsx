import React from 'react';
import { Progress } from '@/components/ui/progress';
import { getItemsByLevel } from '@/data/grammar';
import { useAppStore } from '@/store/useAppStore';
import type { Level } from '@/data/grammar';

interface LevelHeaderProps {
  level: Level;
  label: string;
  badge: string;
  color: string;
  desc: string;
}

const colorClasses: Record<string, { text: string; indicator: string; border: string }> = {
  green: { text: 'text-green-400', indicator: 'bg-green-500', border: 'border-green-800' },
  blue: { text: 'text-blue-400', indicator: 'bg-blue-500', border: 'border-blue-800' },
  red: { text: 'text-rose-400', indicator: 'bg-rose-500', border: 'border-rose-800' },
};

export function LevelHeader({ level, label, badge, color, desc }: LevelHeaderProps) {
  const learnedItems = useAppStore(s => s.learnedItems);
  const items = getItemsByLevel(level);
  const learned = items.filter(i => learnedItems.includes(i.id)).length;
  const pct = items.length > 0 ? Math.round((learned / items.length) * 100) : 0;
  const cls = colorClasses[color] || colorClasses.green;

  return (
    <div className={`rounded-xl border ${cls.border} bg-slate-800/50 p-5 mb-6`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <span className="text-3xl">{badge}</span>
            <h1 className={`text-2xl font-bold ${cls.text}`}>{label}</h1>
          </div>
          <p className="text-sm text-slate-400 max-w-lg">{desc}</p>
        </div>
        <div className="text-right shrink-0">
          <p className={`text-2xl font-bold ${cls.text}`}>{pct}%</p>
          <p className="text-xs text-slate-500">{learned}/{items.length} mục</p>
        </div>
      </div>
      <div className="mt-4">
        <Progress value={pct} indicatorClassName={cls.indicator} />
      </div>
    </div>
  );
}
