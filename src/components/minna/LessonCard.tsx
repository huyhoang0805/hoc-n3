import React from 'react';
import { Link } from '@tanstack/react-router';
import { BookOpen, FileText, CheckCircle2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import { vocabId, lessonId } from '@/data/minna';
import type { MinnaLesson } from '@/data/minna';

interface LessonCardProps {
  lesson: MinnaLesson;
}

export function LessonCard({ lesson }: LessonCardProps) {
  const learnedItems = useAppStore(s => s.learnedItems);
  const learnedVocab = lesson.vocab.filter((_, i) => learnedItems.includes(vocabId(lesson.lesson, i))).length;
  const completed = learnedItems.includes(lessonId(lesson.lesson));
  const pct = lesson.vocab_count ? Math.round((learnedVocab / lesson.vocab_count) * 100) : 0;
  const levelColor = lesson.level === 'N5' ? 'border-green-700 text-green-400 bg-green-900/30' : 'border-blue-700 text-blue-400 bg-blue-900/30';

  return (
    <Link to={'/minna/$lessonId' as any} params={{ lessonId: String(lesson.lesson) }}>
      <Card className={cn('hover:border-purple-500 transition-colors cursor-pointer h-full', completed && 'opacity-80')}>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className={cn('flex h-10 w-10 items-center justify-center rounded-lg text-base font-bold border', levelColor)}>
                {lesson.lesson}
              </div>
              <div>
                <p className="text-sm font-bold text-white">Bài {lesson.lesson}</p>
                <p className="text-xs text-slate-500">{lesson.level}</p>
              </div>
            </div>
            {completed && <CheckCircle2 className="h-5 w-5 text-emerald-400" />}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <FileText className="h-3.5 w-3.5" />
              {lesson.vocab_count} từ
            </span>
            <span className="flex items-center gap-1">
              <BookOpen className="h-3.5 w-3.5" />
              {lesson.grammar_count} mẫu NP
            </span>
          </div>

          {/* Progress bar */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-slate-500">Đã thuộc</span>
              <span className="text-slate-400 font-semibold">{learnedVocab}/{lesson.vocab_count} ({pct}%)</span>
            </div>
            <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div
                className={cn('h-full transition-all', pct === 100 ? 'bg-emerald-500' : pct >= 50 ? 'bg-purple-500' : 'bg-slate-500')}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
