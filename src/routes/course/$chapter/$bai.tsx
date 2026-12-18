import { useMemo, useState } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import {
  COURSE_INDEX,
  findLesson,
  PART_ICON,
  PART_LABEL,
  partQuestions,
  useChapter,
  type CourseCard,
  type CoursePart,
  type CoursePartData,
  type CourseQuestion,
} from '@/data/course';
import { FlashcardSession } from '@/components/course/FlashcardSession';
import type { FlashcardMode } from '@/lib/course-queue';
import { QuestionSession } from '@/components/course/QuestionSession';
import { RichText } from '@/components/course/RichText';
import { formatDuration, isDue, phaseLabel, retrievability, type SrsState } from '@/lib/srs';
import { cardKey, questionKey, useSrsStore } from '@/store/useSrsStore';
import { cn } from '@/lib/utils';

const PARTS: CoursePart[] = ['kanji', 'vocab', 'grammar'];

export const Route = createFileRoute('/course/$chapter/$bai')({
  validateSearch: (search: Record<string, unknown>): { part: CoursePart } => ({
    part: search.part === 'vocab' || search.part === 'grammar' ? search.part : 'kanji',
  }),
  component: LessonPage,
});

type Session =
  | { kind: 'cards'; title: string; cards: CourseCard[]; mode: FlashcardMode }
  | { kind: 'questions'; title: string; questions: CourseQuestion[] };

function LessonPage() {
  const { chapter: chapterParam, bai: baiParam } = Route.useParams();
  const { part } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const chapterNo = Number(chapterParam);
  const baiNo = Number(baiParam);
  const { data: chapter, loading } = useChapter(chapterNo);
  const lesson = findLesson(chapter, baiNo);
  const items = useSrsStore(s => s.items);
  const newPerSession = useSrsStore(s => s.settings.newPerSession);
  const [session, setSession] = useState<Session | null>(null);

  const neighbours = useMemo(() => {
    const flat = COURSE_INDEX.chapters.flatMap(c => c.lessons.map(l => ({ chapter: c.chapter, bai: l.bai })));
    const i = flat.findIndex(x => x.chapter === chapterNo && x.bai === baiNo);
    return { prev: i > 0 ? flat[i - 1] : undefined, next: i >= 0 ? flat[i + 1] : undefined };
  }, [chapterNo, baiNo]);

  if (loading) return <main className="mx-auto max-w-5xl px-4 py-12 text-center text-slate-400">Đang tải bài học…</main>;
  if (!lesson) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 text-center">
        <p className="text-slate-400">
          Chưa có dữ liệu cho Chương {chapterNo} · Bài {baiNo}.
        </p>
        <Link to="/course" className="mt-4 inline-block text-emerald-400 underline">
          ← Về Khoá N3
        </Link>
      </main>
    );
  }

  const title = `Chương ${chapterNo} · Bài ${baiNo}`;

  if (session) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {session.kind === 'cards' ? (
          <FlashcardSession
            cards={session.cards}
            title={session.title}
            mode={session.mode}
            newLimit={newPerSession}
            onExit={() => setSession(null)}
          />
        ) : (
          <QuestionSession questions={session.questions} title={session.title} onExit={() => setSession(null)} />
        )}
      </main>
    );
  }

  const data = lesson[part];

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <Link to="/course" className="text-slate-400 hover:text-white">
          ← Khoá N3
        </Link>
        <span className="text-slate-600">/</span>
        <span className="font-semibold text-white">{title}</span>
        <div className="ml-auto flex gap-2">
          {neighbours.prev && (
            <Link
              to="/course/$chapter/$bai"
              params={{ chapter: String(neighbours.prev.chapter), bai: String(neighbours.prev.bai) }}
              search={{ part }}
              className="rounded-lg border border-slate-700 px-3 py-1 text-slate-300 hover:border-slate-500"
            >
              ‹ Bài trước
            </Link>
          )}
          {neighbours.next && (
            <Link
              to="/course/$chapter/$bai"
              params={{ chapter: String(neighbours.next.chapter), bai: String(neighbours.next.bai) }}
              search={{ part }}
              className="rounded-lg border border-slate-700 px-3 py-1 text-slate-300 hover:border-slate-500"
            >
              Bài sau ›
            </Link>
          )}
        </div>
      </div>

      <div className="mb-5 flex gap-1 rounded-2xl bg-slate-800/60 p-1">
        {PARTS.map(p => {
          const cards = lesson[p].cards;
          const due = cards.filter(c => isDue(items[cardKey(c.id)], Date.now())).length;
          return (
            <button
              key={p}
              onClick={() => navigate({ search: { part: p } })}
              className={cn(
                'flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                part === p ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200',
              )}
            >
              <span className="text-base">{PART_ICON[p]}</span>
              {PART_LABEL[p]}
              <span className="text-xs font-normal text-slate-400">{cards.length}</span>
              {due > 0 && <span className="rounded-full bg-emerald-500/20 px-1.5 text-xs text-emerald-300">{due}</span>}
            </button>
          );
        })}
      </div>

      <PartPanel
        part={part}
        data={data}
        items={items}
        newPerSession={newPerSession}
        title={`${title} · ${PART_LABEL[part]}`}
        onStart={setSession}
      />
    </main>
  );
}

