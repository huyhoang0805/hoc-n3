import React, { useState, useEffect } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight, Home, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { getLessonByNumber, MINNA_LESSONS, vocabId, lessonId } from '@/data/minna';
import { VocabTable } from '@/components/minna/VocabTable';
import { GrammarSection } from '@/components/minna/GrammarSection';
import { MinnaFlashcard } from '@/components/minna/MinnaFlashcard';
import { MinnaKanjiFlashcard } from '@/components/minna/MinnaKanjiFlashcard';
import { useAppStore } from '@/store/useAppStore';

type View = 'detail' | 'flashcard' | 'kanji';

export const Route = createFileRoute('/minna/$lessonId' as any)({
  component: LessonDetailPage,
});

function LessonDetailPage() {
  const { lessonId: lessonIdParam } = (Route as any).useParams() as { lessonId: string };
  const navigate = useNavigate();
  const learnedItems = useAppStore(s => s.learnedItems);
  const toggleLearned = useAppStore(s => s.toggleLearned);

  const lessonNo = parseInt(lessonIdParam, 10);
  const lesson = getLessonByNumber(lessonNo);
  const [view, setView] = useState<View>('detail');

  // Auto-mark lesson completed when 100% vocab learned
  useEffect(() => {
    if (!lesson) return;
    const allLearned = lesson.vocab.every((_, i) => learnedItems.includes(vocabId(lesson.lesson, i)));
    const lessonMarkId = lessonId(lesson.lesson);
    const lessonMarked = learnedItems.includes(lessonMarkId);
    if (allLearned && !lessonMarked && lesson.vocab.length > 0) {
      toggleLearned(lessonMarkId);
    } else if (!allLearned && lessonMarked) {
      toggleLearned(lessonMarkId);
    }
  }, [lesson, learnedItems, toggleLearned]);

  if (!lesson) {
    return (
      <main className="mx-auto max-w-3xl px-4 sm:px-6 py-12 text-center">
        <p className="text-slate-400 mb-4">Không tìm thấy bài {lessonIdParam}.</p>
        <Link to={'/minna' as any} className="text-purple-400 hover:text-purple-300 underline">
          ← Về danh sách 50 bài
        </Link>
      </main>
    );
  }

  const prevLesson = MINNA_LESSONS.find(l => l.lesson === lessonNo - 1);
  const nextLesson = MINNA_LESSONS.find(l => l.lesson === lessonNo + 1);
  const completed = learnedItems.includes(lessonId(lesson.lesson));
  const learnedCount = lesson.vocab.filter((_, i) => learnedItems.includes(vocabId(lesson.lesson, i))).length;

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="mb-5">
        <Link to={'/minna' as any} className="text-xs text-slate-500 hover:text-slate-300 inline-flex items-center gap-1 mb-2">
          <Home className="h-3 w-3" /> Danh sách 50 bài
        </Link>
        <div className="flex items-center gap-3 flex-wrap">
          <div className={cn(
            'flex h-12 w-12 items-center justify-center rounded-lg text-lg font-bold border',
            lesson.level === 'N5' ? 'border-green-700 text-green-400 bg-green-900/30' : 'border-blue-700 text-blue-400 bg-blue-900/30'
          )}>
            {lesson.lesson}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              Bài {lesson.lesson}
              <span className={cn(
                'text-xs px-2 py-0.5 rounded font-normal border',
                lesson.level === 'N5' ? 'border-green-700 text-green-400 bg-green-900/30' : 'border-blue-700 text-blue-400 bg-blue-900/30'
              )}>
                {lesson.level}
              </span>
              {completed && <CheckCircle2 className="h-5 w-5 text-emerald-400" />}
            </h1>
            <p className="text-sm text-slate-500">{lesson.book}</p>
          </div>
        </div>
      </div>

      {/* Nav prev/next + view toggle */}
      <div className="flex items-center gap-2 mb-5 flex-wrap">
        {prevLesson ? (
          <Link to={'/minna/$lessonId' as any} params={{ lessonId: String(prevLesson.lesson) }}>
            <Button variant="outline" size="sm">
              <ChevronLeft className="h-4 w-4" /> Bài {prevLesson.lesson}
            </Button>
          </Link>
        ) : <div />}

        <div className="flex gap-1 mx-auto">
          <button
            onClick={() => setView('detail')}
            className={cn(
              'px-4 py-1.5 rounded-lg text-sm font-medium transition-colors',
              view === 'detail' ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            )}
          >
            📖 Tài liệu
          </button>
          <button
            onClick={() => setView('flashcard')}
            className={cn(
              'px-4 py-1.5 rounded-lg text-sm font-medium transition-colors',
              view === 'flashcard' ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            )}
            disabled={lesson.vocab.length === 0}
          >
            🃏 Flashcard ({learnedCount}/{lesson.vocab.length})
          </button>
          <button
            onClick={() => setView('kanji')}
            className={cn(
              'px-4 py-1.5 rounded-lg text-sm font-medium transition-colors',
              view === 'kanji' ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            )}
            disabled={lesson.vocab.filter(v => !!v.kanji).length === 0}
          >
            🈳 Từ Kanji ({lesson.vocab.filter(v => !!v.kanji).length})
          </button>
        </div>

        {nextLesson ? (
          <Link to={'/minna/$lessonId' as any} params={{ lessonId: String(nextLesson.lesson) }}>
            <Button variant="outline" size="sm">
              Bài {nextLesson.lesson} <ChevronRight className="h-4 w-4" />
            </Button>
          </Link>
        ) : <div />}
      </div>

      {view === 'detail' && (
        <div className="space-y-5">
          <VocabTable lesson={lesson.lesson} vocab={lesson.vocab} />
          <GrammarSection grammar={lesson.grammar} />
        </div>
      )}

      {view === 'flashcard' && (
        <MinnaFlashcard
          lesson={lesson.lesson}
          vocab={lesson.vocab}
          onExit={() => setView('detail')}
        />
      )}

      {view === 'kanji' && (
        <MinnaKanjiFlashcard
          initialLessons={[lesson.lesson]}
          onExit={() => setView('detail')}
        />
      )}
    </main>
  );
}
