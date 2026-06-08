import React from 'react';
import { RefreshCw, Home, XCircle, SkipForward, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { ReadingResult as ReadingResultType, ReadingPassage } from '@/data/reading';

interface ReadingResultProps {
  result: ReadingResultType;
  passages: ReadingPassage[];
  answers: Array<Array<number | null>>;
  onRetry: () => void;
  onHome: () => void;
}

function getMedal(pct: number) {
  if (pct >= 90) return { emoji: '🏆', label: 'Xuất sắc!', color: 'text-yellow-400' };
  if (pct >= 80) return { emoji: '🥇', label: 'Rất tốt!', color: 'text-yellow-400' };
  if (pct >= 70) return { emoji: '🥈', label: 'Tốt!', color: 'text-slate-300' };
  if (pct >= 60) return { emoji: '🥉', label: 'Khá!', color: 'text-amber-600' };
  return { emoji: '📚', label: 'Cần cố gắng thêm!', color: 'text-slate-400' };
}

function formatDuration(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m} phút ${s % 60} giây` : `${s} giây`;
}

export function ReadingResult({ result, passages, answers, onRetry, onHome }: ReadingResultProps) {
  const pct = Math.round((result.correct / result.total) * 100);
  const medal = getMedal(pct);
  const wrongCount = result.answers.filter(a => !a.correct && !a.skipped).length;
  const skippedCount = result.answers.filter(a => a.skipped).length;

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-6 text-center space-y-4">
          <div className="text-6xl">{medal.emoji}</div>
          <div>
            <p className={cn('text-2xl font-bold', medal.color)}>{medal.label}</p>
            <p className="text-5xl font-black text-white mt-2">{pct}%</p>
            <p className="text-slate-400 mt-1">
              {result.correct}/{result.total} câu đúng · {formatDuration(result.duration)} ·{' '}
              {result.passageIds.length} bài
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 py-2">
            <div className="rounded-lg bg-green-900/30 border border-green-800 p-3">
              <p className="text-2xl font-bold text-green-400">{result.correct}</p>
              <p className="text-xs text-green-600">Đúng</p>
            </div>
            <div className="rounded-lg bg-red-900/30 border border-red-800 p-3">
              <p className="text-2xl font-bold text-red-400">{wrongCount}</p>
              <p className="text-xs text-red-600">Sai</p>
            </div>
            <div className="rounded-lg bg-slate-700/50 border border-slate-600 p-3">
              <p className="text-2xl font-bold text-slate-400">{skippedCount}</p>
              <p className="text-xs text-slate-500">Bỏ qua</p>
            </div>
          </div>

          <Progress value={pct} indicatorClassName={pct >= 70 ? 'bg-green-500' : pct >= 50 ? 'bg-yellow-500' : 'bg-red-500'} />

          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={onHome}>
              <Home className="h-4 w-4" />
              Về setup
            </Button>
            <Button className="flex-1" onClick={onRetry}>
              <RefreshCw className="h-4 w-4" />
              Làm lại bộ này
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Detail review */}
      <div>
        <h2 className="text-lg font-bold text-slate-200 mb-3">📋 Chi tiết từng bài</h2>
        <div className="space-y-4">
          {passages.map((p, pIdx) => (
            <div key={p.id} className="rounded-xl border border-slate-700 bg-slate-800/50 p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="text-sm font-bold text-white" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
                  {p.title}
                </h3>
                <span className="text-xs text-slate-500">{p.type}</span>
              </div>

              {p.questions.map((q, qIdx) => {
                const ua = answers[pIdx][qIdx];
                const correct = ua === q.answer_index;
                const skipped = ua === null;
                return (
                  <div
                    key={qIdx}
                    className={cn(
                      'rounded-lg border p-3',
                      correct ? 'border-green-700/40 bg-green-900/10' :
                      skipped ? 'border-slate-600 bg-slate-800/30' : 'border-red-700/40 bg-red-900/10'
                    )}
                  >
                    <div className="flex items-start gap-2">
                      {correct ? (
                        <CheckCircle2 className="h-4 w-4 text-green-400 mt-0.5 shrink-0" />
                      ) : skipped ? (
                        <SkipForward className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-400 mt-0.5 shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-slate-300 font-medium mb-1" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
                          問{qIdx + 1}. {q.question}
                        </p>
                        {!correct && (
                          <>
                            {ua !== null && (
                              <p className="text-xs text-red-400 mt-1">
                                Bạn chọn: <span className="line-through">{q.options[ua]}</span>
                              </p>
                            )}
                            <p className="text-xs text-green-400 mt-0.5">
                              Đáp án: <span className="font-semibold">{q.options[q.answer_index]}</span>
                            </p>
                            <p className="text-xs text-slate-400 mt-1 leading-relaxed">{q.explanation}</p>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
