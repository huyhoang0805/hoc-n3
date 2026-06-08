import React, { useState } from 'react';
import { Play, Trash2, Clock, BarChart3, BookOpen, Award } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAppStore } from '@/store/useAppStore';
import { getReadingStats } from '@/data/reading';
import type { PassageType, ReadingMode, ReadingSessionConfig } from '@/data/reading';
import { cn } from '@/lib/utils';

interface ReadingSetupProps {
  onStart: (config: ReadingSessionConfig) => void;
}

const TYPE_INFO: Record<PassageType, { label: string; desc: string; icon: string }> = {
  short: { label: 'Short 短文', desc: '~150 chữ, 1 câu hỏi', icon: '📄' },
  medium: { label: 'Medium 中文', desc: '~350 chữ, 2-3 câu', icon: '📃' },
  long: { label: 'Long 長文', desc: '~550 chữ, 3-4 câu', icon: '📜' },
  info: { label: 'Info 情報検索', desc: 'Bảng / lịch / quảng cáo', icon: '📋' },
};

export function ReadingSetup({ onStart }: ReadingSetupProps) {
  const [mode, setMode] = useState<ReadingMode>('study');
  const [types, setTypes] = useState<PassageType[]>(['short', 'medium', 'long', 'info']);
  const [count, setCount] = useState(3);
  const [withTimer, setWithTimer] = useState(false);
  const { readingHistory, clearReadingHistory } = useAppStore();
  const stats = getReadingStats();

  const toggleType = (t: PassageType) => {
    setTypes(prev =>
      prev.includes(t) ? (prev.length > 1 ? prev.filter(x => x !== t) : prev) : [...prev, t]
    );
  };

  const totalAvailable = types.reduce((sum, t) => sum + stats[t], 0);

  const formatDuration = (ms: number) => {
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    return m > 0 ? `${m}m ${s % 60}s` : `${s}s`;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-purple-400" />
            Thiết lập phiên đọc hiểu N3
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Mode */}
          <div>
            <p className="text-sm font-semibold text-slate-400 mb-3">Chế độ</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setMode('study')}
                className={cn(
                  'rounded-xl border-2 p-4 text-left transition-all',
                  mode === 'study'
                    ? 'border-blue-500 bg-blue-900/30'
                    : 'border-slate-600 hover:border-slate-500'
                )}
              >
                <div className="flex items-center gap-2 mb-1">
                  <BookOpen className="h-5 w-5 text-blue-400" />
                  <span className="font-bold text-white">Học</span>
                </div>
                <p className="text-xs text-slate-400">Có furigana, feedback từng câu</p>
              </button>
              <button
                onClick={() => setMode('mock')}
                className={cn(
                  'rounded-xl border-2 p-4 text-left transition-all',
                  mode === 'mock'
                    ? 'border-rose-500 bg-rose-900/30'
                    : 'border-slate-600 hover:border-slate-500'
                )}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Award className="h-5 w-5 text-rose-400" />
                  <span className="font-bold text-white">Thi mock</span>
                </div>
                <p className="text-xs text-slate-400">Không furigana, submit cuối mới biết kết quả</p>
              </button>
            </div>
            {mode === 'mock' && (
              <label className="flex items-center gap-2 mt-3 text-sm text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={withTimer}
                  onChange={e => setWithTimer(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-800 text-purple-500 focus:ring-purple-500"
                />
                <Clock className="h-4 w-4 text-slate-400" />
                Bật giờ (70 phút như thi thật)
              </label>
            )}
          </div>

          {/* Types */}
          <div>
            <p className="text-sm font-semibold text-slate-400 mb-3">Loại bài</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(Object.entries(TYPE_INFO) as [PassageType, typeof TYPE_INFO[PassageType]][]).map(([t, info]) => (
                <button
                  key={t}
                  onClick={() => toggleType(t)}
                  className={cn(
                    'rounded-xl border-2 p-3 text-left transition-all',
                    types.includes(t)
                      ? 'border-purple-500 bg-purple-900/30'
                      : 'border-slate-600 hover:border-slate-500'
                  )}
                >
                  <p className="text-sm font-semibold text-white">{info.icon} {info.label}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{info.desc}</p>
                  <p className="text-xs text-slate-500 mt-1">{stats[t]} bài</p>
                </button>
              ))}
            </div>
          </div>

          {/* Count */}
          <div>
            <p className="text-sm font-semibold text-slate-400 mb-3">
              Số bài <span className="text-slate-600 font-normal">(có {totalAvailable} bài phù hợp)</span>
            </p>
            <div className="flex gap-2 flex-wrap">
              {[1, 2, 3, 5].map(n => (
                <button
                  key={n}
                  onClick={() => setCount(n)}
                  disabled={n > totalAvailable}
                  className={cn(
                    'w-16 h-10 rounded-lg border-2 text-sm font-semibold transition-all',
                    count === n
                      ? 'border-purple-500 text-purple-400 bg-purple-900/30'
                      : 'border-slate-600 text-slate-400 hover:border-slate-500',
                    n > totalAvailable && 'opacity-30 cursor-not-allowed'
                  )}
                >
                  {n}
                </button>
              ))}
              <button
                onClick={() => setCount(totalAvailable)}
                className={cn(
                  'px-3 h-10 rounded-lg border-2 text-sm font-semibold transition-all',
                  count >= totalAvailable && totalAvailable > 0
                    ? 'border-purple-500 text-purple-400 bg-purple-900/30'
                    : 'border-slate-600 text-slate-400 hover:border-slate-500'
                )}
              >
                Tất cả ({totalAvailable})
              </button>
            </div>
          </div>

          <Button
            size="lg"
            className="w-full"
            onClick={() => onStart({ mode, types, count: Math.min(count, totalAvailable), withTimer })}
            disabled={types.length === 0 || totalAvailable === 0}
          >
            <Play className="h-5 w-5" />
            Bắt đầu {Math.min(count, totalAvailable)} bài
          </Button>
        </CardContent>
      </Card>

      {/* History */}
      {readingHistory.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-4 w-4 text-slate-400" />
              Lịch sử đọc hiểu
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={clearReadingHistory} className="text-rose-400 hover:text-rose-300">
              <Trash2 className="h-4 w-4" />
              Xóa
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {readingHistory.slice(0, 5).map(r => {
                const pct = Math.round((r.correct / r.total) * 100);
                return (
                  <div key={r.id} className="flex items-center gap-3 rounded-lg bg-slate-900/50 p-3">
                    <div className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-full text-lg font-bold shrink-0',
                      pct >= 80 ? 'bg-green-900/50 text-green-400' :
                      pct >= 60 ? 'bg-yellow-900/50 text-yellow-400' :
                      'bg-red-900/50 text-red-400'
                    )}>
                      {pct}%
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-slate-200">
                          {r.correct}/{r.total} đúng
                        </span>
                        <span className={cn(
                          'text-xs px-2 py-0.5 rounded',
                          r.mode === 'mock' ? 'bg-rose-900/50 text-rose-300' : 'bg-blue-900/50 text-blue-300'
                        )}>
                          {r.mode === 'mock' ? '🎯 Thi' : '📖 Học'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {formatDuration(r.duration)} · {r.passageIds.length} bài · {new Date(r.date).toLocaleDateString('vi-VN')}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
