import { useMemo, useState } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import {
  findLesson,
  PART_ICON,
  PART_LABEL,
  useChapter,
  useCourseIndex,
  type CourseCard,
  type CourseLesson,
  type CoursePart,
  type CourseQuestion,
} from '@/data/course';
import { ModePicker } from '@/components/course/ModePicker';
import { QuestionSession } from '@/components/course/QuestionSession';
import { RichText } from '@/components/course/RichText';
import { StudySession } from '@/components/course/StudySession';
import { formatDuration, isDue, phaseLabel, retrievability, type SrsState } from '@/lib/srs';
import type { StudyMode, StudyOptions } from '@/lib/study-modes';
import { cardKey, questionKey, useSrsStore } from '@/store/useSrsStore';
import { cn } from '@/lib/utils';

type Tab = CoursePart | 'all';
const PARTS: CoursePart[] = ['kanji', 'vocab', 'grammar'];
const TABS: Tab[] = [...PARTS, 'all'];
const TAB_LABEL: Record<Tab, string> = { ...PART_LABEL, all: 'Cả bài' };
const TAB_ICON: Record<Tab, string> = { ...PART_ICON, all: '全' };

export const Route = createFileRoute('/course/$chapter/$bai')({
  validateSearch: (search: Record<string, unknown>): { part: Tab } => ({
    part: TABS.includes(search.part as Tab) ? (search.part as Tab) : 'kanji',
  }),
  component: LessonPage,
});

type Session =
  | { kind: 'mode'; mode: StudyMode; options: StudyOptions; title: string }
  | { kind: 'questions'; title: string; questions: CourseQuestion[] };

function partsOf(tab: Tab): CoursePart[] {
  return tab === 'all' ? PARTS : [tab];
}

function collect(lesson: CourseLesson, tab: Tab) {
  const parts = partsOf(tab).map(p => lesson[p]);
  return {
    cards: parts.flatMap(p => p.cards),
    unitQuestions: parts.flatMap(p => p.units.flatMap(u => u.questions)),
    units: parts.flatMap(p => p.units),
    tests: parts.flatMap(p => p.tests),
  };
}

