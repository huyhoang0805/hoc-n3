import React from 'react';
import { RotateCcw, Home, RefreshCw, XCircle, SkipForward } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { QuizResult as QuizResultType } from '@/types';
import type { QuizItem } from '@/data/grammar';

interface QuizResultProps {
  result: QuizResultType;
  questions: QuizItem[];
  userAnswers: (number | null)[];
  duration: number;
  onRetryWrong: () => void;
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

export function QuizResult({
  result,
  questions,
  userAnswers,
  duration,
  onRetryWrong,
  onRetry,
  onHome,
}: QuizResultProps) {
  const pct = Math.round((result.correct / result.total) * 100);
  const medal = getMedal(pct);
  const wrongCount = result.questions.filter(q => !q.correct && !q.skipped).length;
  const skippedCount = result.questions.filter(q => q.skipped).length;

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-6 text-center space-y-4">
          <div className="text-6xl">{medal.emoji}</div>
          <div>
            <p className={cn('text-2xl font-bold', medal.color)}>{medal.label}</p>
            <p className="text-5xl font-black text-white mt-2">{pct}%</p>
            <p className="text-slate-400 mt-1">
              {result.correct}/{result.total} câu đúng · {formatDuration(duration)}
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
              Về nhà
            </Button>
            <Button variant="outline" className="flex-1" onClick={onRetry}>
              <RefreshCw className="h-4 w-4" />
              Làm lại
            </Button>
            {wrongCount > 0 && (
              <Button className="flex-1" onClick={onRetryWrong}>
                <RotateCcw className="h-4 w-4" />
                Ôn sai ({wrongCount})
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Wrong answers review */}
      {(wrongCount > 0 || skippedCount > 0) && (
        <div>
          <h2 className="text-lg font-bold text-slate-200 mb-3 flex items-center gap-2">
            <XCircle className="h-5 w-5 text-red-400" />
            Xem lại câu sai / bỏ qua
          </h2>
          <div className="space-y-3">
            {questions.map((q, i) => {
              const ua = userAnswers[i];
              const correct = ua === q.answer_index;
              const skipped = ua === null;
              if (correct) return null;

              return (
                <div
                  key={q.id}
                  className={cn(
                    'rounded-xl border p-4 space-y-2',
                    skipped ? 'border-slate-600 bg-slate-800/30' : 'border-red-800/50 bg-red-900/10'
                  )}
                >
                  <div className="flex items-start gap-2">
                    {skipped ? (
                      <SkipForward className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-400 mt-0.5 shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span
                          className="font-bold text-white"
                          style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
                        >
                          {q.prompt}
                        </span>
                        <Badge variant={q.level === 'N5' ? 'green' : q.level === 'N4' ? 'blue' : 'red'}>
                          {q.level}
                        </Badge>
                      </div>
                      {q.type === 'fill' && q.sentence_jp && (
                        <p className="text-xs text-slate-400 mt-0.5" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
                          {q.sentence_jp}
                        </p>
                      )}
                      {ua !== null && ua !== undefined && (
                        <p className="text-xs text-red-400 mt-1">
                          Bạn chọn: <span className="line-through">{q.options[ua]}</span>
                        </p>
                      )}
                      <p className="text-xs text-green-400 mt-0.5">
                        Đáp án: <span className="font-semibold">{q.answer}</span>
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 pl-6 leading-relaxed">{q.explanation}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
