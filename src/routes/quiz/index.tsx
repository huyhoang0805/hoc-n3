import React, { useState, useCallback, useRef } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { QuizSetup } from '@/components/quiz/QuizSetup';
import { QuizQuestion } from '@/components/quiz/QuizQuestion';
import { QuizResult } from '@/components/quiz/QuizResult';
import { useAppStore } from '@/store/useAppStore';
import { buildQuizSession } from '@/lib/quiz';
import type { Level, QuizType, QuizItem } from '@/data/grammar';
import type { QuizResult as QuizResultType } from '@/types';

interface QuizConfig {
  levels: Level[];
  count: number;
  types: QuizType[];
}

type QuizPhase = 'setup' | 'quiz' | 'result';

export const Route = createFileRoute('/quiz/' as any)({
  component: QuizPage,
});

function QuizPage() {
  const [phase, setPhase] = useState<QuizPhase>('setup');
  const [questions, setQuestions] = useState<QuizItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<(number | null)[]>([]);
  const [answered, setAnswered] = useState(false);
  const [currentAnswerIndex, setCurrentAnswerIndex] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const [result, setResult] = useState<QuizResultType | null>(null);
  const [config, setConfig] = useState<QuizConfig | null>(null);
  const startTimeRef = useRef<number>(0);
  const { addQuizResult } = useAppStore();

  const handleStart = useCallback((cfg: QuizConfig) => {
    const qs = buildQuizSession(cfg.levels, cfg.count, cfg.types);
    if (qs.length === 0) return;
    setConfig(cfg);
    setQuestions(qs);
    setCurrentIndex(0);
    setUserAnswers([]);
    setAnswered(false);
    setCurrentAnswerIndex(null);
    setStreak(0);
    setResult(null);
    startTimeRef.current = Date.now();
    setPhase('quiz');
  }, []);

  const handleAnswer = useCallback((answerIndex: number | null) => {
    if (answered) return;
    setCurrentAnswerIndex(answerIndex);
    setAnswered(true);

    const q = questions[currentIndex];
    const isCorrect = answerIndex !== null && answerIndex === q.answer_index;
    setStreak(s => isCorrect ? s + 1 : 0);
  }, [answered, questions, currentIndex]);

  const handleNext = useCallback(() => {
    const newAnswers = [...userAnswers, currentAnswerIndex];

    if (currentIndex + 1 >= questions.length) {
      const duration = Date.now() - startTimeRef.current;
      const correctCount = newAnswers.filter((a, i) => a === questions[i].answer_index).length;
      const resultData: QuizResultType = {
        id: `quiz-${Date.now()}`,
        date: new Date().toISOString(),
        levels: config?.levels ?? ['N5'],
        types: config?.types ?? ['meaning'],
        total: questions.length,
        correct: correctCount,
        duration,
        questions: questions.map((q, i) => ({
          quizId: q.id,
          grammarId: q.grammar_id,
          correct: newAnswers[i] === q.answer_index,
          skipped: newAnswers[i] === null,
          userAnswer: newAnswers[i] !== null && newAnswers[i] !== undefined ? q.options[newAnswers[i]!] : undefined,
          prompt: q.prompt,
        })),
      };
      addQuizResult(resultData);
      setResult(resultData);
      setUserAnswers(newAnswers);
      setPhase('result');
    } else {
      setUserAnswers(newAnswers);
      setCurrentIndex(i => i + 1);
      setAnswered(false);
      setCurrentAnswerIndex(null);
    }
  }, [currentIndex, questions, userAnswers, currentAnswerIndex, config, addQuizResult]);

  const handleRetryWrong = useCallback(() => {
    if (!result || !config) return;
    const wrongQuizIds = new Set(
      result.questions.filter(q => !q.correct).map(q => q.quizId)
    );
    const wrongQuestions = questions.filter(q => wrongQuizIds.has(q.id));
    if (wrongQuestions.length === 0) return;
    setQuestions(wrongQuestions);
    setCurrentIndex(0);
    setUserAnswers([]);
    setAnswered(false);
    setCurrentAnswerIndex(null);
    setStreak(0);
    setResult(null);
    startTimeRef.current = Date.now();
    setPhase('quiz');
  }, [result, config, questions]);

  const handleRetry = useCallback(() => {
    if (!config) return;
    handleStart(config);
  }, [config, handleStart]);

  const handleHome = useCallback(() => {
    setPhase('setup');
  }, []);

  return (
    <main className="mx-auto max-w-3xl px-4 sm:px-6 py-6">
      {phase === 'setup' && (
        <div>
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white mb-1">⚡ Kiểm tra ngữ pháp</h1>
            <p className="text-slate-400 text-sm">Kiểm tra và ôn luyện kiến thức ngữ pháp N5→N3 với 3 dạng câu hỏi</p>
          </div>
          <QuizSetup onStart={handleStart} />
        </div>
      )}

      {phase === 'quiz' && questions.length > 0 && (
        <QuizQuestion
          question={questions[currentIndex]}
          questionIndex={currentIndex}
          totalQuestions={questions.length}
          streak={streak}
          onAnswer={handleAnswer}
          onNext={handleNext}
          answered={answered}
          userAnswerIndex={currentAnswerIndex}
        />
      )}

      {phase === 'result' && result && (
        <div>
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white mb-1">📊 Kết quả</h1>
          </div>
          <QuizResult
            result={result}
            questions={questions}
            userAnswers={userAnswers}
            duration={result.duration}
            onRetryWrong={handleRetryWrong}
            onRetry={handleRetry}
            onHome={handleHome}
          />
        </div>
      )}
    </main>
  );
}