function PartPanel({
  part,
  data,
  items,
  newPerSession,
  title,
  onStart,
}: {
  part: CoursePart;
  data: CoursePartData;
  items: Record<string, SrsState>;
  newPerSession: number;
  title: string;
  onStart: (s: Session) => void;
}) {
  const now = Date.now();
  const stateOf = (c: CourseCard) => items[cardKey(c.id)];
  const fresh = data.cards.filter(c => !stateOf(c)).length;
  const due = data.cards.filter(c => isDue(stateOf(c), now)).length;
  const learned = data.cards.length - fresh;
  const questions = partQuestions(data);
  const wrongCount = questions.filter(q => {
    const s = items[questionKey(q.id)];
    return s && s.phase !== 'review';
  }).length;

  const startCards = () => {
    const canStudy = due > 0 || fresh > 0;
    onStart({ kind: 'cards', title, cards: data.cards, mode: canStudy ? 'study' : 'cram' });
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-700 bg-slate-800/60 p-4">
          <div className="text-sm font-semibold text-white">🃏 Flashcard</div>
          <div className="mt-1 text-xs text-slate-400">
            Đã học {learned}/{data.cards.length} · {due} thẻ đến hạn · {fresh} thẻ mới
          </div>
          <button
            onClick={startCards}
            disabled={data.cards.length === 0}
            className="mt-3 w-full rounded-xl bg-emerald-600 py-2.5 font-semibold text-white hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-500"
          >
            {due > 0 || fresh > 0
              ? `Học thẻ (${due} ôn + ${Math.min(fresh, newPerSession)} mới)`
              : learned > 0
                ? 'Ôn sớm các thẻ sắp quên'
                : 'Chưa có thẻ'}
          </button>
        </div>
        <div className="rounded-2xl border border-slate-700 bg-slate-800/60 p-4">
          <div className="text-sm font-semibold text-white">✍️ Bài tập</div>
          <div className="mt-1 text-xs text-slate-400">
            {questions.length} câu{wrongCount > 0 && <span className="text-orange-300"> · {wrongCount} câu đang ôn lại</span>}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() => onStart({ kind: 'questions', title, questions: data.units.flatMap(u => u.questions) })}
              disabled={data.units.every(u => u.questions.length === 0)}
              className="flex-1 rounded-xl bg-sky-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-500"
            >
              Luyện tất cả ({data.units.reduce((n, u) => n + u.questions.length, 0)})
            </button>
            {data.tests.map(t => (
              <button
                key={t.id}
                onClick={() => onStart({ kind: 'questions', title: `${title} · ${t.title}`, questions: t.questions })}
                className="flex-1 rounded-xl border border-slate-600 px-3 py-2.5 text-sm font-semibold text-slate-200 hover:border-slate-400"
              >
                📝 {t.title} ({t.questions.length})
              </button>
            ))}
          </div>
        </div>
      </div>

      {data.units.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-slate-300">
            {part === 'grammar' ? 'Mẫu ngữ pháp' : 'Bài giảng'} · bài tập theo từng video
          </h3>
          <div className="divide-y divide-slate-800 overflow-hidden rounded-2xl border border-slate-700">
            {data.units.map(u => {
              const done = u.questions.filter(q => items[questionKey(q.id)]).length;
              const wrong = u.questions.filter(q => {
                const s = items[questionKey(q.id)];
                return s && s.phase !== 'review';
              }).length;
              return (
                <div key={u.id} className="flex items-center gap-3 bg-slate-800/40 px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-white">{u.title}</div>
                    <div className="text-xs text-slate-500">
                      {u.questions.length} câu · đã làm {done}
                      {wrong > 0 && <span className="text-orange-300"> · {wrong} câu sai cần ôn</span>}
                    </div>
                  </div>
                  <button
                    onClick={() => onStart({ kind: 'questions', title: `${title} · ${u.title}`, questions: u.questions })}
                    disabled={u.questions.length === 0}
                    className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm text-slate-200 hover:border-sky-500 disabled:opacity-40"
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
        <section>
          <h3 className="mb-2 text-sm font-semibold text-slate-300">Danh sách thẻ</h3>
          <div className={cn('grid gap-2', part === 'grammar' ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3')}>
            {data.cards.map(c => (
              <CardTile key={c.id} card={c} state={stateOf(c)} now={now} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function CardTile({ card, state, now }: { card: CourseCard; state: SrsState | undefined; now: number }) {
  const [open, setOpen] = useState(false);
  const due = isDue(state, now);
  const status = !state
    ? { text: 'Mới', cls: 'bg-slate-700 text-slate-300' }
    : due
      ? { text: 'Đến hạn', cls: 'bg-emerald-500/20 text-emerald-300' }
      : state.phase === 'review'
        ? { text: `ôn sau ${formatDuration(state.due - now)} · nhớ ~${Math.round(retrievability(state, now) * 100)}%`, cls: 'bg-sky-500/10 text-sky-300' }
        : { text: phaseLabel(state), cls: 'bg-orange-500/15 text-orange-300' };

  return (
    <button
      onClick={() => setOpen(o => !o)}
      className="rounded-xl border border-slate-700 bg-slate-800/50 p-3 text-left transition-colors hover:border-slate-500"
    >
      <div className="flex items-start gap-3">
        <RichText
          html={card.frontHtml}
          furigana={false}
          className={cn('shrink-0 font-bold text-white', card.part === 'kanji' ? 'text-4xl' : card.part === 'vocab' ? 'text-xl' : 'text-lg')}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {card.reading && <span className="text-emerald-300">{card.reading}</span>}
            {card.hanViet && <span className="font-semibold text-amber-300">{card.hanViet}</span>}
          </div>
          <RichText html={card.meaning} className="mt-0.5 text-sm text-slate-200" />
        </div>
      </div>
      <div className="mt-2">
        <span className={cn('rounded-full px-2 py-0.5 text-[11px]', status.cls)}>{status.text}</span>
      </div>
      {open && card.examples.length > 0 && (
        <ul className="mt-2 space-y-1.5 border-t border-slate-700 pt-2">
          {card.examples.map((ex, i) => (
            <li key={i}>
              <RichText html={ex.jp} className="text-sm text-slate-100" />
              {ex.vi && <RichText html={ex.vi} className="text-xs text-slate-400" />}
            </li>
          ))}
        </ul>
      )}
    </button>
  );
}
