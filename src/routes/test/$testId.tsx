import React, { useState, useCallback } from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { TestTaking } from '@/components/test/TestTaking';
import { TestResult } from '@/components/test/TestResult';
import { getTestById, getTestQuestions } from '@/data/grammar-tests';

type Phase = 'taking' | 'result';

export const Route = createFileRoute('/test/$testId' as any)({
  component: TestPage,
});

function TestPage() {
  const { testId } = (Route as any).useParams() as { testId: string };
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>('taking');
  const [answers, setAnswers] = useState<Array<number | null>>([]);
  const [durationMs, setDurationMs] = useState(0);
  const [sessionKey, setSessionKey] = useState(0); // forces remount on retry

  const test = getTestById(testId);
  const questions = getTestQuestions(testId);

  if (!test || questions.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 sm:px-6 py-12 text-center">
        <p className="text-slate-400 mb-4">Không tìm thấy bài test này.</p>
        <button
          onClick={() => navigate({ to: '/test' as any })}
          className="text-rose-400 hover:text-rose-300 underline"
        >
          ← Về danh sách test
        </button>
      </main>
    );
  }

  const handleSubmit = useCallback((submittedAnswers: Array<number | null>, dur: number) => {
    setAnswers(submittedAnswers);
    setDurationMs(dur);
    setPhase('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRetry = useCallback(() => {
    setAnswers([]);
    setDurationMs(0);
    setPhase('taking');
    setSessionKey(k => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 py-6">
      {phase === 'taking' && (
        <TestTaking
          key={sessionKey}
          test={test}
          questions={questions}
          onSubmit={handleSubmit}
        />
      )}
      {phase === 'result' && (
        <TestResult
          test={test}
          questions={questions}
          answers={answers}
          durationMs={durationMs}
          onRetry={handleRetry}
        />
      )}
    </main>
  );
}
