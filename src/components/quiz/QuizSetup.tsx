import React, { useState } from 'react';
import { Play, Trash2, Clock, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/store/useAppStore';
import { getLevelStats, getQuizAvailable } from '@/lib/quiz';
import type { Level, QuizType } from '@/data/grammar';
import { cn } from '@/lib/utils';

interface QuizConfig {
  levels: Level[];
  count: number;
  types: QuizType[];
}

interface QuizSetupProps {
  onStart: (config: QuizConfig) => void;
}

const LEVEL_COLORS: Record<Level, string> = {
  N5: 'border-green-500 text-green-400 bg-green-900/30',
  N4: 'border-blue-500 text-blue-400 bg-blue-900/30',
  N3: 'border-rose-500 text-rose-400 bg-rose-900/30',
};

const TYPE_INFO: Record<QuizType, { label: string; desc: string }> = {
  meaning: { label: '📖 Tìm nghĩa', desc: 'Xem mẫu, chọn nghĩa tiếng Việt' },
  pattern: { label: '🇯🇵 Tìm mẫu', desc: 'Xem nghĩa, chọn mẫu ngữ pháp' },
  fill: { label: '✏️ Điền câu', desc: 'Điền mẫu phù hợp vào câu' },
};

export function QuizSetup({ onStart }: QuizSetupProps) {
  const [levels, setLevels] = useState<Level[]>(['N5', 'N4', 'N3']);
  const [count, setCount] = useState(20);
  const [types, setTypes] = useState<QuizType[]>(['meaning', 'pattern', 'fill']);
  const { quizHistory, clearQuizHistory } = useAppStore();
  const stats = getLevelStats();

  const toggleLevel = (l: Level) => {
    setLevels(prev =>
      prev.includes(l) ? (prev.length > 1 ? prev.filter(x => x !== l) : prev) : [...prev, l]
    );
  };

  const toggleType = (t: QuizType) => {
    setTypes(prev =>
      prev.includes(t) ? (prev.length > 1 ? prev.filter(x => x !== t) : prev) : [...prev, t]
    );
  };

  const totalAvailable = getQuizAvailable(levels, types);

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
            Thiết lập bài kiểm tra
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Level select */}
          <div>
            <p className="text-sm font-semibold text-slate-400 mb-3">Chọn cấp độ</p>
            <div className="flex gap-3 flex-wrap">
              {(['N5', 'N4', 'N3'] as Level[]).map(l => (
                <button
                  key={l}
                  onClick={() => toggleLevel(l)}
                  className={cn(
                    'flex items-center gap-2 rounded-xl border-2 px-4 py-3 transition-all',
                    levels.includes(l)
                      ? LEVEL_COLORS[l]
                      : 'border-slate-600 text-slate-500 hover:border-slate-500'
                  )}
                >
                  <span className="font-bold text-lg">{l}</span>
                  <span className="text-xs opacity-75">{stats[l]} mẫu</span>
                </button>
              ))}
              <button
                onClick={() => setLevels(['N5', 'N4', 'N3'])}
                className={cn(
                  'flex items-center gap-2 rounded-xl border-2 px-4 py-3 transition-all',
                  levels.length === 3
                    ? 'border-purple-500 text-purple-400 bg-purple-900/30'
                    : 'border-slate-600 text-slate-500 hover:border-slate-500'
                )}
              >
                <span className="font-bold">Tất cả</span>
              </button>
            </div>
          </div>

          {/* Types */}
          <div>
            <p className="text-sm font-semibold text-slate-400 mb-3">Loại câu hỏi</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(Object.entries(TYPE_INFO) as [QuizType, { label: string; desc: string }][]).map(([t, info]) => (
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
                  <p className="text-sm font-semibold text-white">{info.label}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{info.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Question count */}
          <div>
            <p className="text-sm font-semibold text-slate-400 mb-3">
              Số câu hỏi <span className="text-slate-600 font-normal">(có sẵn {totalAvailable} câu)</span>
            </p>
            <div className="flex gap-2 flex-wrap">
              {[10, 20, 30, 50, 100].map(n => (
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
                Tất cả
              </button>
            </div>
          </div>

          <Button
            size="lg"
            className="w-full"
            onClick={() => onStart({ levels, count: Math.min(count, totalAvailable), types })}
            disabled={levels.length === 0 || types.length === 0 || totalAvailable === 0}
          >
            <Play className="h-5 w-5" />
            Bắt đầu {Math.min(count, totalAvailable)} câu hỏi
          </Button>
        </CardContent>
      </Card>

      {/* History */}
      {quizHistory.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-4 w-4 text-slate-400" />
              Lịch sử kiểm tra
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={clearQuizHistory} className="text-rose-400 hover:text-rose-300">
              <Trash2 className="h-4 w-4" />
              Xóa
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {quizHistory.slice(0, 5).map(r => {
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
                        <div className="flex gap-1">
                          {r.levels.map(l => (
                            <Badge key={l} variant={l === 'N5' ? 'green' : l === 'N4' ? 'blue' : 'red'}>
                              {l}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {formatDuration(r.duration)} · {new Date(r.date).toLocaleDateString('vi-VN')}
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
