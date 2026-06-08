import React from 'react';
import { Link } from '@tanstack/react-router';
import { RefreshCw, Home, XCircle, CheckCircle2, BookOpen, SkipForward } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { getGrammarById } from '@/data/grammar';
import { levelToUrl } from '@/types';
import type { TestSet, TestQuestion } from '@/data/grammar-tests';

interface TestResultProps {
  test: TestSet;
  questions: TestQuestion[];
  answers: Array<number | null>;
  durationMs: number;
  onRetry: () => void;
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

export function TestResult({ test, questions, answers, durationMs, onRetry }: TestResultProps) {
  const correctCount = questions.filter((q, i) => answers[i] === q.answer_index).length;
  const wrongCount = questions.filter((q, i) => answers[i] !== null && answers[i] !== q.answer_index).length;
  const skippedCount = questions.filter((_, i) => answers[i] === null).length;
  const total = questions.length;
  const pct = Math.round((correctCount / total) * 100);
  const medal = getMedal(pct);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">📊 Kết quả: {test.title}</h1>
      </div>

      {/* Score card */}
      <Card>
        <CardContent className="pt-6 text-center space-y-4">
          <div className="text-6xl">{medal.emoji}</div>
          <div>
            <p className={cn('text-2xl font-bold', medal.color)}>{medal.label}</p>
            <p className="text-5xl font-black text-white mt-2">{pct}%</p>
            <p className="text-slate-400 mt-1">
              {correctCount}/{total} câu đúng · {formatDuration(durationMs)}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 py-2">
            <div className="rounded-lg bg-green-900/30 border border-green-800 p-3">
              <p className="text-2xl font-bold text-green-400">{correctCount}</p>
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
            <Link to={'/test' as any} className="flex-1">
              <Button variant="outline" className="w-full">
                <Home className="h-4 w-4" />
                Danh sách test
              </Button>
            </Link>
            <Button className="flex-1 bg-rose-600 hover:bg-rose-700" onClick={onRetry}>
              <RefreshCw className="h-4 w-4" />
              Làm lại
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Detail review — all questions */}
      <div>
        <h2 className="text-lg font-bold text-slate-200 mb-3 flex items-center gap-2">
          📋 Chi tiết từng câu
        </h2>
        <div className="space-y-3">
          {questions.map((q, idx) => {
            const ua = answers[idx];
            const isCorrect = ua === q.answer_index;
            const isSkipped = ua === null;
            const grammarItem = q.grammarId ? getGrammarById(q.grammarId) : null;

            return (
              <div
                key={q.id}
                className={cn(
                  'rounded-xl border p-4 space-y-3',
                  isCorrect ? 'border-green-700/40 bg-green-900/10' :
                  isSkipped ? 'border-slate-600 bg-slate-800/30' :
                  'border-red-700/40 bg-red-900/10'
                )}
              >
                <div className="flex items-start gap-2">
                  {isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 text-green-400 mt-1 shrink-0" />
                  ) : isSkipped ? (
                    <SkipForward className="h-4 w-4 text-slate-400 mt-1 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-400 mt-1 shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-400 mb-1">Câu {idx + 1}</p>
                    <p
                      className="text-sm text-slate-200 leading-relaxed"
                      style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
                    >
                      {q.sentence_blanked}
                    </p>
                  </div>
                </div>

                {/* Answers */}
                <div className="pl-6 space-y-1 text-xs">
                  {ua !== null && !isCorrect && (
                    <p className="text-red-400">
                      Bạn chọn: <span className="line-through" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>{q.options[ua]}</span>
                    </p>
                  )}
                  <p className="text-green-400">
                    Đáp án đúng: <span className="font-semibold" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>{q.options_raw[q.answer_index]}</span>
                  </p>
                </div>

                {/* Grammar explanation — show for ALL questions, not just wrong */}
                <div className="pl-6 rounded-lg bg-slate-900/40 border border-slate-700/50 p-3 space-y-2">
                  <p className="text-xs font-semibold text-purple-400 flex items-center gap-1">
                    <BookOpen className="h-3 w-3" /> Giải thích ngữ pháp
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">{q.explanation}</p>
                  {grammarItem && (
                    <Link
                      to={'/grammar/$level' as any}
                      params={{ level: levelToUrl(grammarItem.level) }}
                      hash={grammarItem.id}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-xs text-purple-400 hover:text-purple-300 transition-colors"
                    >
                      <BookOpen className="h-3 w-3" />
                      Xem chi tiết mẫu: {grammarItem.title}
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
