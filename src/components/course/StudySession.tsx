import { useState } from 'react';
import { FlashcardSession } from './FlashcardSession';
import { FlipDeck } from './FlipDeck';
import { MatchGame } from './MatchGame';
import { QuestionSession } from './QuestionSession';
import type { CourseCard, CourseQuestion } from '@/data/course';
import { buildCardQuiz } from '@/lib/card-quiz';
import { shuffleArray } from '@/lib/course-queue';
import type { StudyMode, StudyOptions } from '@/lib/study-modes';

interface StudySessionProps {
  mode: StudyMode;
  options: StudyOptions;
  cards: CourseCard[];
  questions: CourseQuestion[];
  title: string;
  newLimit: number;
  onExit: () => void;
}

/** Chạy một lượt học theo chế độ đã chọn, trên tập thẻ / câu hỏi đã gom (1 bài hay nhiều bài). */
export function StudySession({ mode, options, cards, questions, title, newLimit, onExit }: StudySessionProps) {
  const [quiz] = useState(() =>
    mode === 'quiz'
      ? buildCardQuiz(cards, {
          direction: options.direction,
          limit: options.limit ?? undefined,
          shuffle: options.shuffle,
          seed: String(Date.now()),
        })
      : [],
  );
  const [practice] = useState(() => {
    if (mode !== 'practice') return [];
    const list = options.shuffle ? shuffleArray(questions) : questions;
    return options.limit ? list.slice(0, options.limit) : list;
  });

  switch (mode) {
    case 'srs':
      return <FlashcardSession cards={cards} title={title} mode="study" newLimit={newLimit} shuffle={options.shuffle} onExit={onExit} />;
    case 'cram':
      return <FlashcardSession cards={cards} title={title} mode="cram" shuffle={options.shuffle} onExit={onExit} />;
    case 'flip':
      return <FlipDeck cards={cards} title={title} shuffle={options.shuffle} reverse={options.reverse} onExit={onExit} />;
    case 'quiz':
      return <QuestionSession questions={quiz} title={`${title} · Trắc nghiệm`} trackSrs={false} onExit={onExit} />;
    case 'match':
      return <MatchGame cards={cards} title={title} shuffle={options.shuffle} limit={options.limit} onExit={onExit} />;
    case 'practice':
      return <QuestionSession questions={practice} title={`${title} · Bài tập`} onExit={onExit} />;
  }
}
