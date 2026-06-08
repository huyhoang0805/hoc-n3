import React, { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import type { TestSet, TestQuestion } from '@/data/grammar-tests';

interface TestTakingProps {
  test: TestSet;
  questions: TestQuestion[];
  onSubmit: (answers: Array<number | null>, durationMs: number) => void;
}

export function TestTaking({ test, questions, onSubmit }: TestTakingProps) {
  const [answers, setAnswers] = useState<Array<number | null>>(() => questions.map(() => null));
  const [timeLeftMs, setTimeLeftMs] = useState(test.durationMinutes * 60 * 1000);
  const startTimeRef = useRef<number>(Date.now());
  const questionRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const id = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const left = test.durationMinutes * 60 * 1000 - elapsed;
      if (left <= 0) {
        clearInterval(id);
        setTimeLeftMs(0);
        onSubmit(answers, Date.now() - startTimeRef.current);
      } else {
        setTimeLeftMs(left);
      }
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [test.durationMinutes]);

  const handleSelect = (qIdx: number, optIdx: number) => {
    setAnswers(prev => {
      const next = [...prev];
      next[qIdx] = optIdx;
      return next;
    });
  };

  const handleJumpTo = (qIdx: number) => {
    const el = questionRefs.current[qIdx];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = () => {
    if (!confirm('Nộp bài chấm điểm? Sau khi nộp không thể sửa.')) return;
    onSubmit(answers, Date.now() - startTimeRef.current);
  };

  const completedCount = answers.filter(a => a !== null).length;

  const formatTime = (ms: number) => {
    const total = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="flex gap-6">
      {/* Main column with questions */}
      <div className="flex-1 min-w-0">
        <div className="rounded-xl border border-slate-700 bg-slate-800/50 overflow-hidden mb-4">
          <div className="px-5 py-3 border-b border-slate-700 bg-slate-900/40">
            <h2 className="text-lg font-bold text-white">{test.title}</h2>
          </div>
        </div>

        <div className="space-y-3">
          {questions.map((q, idx) => (
            <div
              key={q.id}
              ref={el => { questionRefs.current[idx] = el; }}
              className="rounded-xl border border-slate-700 bg-slate-800/50 overflow-hidden scroll-mt-24"
            >
              {/* Question header */}
              <div className="px-4 py-2 bg-rose-900/20 border-b border-rose-900/40">
                <p className="text-sm font-semibold text-rose-300">
                  Câu {idx + 1}: Tìm từ đúng
                </p>
              </div>

              {/* Sentence */}
              <div className="p-4 space-y-3">
                <p
                  className="text-base text-slate-100 leading-loose"
                  style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
                >
                  {q.sentence_blanked}
                </p>

                {/* Options */}
                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const selected = answers[idx] === optIdx;
                    return (
                      <label
                        key={optIdx}
                        className={cn(
                          'flex items-center gap-3 px-3 py-2 rounded-lg border cursor-pointer transition-all',
                          selected
                            ? 'border-rose-500 bg-rose-900/20'
                            : 'border-slate-700 hover:border-slate-500 hover:bg-slate-700/30'
                        )}
                      >
                        <input
                          type="radio"
                          name={`q-${idx}`}
                          checked={selected}
                          onChange={() => handleSelect(idx, optIdx)}
                          className="w-4 h-4 accent-rose-500 cursor-pointer"
                        />
                        <span
                          className="text-sm text-slate-200"
                          style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
                        >
                          {opt}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-center">
          <Button size="lg" className="bg-rose-600 hover:bg-rose-700 px-8" onClick={handleSubmit}>
            NỘP BÀI CHẤM ĐIỂM
          </Button>
        </div>
      </div>

      {/* Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0">
        <div className="sticky top-28 rounded-xl border border-rose-500/50 bg-slate-800/50 p-4 space-y-4">
          <div className="text-center">
            <p className="text-xs text-slate-400 mb-1">Thời gian làm bài</p>
            <p className={cn(
              'text-3xl font-bold font-mono',
              timeLeftMs < 5 * 60 * 1000 ? 'text-red-500' : 'text-rose-500'
            )}>
              {formatTime(timeLeftMs)}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-400 mb-2 font-semibold">Danh sách câu hỏi</p>
            <div className="grid grid-cols-5 gap-1.5">
              {questions.map((_, idx) => {
                const answered = answers[idx] !== null;
                return (
                  <button
                    key={idx}
                    onClick={() => handleJumpTo(idx)}
                    className={cn(
                      'h-8 rounded text-xs font-semibold transition-all',
                      answered
                        ? 'bg-rose-600 text-white hover:bg-rose-700'
                        : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                    )}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </button>
                );
              })}
            </div>
          </div>

          <Button
            className="w-full bg-rose-600 hover:bg-rose-700"
            onClick={handleSubmit}
          >
            NỘP BÀI CHẤM ĐIỂM
          </Button>

          <p className="text-xs text-slate-400 text-center">
            Số câu hoàn thành: <span className="font-bold text-white">{completedCount}/{questions.length}</span>
          </p>
        </div>
      </aside>
    </div>
  );
}
