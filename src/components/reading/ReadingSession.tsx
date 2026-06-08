import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, CheckCircle2, XCircle, Clock, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { PassageView } from './PassageView';
import type { ReadingPassage, ReadingMode } from '@/data/reading';

interface ReadingSessionProps {
  passages: ReadingPassage[];
  mode: ReadingMode;
  withTimer: boolean;
  onFinish: (answers: Array<Array<number | null>>) => void;
}

// 70 minutes in ms for mock with timer
const MOCK_TIMER_MS = 70 * 60 * 1000;

export function ReadingSession({ passages, mode, withTimer, onFinish }: ReadingSessionProps) {
  const [passageIdx, setPassageIdx] = useState(0);
  // answers[passageIdx][questionIdx] = selected option index or null
  const [answers, setAnswers] = useState<Array<Array<number | null>>>(
    () => passages.map(p => p.questions.map(() => null))
  );
  // Study mode: track which questions have been revealed (answer locked)
  const [revealed, setRevealed] = useState<Array<Array<boolean>>>(
    () => passages.map(p => p.questions.map(() => false))
  );
  const [timeLeft, setTimeLeft] = useState(MOCK_TIMER_MS);

  // Timer for mock+timer mode
  useEffect(() => {
    if (mode !== 'mock' || !withTimer) return;
    const start = Date.now();
    const id = setInterval(() => {
      const elapsed = Date.now() - start;
      const left = MOCK_TIMER_MS - elapsed;
      if (left <= 0) {
        clearInterval(id);
        setTimeLeft(0);
        onFinish(answers);
      } else {
        setTimeLeft(left);
      }
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, withTimer]);

  const passage = passages[passageIdx];
  const overallPct = ((passageIdx + 1) / passages.length) * 100;

  const handleSelect = (qIdx: number, optionIdx: number) => {
    if (mode === 'study' && revealed[passageIdx][qIdx]) return;
    setAnswers(prev => {
      const next = prev.map(row => [...row]);
      next[passageIdx][qIdx] = optionIdx;
      return next;
    });
    if (mode === 'study') {
      setRevealed(prev => {
        const next = prev.map(row => [...row]);
        next[passageIdx][qIdx] = true;
        return next;
      });
    }
  };

  const handleNextPassage = () => {
    if (passageIdx + 1 >= passages.length) {
      onFinish(answers);
    } else {
      setPassageIdx(i => i + 1);
    }
  };

  const formatTime = (ms: number) => {
    const total = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const allAnsweredThisPassage = answers[passageIdx].every(a => a !== null);
  const isLastPassage = passageIdx + 1 >= passages.length;

  return (
    <div className="space-y-4">
      {/* Top status bar */}
      <div className="flex items-center gap-3 flex-wrap">
        <Progress value={overallPct} className="flex-1 min-w-[150px]" />
        <span className="text-sm text-slate-400 whitespace-nowrap">
          Bài {passageIdx + 1}/{passages.length}
        </span>
        <span className={cn(
          'text-xs px-2 py-0.5 rounded',
          mode === 'mock' ? 'bg-rose-900/50 text-rose-300' : 'bg-blue-900/50 text-blue-300'
        )}>
          {mode === 'mock' ? '🎯 Thi mock' : '📖 Học'}
        </span>
        {mode === 'mock' && withTimer && (
          <div className={cn(
            'flex items-center gap-1 text-sm font-mono font-semibold',
            timeLeft < 5 * 60 * 1000 ? 'text-red-400' : 'text-slate-300'
          )}>
            <Clock className="h-4 w-4" />
            {formatTime(timeLeft)}
          </div>
        )}
      </div>

      {/* Passage */}
      <PassageView passage={passage} forceFuriganaOff={mode === 'mock'} />

      {/* Questions */}
      <div className="space-y-4">
        {passage.questions.map((q, qIdx) => {
          const userAnswer = answers[passageIdx][qIdx];
          const isRevealed = mode === 'study' && revealed[passageIdx][qIdx];

          const getChoiceStyle = (optIdx: number) => {
            if (mode === 'study' && isRevealed) {
              if (optIdx === q.answer_index) return 'border-green-500 bg-green-900/40 text-green-300';
              if (optIdx === userAnswer && optIdx !== q.answer_index) return 'border-red-500 bg-red-900/40 text-red-300 line-through';
              return 'border-slate-700 bg-slate-800/50 text-slate-500';
            }
            // Mock mode or unrevealed study
            if (optIdx === userAnswer) {
              return 'border-purple-500 bg-purple-900/30 text-purple-200';
            }
            return 'border-slate-600 bg-slate-800 hover:border-purple-500 hover:bg-slate-700 text-slate-200 cursor-pointer';
          };

          return (
            <div key={qIdx} className="rounded-xl border border-slate-700 bg-slate-800/40 p-4 space-y-3">
              <p className="text-sm font-semibold text-slate-200" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
                <span className="text-purple-400 mr-2">問{qIdx + 1}.</span>
                {q.question}
              </p>

              <div className="grid grid-cols-1 gap-2">
                {q.options.map((opt, optIdx) => (
                  <button
                    key={optIdx}
                    onClick={() => handleSelect(qIdx, optIdx)}
                    disabled={mode === 'study' && isRevealed}
                    className={cn(
                      'rounded-lg border-2 p-3 text-left transition-all text-sm font-medium',
                      getChoiceStyle(optIdx)
                    )}
                    style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
                  >
                    <span className="text-slate-500 text-xs mr-2">{String.fromCharCode(65 + optIdx)}.</span>
                    {opt}
                    {mode === 'study' && isRevealed && optIdx === q.answer_index && (
                      <CheckCircle2 className="inline h-4 w-4 text-green-400 ml-2 float-right mt-0.5" />
                    )}
                    {mode === 'study' && isRevealed && optIdx === userAnswer && optIdx !== q.answer_index && (
                      <XCircle className="inline h-4 w-4 text-red-400 ml-2 float-right mt-0.5" />
                    )}
                  </button>
                ))}
              </div>

              {/* Study mode feedback */}
              {mode === 'study' && isRevealed && (
                <div className={cn(
                  'rounded-lg border p-3',
                  userAnswer === q.answer_index ? 'border-green-700 bg-green-900/20' : 'border-red-700 bg-red-900/20'
                )}>
                  <p className="text-xs font-semibold mb-1 flex items-center gap-1">
                    {userAnswer === q.answer_index ? (
                      <span className="text-green-400">✅ Chính xác!</span>
                    ) : (
                      <>
                        <span className="text-red-400">❌ Sai.</span>
                        <span className="text-slate-400">Đáp án: <span className="text-green-400 font-semibold">{q.options[q.answer_index]}</span></span>
                      </>
                    )}
                  </p>
                  <p className="text-sm text-slate-300 leading-relaxed mt-1">{q.explanation}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Navigation */}
      <div className="flex items-center gap-2 pt-2">
        {passageIdx > 0 && (
          <Button variant="outline" onClick={() => setPassageIdx(i => i - 1)}>
            <ChevronLeft className="h-4 w-4" />
            Bài trước
          </Button>
        )}
        <Button
          className="ml-auto"
          onClick={handleNextPassage}
          disabled={mode === 'mock' && !allAnsweredThisPassage}
          title={mode === 'mock' && !allAnsweredThisPassage ? 'Hãy trả lời tất cả câu hỏi' : ''}
        >
          {isLastPassage ? (
            <>
              <BookOpen className="h-4 w-4" />
              Hoàn thành & xem kết quả
            </>
          ) : (
            <>
              Bài tiếp
              <ChevronRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
