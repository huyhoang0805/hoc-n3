import { useMemo, type ReactNode } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import {
  COURSE_CHAPTER_NUMBERS,
  COURSE_INDEX,
  IS_SAMPLE_DATA,
  type CourseIndexChapter,
  type CourseIndexLesson,
} from '@/data/course';
import { ForgettingCurve } from '@/components/course/ForgettingCurve';
import { ThemeSwitcher } from '@/components/course/ThemeSwitcher';
import { isDue, retrievability, type SrsState } from '@/lib/srs';
import { cardKey, studyDayKey, studyStreak, useSrsStore } from '@/store/useSrsStore';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/course/')({
  component: CourseHome,
});

function lessonProgress(lesson: CourseIndexLesson, items: Record<string, SrsState>, now: number) {
  let learned = 0;
  let due = 0;
  for (const id of lesson.cardIds) {
    const s = items[cardKey(id)];
    if (s) learned++;
    if (isDue(s, now)) due++;
  }
  return { learned, due, total: lesson.cardIds.length };
}

function CourseHome() {
  const items = useSrsStore(s => s.items);
  const days = useSrsStore(s => s.days);
  const settings = useSrsStore(s => s.settings);
  const updateSettings = useSrsStore(s => s.updateSettings);

  const summary = useMemo(() => {
    const now = Date.now();
    const cardIds = COURSE_INDEX.chapters.flatMap(c => c.lessons.flatMap(l => l.cardIds));
    let dueCards = 0;
    let learned = 0;
    let recallSum = 0;
    for (const id of cardIds) {
      const s = items[cardKey(id)];
      if (!s) continue;
      learned++;
      recallSum += retrievability(s, now);
      if (isDue(s, now)) dueCards++;
    }
    let dueQuestions = 0;
    let wrongQuestions = 0;
    for (const [k, s] of Object.entries(items)) {
      if (!k.startsWith('q:')) continue;
      if (isDue(s, now)) dueQuestions++;
      if (s.phase !== 'review') wrongQuestions++;
    }
    return {
      now,
      totalCards: cardIds.length,
      learned,
      dueCards,
      dueQuestions,
      wrongQuestions,
      recall: learned ? Math.round((recallSum / learned) * 100) : null,
    };
  }, [items]);

  const today = days[studyDayKey()] ?? { reviews: 0, newCards: 0, correct: 0, wrong: 0 };
  const streak = studyStreak(days);
  const chapterByNo = new Map(COURSE_INDEX.chapters.map(c => [c.chapter, c]));
  const goalPct = Math.min(100, (today.newCards / settings.newPerDay) * 100);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Khoá N3 · học theo bài</h1>
          <p className="mt-1 text-sm text-muted">
            9 chương × 3 bài, mỗi bài gồm Chữ Hán, Từ vựng, Ngữ pháp. Thẻ và bài tập được lên lịch ôn theo đường cong lãng quên.
          </p>
        </div>
        <ThemeSwitcher />
      </div>

      {IS_SAMPLE_DATA && <SampleDataNotice />}

      <section className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile icon="🃏" label="Thẻ đến hạn ôn" value={summary.dueCards} accent="text-good" />
        <StatTile
          icon="🔁"
          label="Câu hỏi cần ôn"
          value={summary.dueQuestions}
          hint={summary.wrongQuestions ? `${summary.wrongQuestions} câu từng làm sai` : undefined}
          accent="text-warn"
        />
        <StatTile icon="🎯" label="Thẻ mới hôm nay" value={`${today.newCards}/${settings.newPerDay}`} hint={`${today.reviews} lượt ôn hôm nay`}>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-raised">
            <div className="h-full rounded-full bg-primary" style={{ width: `${goalPct}%` }} />
          </div>
        </StatTile>
        <StatTile
          icon="🔥"
          label="Chuỗi ngày học"
          value={streak}
          hint={summary.recall != null ? `Độ nhớ trung bình ~${summary.recall}%` : 'Chưa học thẻ nào'}
          accent="text-warn"
        />
      </section>

      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        <Link to="/course/review" search={{ mode: 'cards' }} className={summary.dueCards ? 'btn-good' : 'btn-ghost'}>
          🃏 Ôn thẻ đến hạn ({summary.dueCards})
        </Link>
        <Link to="/course/review" search={{ mode: 'questions' }} className={summary.dueQuestions ? 'btn-bad' : 'btn-ghost'}>
          🔁 Ôn câu sai ({summary.dueQuestions})
        </Link>
        <Link to="/course/study" className="btn-primary">
          🧩 Tự chọn & ghép nhiều bài
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="space-y-4">
          {COURSE_CHAPTER_NUMBERS.map(n => (
            <ChapterCard key={n} chapterNo={n} chapter={chapterByNo.get(n)} items={items} now={summary.now} />
          ))}
        </section>

        <aside className="space-y-4">
          <ForgettingCurve />
          <div className="panel p-4 text-sm">
            <h3 className="font-bold text-ink">Cài đặt</h3>
            <label className="mt-3 flex items-center justify-between gap-3 text-muted">
              Thẻ mới mỗi lượt học
              <select
                value={settings.newPerSession}
                onChange={e => updateSettings({ newPerSession: Number(e.target.value) })}
                className="rounded-lg border-2 border-line bg-surface px-2 py-1 text-ink"
              >
                {[5, 10, 15, 20, 30].map(n => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className="mt-3 flex items-center justify-between gap-3 text-muted">
              Mục tiêu thẻ mới mỗi ngày
              <select
                value={settings.newPerDay}
                onChange={e => updateSettings({ newPerDay: Number(e.target.value) })}
                className="rounded-lg border-2 border-line bg-surface px-2 py-1 text-ink"
              >
                {[10, 20, 30, 50].map(n => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className="mt-3 flex items-center justify-between gap-3 text-muted">
              Tự đọc phát âm khi lật thẻ
              <input
                type="checkbox"
                checked={settings.autoSpeak}
                onChange={e => updateSettings({ autoSpeak: e.target.checked })}
                className="h-4 w-4 accent-[rgb(var(--c-primary))]"
              />
            </label>
            <p className="mt-3 text-xs text-faint">
              Tiến độ lưu trong trình duyệt này. Đã học {summary.learned}/{summary.totalCards} thẻ.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}

function StatTile({
  icon,
  label,
  value,
  hint,
  accent,
  children,
}: {
  icon: string;
  label: string;
  value: string | number;
  hint?: string;
  accent?: string;
  children?: ReactNode;
}) {
  return (
    <div className="panel px-4 py-3">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-muted">
        <span>{icon}</span>
        {label}
      </div>
      <div className={cn('mt-1 text-3xl font-extrabold tabular-nums text-ink', accent)}>{value}</div>
      {hint && <div className="mt-0.5 text-xs text-faint">{hint}</div>}
      {children}
    </div>
  );
}

function ChapterCard({
  chapterNo,
  chapter,
  items,
  now,
}: {
  chapterNo: number;
  chapter: CourseIndexChapter | undefined;
  items: Record<string, SrsState>;
  now: number;
}) {
  if (!chapter) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-line px-5 py-4 text-faint">
        <span className="font-bold">Chương {chapterNo}</span> · chưa có dữ liệu
      </div>
    );
  }
  const progress = chapter.lessons.map(l => lessonProgress(l, items, now));
  const learned = progress.reduce((n, p) => n + p.learned, 0);
  const total = progress.reduce((n, p) => n + p.total, 0);
  const pct = total ? Math.round((learned / total) * 100) : 0;

  return (
    <div className="panel p-4">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-extrabold text-ink">Chương {chapterNo}</h2>
        <div className="h-2 w-28 overflow-hidden rounded-full bg-raised">
          <div className="h-full rounded-full bg-good" style={{ width: `${pct}%` }} />
        </div>
        <span className="text-xs font-semibold text-muted">
          {learned}/{total} thẻ
        </span>
        <div className="ml-auto flex flex-wrap gap-2">
          <Link
            to="/course/study"
            search={{ lessons: chapter.lessons.map(l => l.key).join(',') }}
            className="rounded-xl border-2 border-line px-3 py-1 text-xs font-semibold text-muted hover:border-primary hover:text-primary"
          >
            🧩 Học cả chương
          </Link>
          {chapter.testQuestions > 0 && (
            <Link
              to="/course/review"
              search={{ mode: 'test', chapter: chapterNo }}
              className="rounded-xl border-2 border-line px-3 py-1 text-xs font-semibold text-muted hover:border-primary hover:text-primary"
            >
              📝 Test chương ({chapter.testQuestions})
            </Link>
          )}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {chapter.lessons.map((l, i) => {
          const p = progress[i];
          const lessonPct = p.total ? (p.learned / p.total) * 100 : 0;
          return (
            <Link
              key={l.key}
              to="/course/$chapter/$bai"
              params={{ chapter: String(chapterNo), bai: String(l.bai) }}
              search={{ part: 'kanji' }}
              className="group rounded-2xl border-2 border-b-4 border-line bg-surface p-3 transition-colors hover:border-primary/60"
            >
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-ink">Bài {l.bai}</span>
                {p.due > 0 ? (
                  <span className="rounded-full bg-good/15 px-2 py-0.5 text-xs font-bold text-good">{p.due} đến hạn</span>
                ) : lessonPct === 100 ? (
                  <span className="text-xs font-bold text-good">✓ Đã học hết</span>
                ) : null}
              </div>
              <div className="mt-1 truncate text-xl tracking-wider text-ink">{l.kanjiPreview || '—'}</div>
              <div className="mt-1 truncate text-xs text-faint">{l.grammarTitles.join(' · ')}</div>
              <div className="mt-2 flex gap-3 text-xs font-semibold text-muted">
                <span>漢 {l.counts.kanji}</span>
                <span>語 {l.counts.vocab}</span>
                <span>文 {l.counts.grammar}</span>
                <span>✍️ {l.counts.questions}</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-raised">
                <div className="h-full rounded-full bg-good" style={{ width: `${lessonPct}%` }} />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function SampleDataNotice() {
  return (
    <div className="mb-6 rounded-2xl border-2 border-warn/40 bg-warn/10 p-4 text-sm text-ink">
      <p className="font-bold">Đang dùng dữ liệu mẫu (1 bài tự soạn).</p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted">
        <li>
          Mở <code>dungmori.com/khoa-hoc/jlpt-n3</code> (đã đăng nhập), mở DevTools → Console, dán nội dung file{' '}
          <code>scripts/dungmori-scraper.js</code> rồi Enter.
        </li>
        <li>
          Khi chạy xong, chạy <code>npm run import:dungmori -- --clipboard</code> trong repo (hoặc bỏ{' '}
          <code>--clipboard</code> nếu file <code>dungmori-n3-all.json</code> đã có trong Downloads).
        </li>
        <li>Khởi động lại <code>npm run dev</code>.</li>
      </ol>
    </div>
  );
}
