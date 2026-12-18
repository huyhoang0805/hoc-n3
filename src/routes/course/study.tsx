import { useMemo, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import {
  PART_ICON,
  PART_LABEL,
  useAllChapters,
  useCourseIndex,
  type CourseCard,
  type CourseChapter,
  type CoursePart,
  type CourseQuestion,
} from '@/data/course';
import { ModePicker } from '@/components/course/ModePicker';
import { StudySession } from '@/components/course/StudySession';
import { isDue } from '@/lib/srs';
import type { StudyMode, StudyOptions } from '@/lib/study-modes';
import { cardKey, useSrsStore } from '@/store/useSrsStore';
import { cn } from '@/lib/utils';

const ALL_PARTS: CoursePart[] = ['kanji', 'vocab', 'grammar'];

export const Route = createFileRoute('/course/study')({
  validateSearch: (search: Record<string, unknown>): { lessons?: string; parts?: string } => ({
    lessons: typeof search.lessons === 'string' ? search.lessons : undefined,
    parts: typeof search.parts === 'string' ? search.parts : undefined,
  }),
  component: StudyBuilderPage,
});

function gather(chapters: CourseChapter[], lessonKeys: Set<string>, parts: Set<CoursePart>) {
  const cards: CourseCard[] = [];
  const questions: CourseQuestion[] = [];
  for (const ch of chapters) {
    for (const l of ch.lessons) {
      if (!lessonKeys.has(l.key)) continue;
      for (const p of ALL_PARTS) {
        if (!parts.has(p)) continue;
        cards.push(...l[p].cards);
        questions.push(...l[p].units.flatMap(u => u.questions));
      }
    }
  }
  return { cards, questions };
}

function StudyBuilderPage() {
  const search = Route.useSearch();
  const { data: chapters, loading } = useAllChapters();
  const courseIndex = useCourseIndex();
  const items = useSrsStore(s => s.items);
  const newPerSession = useSrsStore(s => s.settings.newPerSession);

  const [selected, setSelected] = useState<Set<string>>(
    () => new Set((search.lessons ?? '').split(',').filter(Boolean)),
  );
  const [parts, setParts] = useState<Set<CoursePart>>(() => {
    const fromUrl = (search.parts ?? '').split(',').filter((p): p is CoursePart => ALL_PARTS.includes(p as CoursePart));
    return new Set(fromUrl.length ? fromUrl : ALL_PARTS);
  });
  const [session, setSession] = useState<{ mode: StudyMode; options: StudyOptions; cards: CourseCard[]; questions: CourseQuestion[] } | null>(null);

  const pool = useMemo(() => gather(chapters ?? [], selected, parts), [chapters, selected, parts]);
  const now = Date.now();
  const due = pool.cards.filter(c => isDue(items[cardKey(c.id)], now)).length;
  const fresh = pool.cards.filter(c => !items[cardKey(c.id)]).length;

  const toggle = <T,>(set: Set<T>, value: T) => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    return next;
  };
  const allKeys = courseIndex.chapters.flatMap(c => c.lessons.map(l => l.key));
  const label = selected.size === 1 ? `Chương ${[...selected][0].replace(/^c(\d+)b(\d+)$/, '$1 · Bài $2')}` : `${selected.size} bài`;

  if (session) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <StudySession
          mode={session.mode}
          options={session.options}
          cards={session.cards}
          questions={session.questions}
          title={label}
          newLimit={newPerSession}
          onExit={() => setSession(null)}
        />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <Link to="/course" className="text-sm font-semibold text-muted hover:text-ink">
        ← Khoá N3
      </Link>
      <h1 className="mt-2 text-2xl font-extrabold text-ink">Tự chọn & ghép nhiều bài</h1>
      <p className="mt-1 text-sm text-muted">
        Chọn các bài muốn ôn cùng lúc, chọn phần, rồi chọn cách học. Bật “Trộn” để thẻ của các bài xen lẫn nhau, giúp
        nhớ lâu hơn so với học lần lượt từng bài.
      </p>

      <section className="panel mt-5 p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 className="font-bold text-ink">1. Chọn bài</h2>
          <button onClick={() => setSelected(new Set(allKeys))} className="ml-auto text-sm font-semibold text-primary hover:underline">
            Chọn tất cả
          </button>
          <button onClick={() => setSelected(new Set())} className="text-sm font-semibold text-muted hover:underline">
            Bỏ chọn
          </button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {courseIndex.chapters.map(ch => {
            const keys = ch.lessons.map(l => l.key);
            const all = keys.every(k => selected.has(k));
            const some = keys.some(k => selected.has(k));
            return (
              <div key={ch.chapter} className={cn('rounded-xl border-2 p-2.5', some ? 'border-primary/40 bg-primary/5' : 'border-line')}>
                <button
                  onClick={() => {
                    const next = new Set(selected);
                    keys.forEach(k => (all ? next.delete(k) : next.add(k)));
                    setSelected(next);
                  }}
                  className="mb-2 flex w-full items-center gap-2 text-left text-sm font-bold text-ink"
                >
                  <span
                    className={cn(
                      'flex h-5 w-5 items-center justify-center rounded-md border-2 text-xs',
                      all ? 'border-primary bg-primary text-on-primary' : some ? 'border-primary text-primary' : 'border-line',
                    )}
                  >
                    {all ? '✓' : some ? '–' : ''}
                  </span>
                  Chương {ch.chapter}
                </button>
                <div className="flex flex-wrap gap-1.5">
                  {ch.lessons.map(l => (
                    <button
                      key={l.key}
                      onClick={() => setSelected(toggle(selected, l.key))}
                      title={l.kanjiPreview}
                      className={cn(
                        'rounded-lg border-2 px-2.5 py-1 text-sm font-semibold transition-colors',
                        selected.has(l.key) ? 'border-primary bg-primary text-on-primary' : 'border-line text-muted hover:text-ink',
                      )}
                    >
                      Bài {l.bai}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="panel mt-4 p-4">
        <h2 className="mb-3 font-bold text-ink">2. Chọn phần</h2>
        <div className="flex flex-wrap gap-2">
          {ALL_PARTS.map(p => (
            <button
              key={p}
              onClick={() => setParts(toggle(parts, p))}
              className={cn(
                'rounded-xl border-2 px-4 py-2 font-semibold transition-colors',
                parts.has(p) ? 'border-primary bg-primary/10 text-primary' : 'border-line text-muted hover:text-ink',
              )}
            >
              {PART_ICON[p]} {PART_LABEL[p]}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-4">
        <div className="mb-2 flex flex-wrap items-baseline gap-2">
          <h2 className="font-bold text-ink">3. Chọn cách học</h2>
          <span className="text-sm text-muted">
            {loading
              ? 'Đang tải dữ liệu…'
              : `${selected.size} bài · ${pool.cards.length} thẻ (${due} đến hạn, ${fresh} mới) · ${pool.questions.length} câu bài tập`}
          </span>
        </div>
        {selected.size === 0 || parts.size === 0 ? (
          <div className="panel p-6 text-center text-muted">Chọn ít nhất một bài và một phần.</div>
        ) : (
          <ModePicker
            cardCount={pool.cards.length}
            questionCount={pool.questions.length}
            dueCount={due}
            newCount={fresh}
            newPerSession={newPerSession}
            onStart={(mode, options) => setSession({ mode, options, cards: pool.cards, questions: pool.questions })}
          />
        )}
      </section>
    </main>
  );
}
