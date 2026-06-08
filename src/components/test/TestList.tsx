import React from 'react';
import { Link } from '@tanstack/react-router';
import { Play, Clock, FileText } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { TEST_SETS } from '@/data/grammar-tests';
import { cn } from '@/lib/utils';

export function TestList() {
  return (
    <div className="space-y-4">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white mb-1">📝 Bài tập ngữ pháp N3</h1>
        <p className="text-slate-400 text-sm">
          Test theo phong cách Mimikara: 30 câu/test, có giờ làm bài, nộp bài cuối nhận điểm + giải thích từng câu sai.
        </p>
      </div>

      <div className="grid gap-3">
        {TEST_SETS.map(test => {
          return (
            <Link
              key={test.id}
              to={'/test/$testId' as any}
              params={{ testId: test.id }}
              className="block"
            >
              <Card className="hover:border-rose-500 transition-colors cursor-pointer">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className={cn(
                    'flex h-12 w-12 items-center justify-center rounded-lg text-xl font-bold shrink-0',
                    'bg-rose-900/40 text-rose-400 border border-rose-700'
                  )}>
                    <FileText className="h-6 w-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-bold text-white">{test.title}</h3>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <FileText className="h-3.5 w-3.5" />
                        {test.questionCount} câu
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {test.durationMinutes} phút
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-rose-900/40 text-rose-300 border border-rose-700">
                        {test.level}
                      </span>
                    </div>
                  </div>
                  <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-sm font-medium hover:bg-rose-700 transition-colors shrink-0">
                    <Play className="h-4 w-4" />
                    Bắt đầu
                  </button>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
