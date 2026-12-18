import React, { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Search, BookOpen, Trophy, Zap } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getTotalCount } from '@/data/grammar';
import { cn } from '@/lib/utils';

interface HeaderProps {
  onSearch?: (query: string) => void;
}

export function Header({ onSearch }: HeaderProps) {
  const [searchValue, setSearchValue] = useState('');
  const learnedItems = useAppStore(s => s.learnedItems);
  const showFurigana = useAppStore(s => s.showFurigana);
  const toggleFurigana = useAppStore(s => s.toggleFurigana);
  const total = getTotalCount();

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchValue(e.target.value);
    onSearch?.(e.target.value);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-canvas/95 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <Link to={'/grammar/$level' as any} params={{ level: 'n5' }} className="flex items-center gap-2 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-purple-600 to-indigo-600 shadow-lg">
              <span className="text-lg font-bold text-white">日</span>
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-bold text-ink leading-tight">日本語文法</p>
              <p className="text-xs text-muted leading-tight">N5 → N3</p>
            </div>
          </Link>

          {/* Search */}
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                type="text"
                placeholder="Tìm kiếm ngữ pháp... (jp/vi)"
                value={searchValue}
                onChange={handleSearch}
                className="w-full rounded-lg border border-line bg-surface pl-10 pr-4 py-2 text-sm text-ink placeholder:text-faint focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          {/* Stats */}
          <div className="hidden sm:flex items-center gap-4 shrink-0">
            <button
              onClick={toggleFurigana}
              title={showFurigana ? 'Tắt furigana' : 'Bật furigana'}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold border transition-colors',
                showFurigana
                  ? 'bg-primary/10 text-primary border-primary/40'
                  : 'bg-surface text-faint border-line hover:border-faint'
              )}
            >
              ふりがな {showFurigana ? 'ON' : 'OFF'}
            </button>
            <div className="flex items-center gap-1.5 text-sm">
              <BookOpen className="h-4 w-4 text-muted" />
              <span className="text-muted">{learnedItems.length}</span>
              <span className="text-faint">/</span>
              <span className="text-faint">{total}</span>
            </div>
            <div className="flex items-center gap-1.5 text-sm">
              <Trophy className="h-4 w-4 text-warn" />
              <span className="text-warn font-semibold">
                {total > 0 ? Math.round((learnedItems.length / total) * 100) : 0}%
              </span>
            </div>
            <Link
              to={'/quiz' as any}
              className="flex items-center gap-1.5 rounded-lg bg-purple-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-purple-700 transition-colors"
            >
              <Zap className="h-4 w-4" />
              <span>Kiểm tra</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
