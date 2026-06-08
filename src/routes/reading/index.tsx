import React, { useState, useCallback, useRef } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { ReadingSetup } from '@/components/reading/ReadingSetup';
import { ReadingSession } from '@/components/reading/ReadingSession';
import { ReadingResult } from '@/components/reading/ReadingResult';
import { useAppStore } from '@/store/useAppStore';
import { buildReadingSession } from '@/data/reading';
import type { ReadingPassage, ReadingSessionConfig, ReadingResult as ReadingResultType } from '@/data/reading';

type Phase = 'setup' | 'session' | 'result';

export const Route = createFileRoute('/reading/' as any)({
  component: ReadingPage,
});

function ReadingPage() {
  const [phase, setPhase] = useState<Phase>('setup');
  const [passages, setPassages] = useState<ReadingPassage[]>([]);
  const [config, setConfig] = useState<ReadingSessionConfig | null>(null);
  const [result, setResult] = useState<ReadingResultType | null>(null);
  const [finalAnswers, setFinalAnswers] = useState<Array<Array<number | null>>>([]);
  const startTimeRef = useRef<number>(0);
  const { addReadingResult, toggleLearned, learnedItems } = useAppStore();

  const handleStart = useCallback((cfg: ReadingSessionConfig) => {
    const ps = buildReadingSession(cfg);
    if (ps.length === 0) return;
    setConfig(cfg);
    setPassages(ps);
    setResult(null);
    setFinalAnswers([]);
    startTimeRef.current = Date.now();
    setPhase('session');
  }, []);

  const handleFinish = useCallback((answers: Array<Array<number | null>>) => {
    if (!config) return;
    const duration = Date.now() - startTimeRef.current;

    const flatAnswers: ReadingResultType['answers'] = [];
    let total = 0;
    let correct = 0;
    passages.forEach((p, pIdx) => {
      p.questions.forEach((q, qIdx) => {
        const ua = answers[pIdx][qIdx];
        const isCorrect = ua === q.answer_index;
        const isSkipped = ua === null;
        total++;
        if (isCorrect) correct++;
        flatAnswers.push({
          passageId: p.id,
          questionIndex: qIdx,
          correct: isCorrect,
          skipped: isSkipped,
          userAnswerIndex: ua,
        });
      });

      // If user got 100% on this passage, mark passage as learned
      const passageAllCorrect = p.questions.every((q, qIdx) => answers[pIdx][qIdx] === q.answer_index);
      const passageLearnId = `passage_${p.id}`;
      if (passageAllCorrect && !learnedItems.includes(passageLearnId)) {
        toggleLearned(passageLearnId);
      }
    });

    const resultData: ReadingResultType = {
      id: `reading-${Date.now()}`,
      date: new Date().toISOString(),
      mode: config.mode,
      withTimer: config.withTimer ?? false,
      passageIds: passages.map(p => p.id),
      duration,
      total,
      correct,
      answers: flatAnswers,
    };

    addReadingResult(resultData);
    setResult(resultData);
    setFinalAnswers(answers);
    setPhase('result');
  }, [config, passages, addReadingResult, toggleLearned, learnedItems]);

  const handleRetry = useCallback(() => {
    if (!config) return;
    handleStart(config);
  }, [config, handleStart]);

  const handleHome = useCallback(() => {
    setPhase('setup');
  }, []);

  return (
    <main className="mx-auto max-w-4xl px-4 sm:px-6 py-6">
      {phase === 'setup' && (
        <div>
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white mb-1">📖 Đọc hiểu N3 — 読解</h1>
            <p className="text-slate-400 text-sm">
              Luyện đọc hiểu 4 dạng: 短文 (short) · 中文 (medium) · 長文 (long) · 情報検索 (info retrieval)
            </p>
          </div>
          <ReadingSetup onStart={handleStart} />
        </div>
      )}

      {phase === 'session' && config && passages.length > 0 && (
        <ReadingSession
          passages={passages}
          mode={config.mode}
          withTimer={config.withTimer ?? false}
          onFinish={handleFinish}
        />
      )}

      {phase === 'result' && result && (
        <div>
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white mb-1">📊 Kết quả đọc hiểu</h1>
          </div>
          <ReadingResult
            result={result}
            passages={passages}
            answers={finalAnswers}
            onRetry={handleRetry}
            onHome={handleHome}
          />
        </div>
      )}
    </main>
  );
}