function LessonPage() {
  const { chapter: chapterParam, bai: baiParam } = Route.useParams();
  const { part: tab } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const chapterNo = Number(chapterParam);
  const baiNo = Number(baiParam);
  const { data: chapter, loading } = useChapter(chapterNo);
  const lesson = findLesson(chapter, baiNo);
  const items = useSrsStore(s => s.items);
  const newPerSession = useSrsStore(s => s.settings.newPerSession);
  const [session, setSession] = useState<Session | null>(null);
  const courseIndex = useCourseIndex();

  const neighbours = useMemo(() => {
    const flat = courseIndex.chapters.flatMap(c => c.lessons.map(l => ({ chapter: c.chapter, bai: l.bai })));
    const i = flat.findIndex(x => x.chapter === chapterNo && x.bai === baiNo);
    return { prev: i > 0 ? flat[i - 1] : undefined, next: i >= 0 ? flat[i + 1] : undefined };
  }, [courseIndex, chapterNo, baiNo]);

  const data = useMemo(() => (lesson ? collect(lesson, tab) : null), [lesson, tab]);

  if (loading) return <main className="mx-auto max-w-5xl px-4 py-12 text-center text-muted">Đang tải bài học…</main>;
  if (!lesson || !data) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 text-center">
        <p className="text-muted">
          Chưa có dữ liệu cho Chương {chapterNo} · Bài {baiNo}.
        </p>
        <Link to="/course" className="mt-4 inline-block font-semibold text-primary underline">
          ← Về Khoá N3
        </Link>
      </main>
    );
  }

  const title = `Chương ${chapterNo} · Bài ${baiNo}`;
  const tabTitle = `${title} · ${TAB_LABEL[tab]}`;

  if (session) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {session.kind === 'mode' ? (
          <StudySession
            mode={session.mode}
            options={session.options}
            cards={data.cards}
            questions={data.unitQuestions}
            title={session.title}
            newLimit={newPerSession}
            onExit={() => setSession(null)}
          />
        ) : (
          <QuestionSession questions={session.questions} title={session.title} onExit={() => setSession(null)} />
        )}
      </main>
    );
  }

  const now = Date.now();
  const stateOf = (c: CourseCard) => items[cardKey(c.id)];
  const due = data.cards.filter(c => isDue(stateOf(c), now)).length;
  const fresh = data.cards.filter(c => !stateOf(c)).length;

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <Link to="/course" className="font-semibold text-muted hover:text-ink">
          ← Khoá N3
        </Link>
        <span className="text-faint">/</span>
        <span className="font-bold text-ink">{title}</span>
        <div className="ml-auto flex gap-2">
          {neighbours.prev && (
            <Link
              to="/course/$chapter/$bai"
              params={{ chapter: String(neighbours.prev.chapter), bai: String(neighbours.prev.bai) }}
              search={{ part: tab }}
              className="rounded-xl border-2 border-line px-3 py-1 font-semibold text-muted hover:text-ink"
            >
              ‹ Bài trước
            </Link>
          )}
          {neighbours.next && (
            <Link
              to="/course/$chapter/$bai"
              params={{ chapter: String(neighbours.next.chapter), bai: String(neighbours.next.bai) }}
              search={{ part: tab }}
              className="rounded-xl border-2 border-line px-3 py-1 font-semibold text-muted hover:text-ink"
            >
              Bài sau ›
            </Link>
          )}
        </div>
      </div>

      <div className="mb-5 grid grid-cols-4 gap-1 rounded-2xl bg-raised p-1">
        {TABS.map(t => {
          const cards = partsOf(t).flatMap(p => lesson[p].cards);
          const dueHere = cards.filter(c => isDue(items[cardKey(c.id)], now)).length;
          return (
            <button
              key={t}
              onClick={() => navigate({ search: { part: t } })}
              className={cn(
                'flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-sm font-bold transition-colors',
                tab === t ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink',
              )}
            >
              <span className="text-base">{TAB_ICON[t]}</span>
              <span className="hidden sm:inline">{TAB_LABEL[t]}</span>
              <span className="text-xs font-normal text-faint">{cards.length}</span>
              {dueHere > 0 && <span className="rounded-full bg-good/15 px-1.5 text-xs text-good">{dueHere}</span>}
            </button>
          );
        })}
      </div>

      <ModePicker
        key={tab}
        cardCount={data.cards.length}
        questionCount={data.unitQuestions.length}
        dueCount={due}
        newCount={fresh}
        newPerSession={newPerSession}
        onStart={(mode, options) => setSession({ kind: 'mode', mode, options, title: tabTitle })}
      />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {data.tests.map(t => (
          <button
            key={t.id}
            onClick={() => setSession({ kind: 'questions', title: `${title} · ${t.title}`, questions: t.questions })}
            className="btn-ghost py-2 text-sm"
          >
            📝 {t.title} ({t.questions.length})
          </button>
        ))}
        <Link
          to="/course/study"
          search={{ lessons: lesson.key, parts: partsOf(tab).join(',') }}
          className="ml-auto text-sm font-semibold text-primary hover:underline"
        >
          🧩 Ghép với bài khác →
        </Link>
      </div>

      {data.units.length > 0 && (
        <section className="mt-6">
          <h3 className="mb-2 text-sm font-bold text-muted">Bài tập theo từng video bài giảng</h3>
          <div className="panel divide-y divide-line overflow-hidden">
            {data.units.map(u => {
              const done = u.questions.filter(q => items[questionKey(q.id)]).length;
              const wrong = u.questions.filter(q => {
                const s = items[questionKey(q.id)];
                return s && s.phase !== 'review';
              }).length;
              return (
                <div key={u.id} className="flex items-center gap-3 px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-ink">{u.title}</div>
                    <div className="text-xs text-faint">
                      {u.questions.length} câu · đã làm {done}
                      {wrong > 0 && <span className="font-semibold text-warn"> · {wrong} câu sai cần ôn</span>}
                    </div>
                  </div>
                  {u.questions.length > 0 && done === u.questions.length && wrong === 0 && <span className="text-good">✓</span>}
                  <button
                    onClick={() => setSession({ kind: 'questions', title: `${title} · ${u.title}`, questions: u.questions })}
                    disabled={u.questions.length === 0}
                    className="rounded-xl border-2 border-line px-3 py-1.5 text-sm font-semibold text-ink hover:border-primary hover:text-primary disabled:opacity-40"
                  >
                    Luyện
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {data.cards.length > 0 && (
        <section className="mt-6">
          <h3 className="mb-2 text-sm font-bold text-muted">Danh sách thẻ ({data.cards.length})</h3>
          {partsOf(tab).map(p =>
            lesson[p].cards.length === 0 ? null : (
              <div key={p} className="mb-4">
                {tab === 'all' && <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-faint">{PART_LABEL[p]}</h4>}
                <div className={cn('grid gap-2', p === 'grammar' ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3')}>
                  {lesson[p].cards.map(c => (
                    <CardTile key={c.id} card={c} state={stateOf(c)} now={now} />
                  ))}
                </div>
              </div>
            ),
          )}
        </section>
      )}
    </main>
  );
}

function CardTile({ card, state, now }: { card: CourseCard; state: SrsState | undefined; now: number }) {
  const [open, setOpen] = useState(false);
  const due = isDue(state, now);
  const status = !state
    ? { text: 'Mới', cls: 'bg-raised text-muted' }
    : due
      ? { text: 'Đến hạn', cls: 'bg-good/15 text-good' }
      : state.phase === 'review'
        ? { text: `ôn sau ${formatDuration(state.due - now)} · nhớ ~${Math.round(retrievability(state, now) * 100)}%`, cls: 'bg-info/10 text-info' }
        : { text: phaseLabel(state), cls: 'bg-warn/15 text-warn' };

  return (
    <button onClick={() => setOpen(o => !o)} className="panel p-3 text-left transition-colors hover:border-primary/50">
      <div className="flex items-start gap-3">
        <RichText
          html={card.frontHtml}
          furigana={false}
          className={cn('shrink-0 font-bold text-ink', card.part === 'kanji' ? 'text-4xl' : card.part === 'vocab' ? 'text-xl' : 'text-lg')}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {card.reading && <span className="font-medium text-primary">{card.reading}</span>}
            {card.hanViet && <span className="font-bold text-warn">{card.hanViet}</span>}
          </div>
          <RichText html={card.meaning} className="mt-0.5 text-sm text-ink" />
        </div>
      </div>
      <div className="mt-2">
        <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', status.cls)}>{status.text}</span>
      </div>
      {open && card.examples.length > 0 && (
        <ul className="mt-2 space-y-1.5 border-t border-line pt-2">
          {card.examples.map((ex, i) => (
            <li key={i}>
              <RichText html={ex.jp} className="text-sm text-ink" />
              {ex.vi && <RichText html={ex.vi} className="text-xs text-muted" />}
            </li>
          ))}
        </ul>
      )}
    </button>
  );
}
