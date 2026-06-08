import React from 'react';
import { Link } from '@tanstack/react-router';
import { SkipForward, CheckCircle2, XCircle, BookOpen, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { levelToUrl } from '@/types';
import type { QuizItem } from '@/data/grammar';

interface QuizQuestionProps {
  question: QuizItem;
  questionIndex: number;
  totalQuestions: number;
  streak: number;
  onAnswer: (answerIndex: number | null) => void;
  onNext: () => void;
  answered: boolean;
  userAnswerIndex: number | null;
}

const TYPE_LABELS: Record<string, string> = {
  meaning: '📖 Tìm nghĩa',
  pattern: '🇯🇵 Tìm mẫu',
  fill: '✏️ Điền câu',
};

export function QuizQuestion({
  question,
  questionIndex,
  totalQuestions,
  streak,
  onAnswer,
  onNext,
  answered,
  userAnswerIndex,
}: QuizQuestionProps) {
  const pct = ((questionIndex + 1) / totalQuestions) * 100;
  const isCorrect = answered && userAnswerIndex === question.answer_index;
  const isSkipped = answered && userAnswerIndex === null;

  const getChoiceStyle = (idx: number) => {
    if (!answered) return 'border-slate-600 bg-slate-800 hover:border-purple-500 hover:bg-slate-700 text-slate-200 cursor-pointer';
    if (idx === question.answer_index) return 'border-green-500 bg-green-900/40 text-green-300 cursor-default';
    if (idx === userAnswerIndex && idx !== question.answer_index) return 'border-red-500 bg-red-900/40 text-red-300 cursor-default line-through';
    return 'border-slate-700 bg-slate-800/50 text-slate-500 cursor-default';
  };

  return (
    <div className="space-y-4">
      {/* Progress header */}
      <div className="flex items-center gap-3">
        <Progress value={pct} className="flex-1" />
        <span className="text-sm text-slate-400 shrink-0">{questionIndex + 1}/{totalQuestions}</span>
      </div>

      {/* Meta row */}
      <div className="flex items-center gap-2 flex-wrap">
        <Badge variant={question.level === 'N5' ? 'green' : question.level === 'N4' ? 'blue' : 'red'}>
          {question.level}
        </Badge>
        <span className="text-xs text-slate-500">{TYPE_LABELS[question.type]}</span>
        {streak >= 3 && (
          <div className="flex items-center gap-1 text-xs text-orange-400 font-semibold ml-auto">
            <Zap className="h-3.5 w-3.5" /> {streak} chuỗi!
          </div>
        )}
      </div>

      {/* Question card */}
      <div className="rounded-xl border border-slate-700 bg-slate-800 p-6 space-y-3">
        <p className="text-sm text-slate-400">{question.question}</p>
        {question.type === 'fill' && question.sentence_jp ? (
          <div className="space-y-2">
            <p
              className="text-xl font-bold text-white text-center leading-loose"
              style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
            >
              {question.sentence_jp}
            </p>
            {question.sentence_vi && (
              <p className="text-sm text-slate-400 text-center italic">{question.sentence_vi}</p>
            )}
          </div>
        ) : (
          <p
            className="text-2xl font-bold text-white text-center"
            style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
          >
            {question.prompt}
          </p>
        )}
      </div>

      {/* Choices */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {question.options.map((choice, i) => (
          <button
            key={i}
            disabled={answered}
            onClick={() => !answered && onAnswer(i)}
            className={cn(
              'rounded-xl border-2 p-4 text-left transition-all duration-150 text-sm font-medium',
              getChoiceStyle(i)
            )}
            style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
          >
            <span className="text-slate-500 text-xs mr-2">{String.fromCharCode(65 + i)}.</span>
            {choice}
            {answered && i === question.answer_index && (
              <CheckCircle2 className="inline h-4 w-4 text-green-400 ml-2 float-right mt-0.5" />
            )}
            {answered && i === userAnswerIndex && i !== question.answer_index && (
              <XCircle className="inline h-4 w-4 text-red-400 ml-2 float-right mt-0.5" />
            )}
          </button>
        ))}
      </div>

      {/* Feedback */}
      {answered && (
        <div className={cn(
          'rounded-xl border p-4 space-y-3',
          isSkipped ? 'border-slate-600 bg-slate-800/50' :
          isCorrect ? 'border-green-700 bg-green-900/20' : 'border-red-700 bg-red-900/20'
        )}>
          <div className="flex items-center gap-2 flex-wrap">
            {isSkipped ? (
              <span className="text-slate-400 font-semibold">⏩ Đã bỏ qua</span>
            ) : isCorrect ? (
              <span className="text-green-400 font-semibold">✅ Chính xác!</span>
            ) : (
              <span className="text-red-400 font-semibold">❌ Sai rồi!</span>
            )}
            {!isCorrect && !isSkipped && (
              <span className="text-sm text-slate-400">
                Đáp án: <span className="text-green-400 font-semibold">{question.answer}</span>
              </span>
            )}
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">{question.explanation}</p>

          <Link
            to={'/grammar/$level' as any}
            params={{ level: levelToUrl(question.level) }}
            hash={question.grammar_id}
            className="inline-flex items-center gap-1.5 text-xs text-purple-400 hover:text-purple-300 transition-colors"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Xem chi tiết mẫu này
          </Link>

          <Button size="sm" className="w-full mt-2" onClick={onNext}>
            {questionIndex + 1 >= totalQuestions ? 'Xem kết quả →' : 'Câu tiếp →'}
          </Button>
        </div>
      )}

      {/* Skip button */}
      {!answered && (
        <Button variant="ghost" size="sm" className="w-full" onClick={() => onAnswer(null)}>
          <SkipForward className="h-4 w-4" />
          Bỏ qua
        </Button>
      )}
    </div>
  );
}
