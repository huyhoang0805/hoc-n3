import { useMemo } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import {
  COURSE_CHAPTER_NUMBERS,
  COURSE_INDEX,
  IS_SAMPLE_DATA,
  type CourseIndexChapter,
  type CourseIndexLesson,
} from '@/data/course';
import { ForgettingCurve } from '@/components/course/ForgettingCurve';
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

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Khoá N3 · học theo bài</h1>
          <p className="mt-1 text-sm text-slate-400">
            9 chương × 3 bài, mỗi bài gồm Chữ Hán, Từ vựng, Ngữ pháp. Flashcard và bài tập được lên lịch ôn tự động theo đường cong lãng quên.
          </p>
        </div>
      </div>

      {IS_SAMPLE_DATA && <SampleDataNotice />}

      <section className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Thẻ đến hạn ôn" value={summary.dueCards} accent="text-emerald-300" />
        <StatTile
          label="Câu hỏi cần ôn"
          value={summary.dueQuestions}
          hint={summary.wrongQuestions ? `${summary.wrongQuestions} câu từng làm sai` : undefined}
          accent="text-orange-300"
        />
        <StatTile label="Thẻ mới hôm nay" value={`${today.newCards}/${settings.newPerDay}`} hint={`${today.reviews} lượt ôn hôm nay`} />
        <StatTile
          label="Chuỗi ngày học"
          value={`${streak} 🔥`}
          hint={summary.recall != null ? `Độ nhớ trung bình ~${summary.recall}%` : 'Chưa học thẻ nào'}
        />
      </section>

      <div className="mb-8 flex flex-wrap gap-3">
        <Link
          to="/course/review"
          search={{ mode: 'cards' }}
          className={cn(
            'rounded-2xl px-5 py-3 font-semibold',
            summary.dueCards ? 'bg-emerald-600 text-white hover:bg-emerald-500' : 'bg-slate-800 text-slate-400 hover:bg-slate-700',
          )}
        >
          🃏 Ôn thẻ đến hạn ({summary.dueCards})
        </Link>
        <Link
          to="/course/review"
          search={{ mode: 'questions' }}
          className={cn(
            'rounded-2xl px-5 py-3 font-semibold',
            summary.dueQuestions ? 'bg-orange-600 text-white hover:bg-orange-500' : 'bg-slate-800 text-slate-400 hover:bg-slate-700',
          )}
        >
          🔁 Ôn câu sai & câu đến hạn ({summary.dueQuestions})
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
          <div className="rounded-2xl border border-slate-700 bg-slate-800/60 p-4 text-sm">
            <h3 className="font-semibold text-white">Cài đặt</h3>
            <label className="mt-3 flex items-center justify-between gap-3 text-slate-300">
              Thẻ mới mỗi lượt học
              <select
                value={settings.newPerSession}
                onChange={e => updateSettings({ newPerSession: Number(e.target.value) })}
                className="rounded-lg border border-slate-600 bg-slate-900 px-2 py-1"
              >
                {[5, 10, 15, 20, 30].map(n => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className="mt-3 flex items-center justify-between gap-3 text-slate-300">
              Mục tiêu thẻ mới mỗi ngày
              <select
                value={settings.newPerDay}
                onChange={e => updateSettings({ newPerDay: Number(e.target.value) })}
                className="rounded-lg border border-slate-600 bg-slate-900 px-2 py-1"
              >
                {[10, 20, 30, 50].map(n => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className="mt-3 flex items-center justify-between gap-3 text-slate-300">
              Tự đọc phát âm khi lật thẻ
              <input
                type="checkbox"
                checked={settings.autoSpeak}
                onChange={e => updateSettings({ autoSpeak: e.target.checked })}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>
            <p className="mt-3 text-xs text-slate-500">
              Tiến độ lưu trong trình duyệt này (localStorage). Đã học {summary.learned}/{summary.totalCards} thẻ.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}

function StatTile({ label, value, hint, accent }: { label: string; value: string | number; hint?: string; accent?: string }) {
  return (
    <div className="rounded-2xl border border-slate-700 bg-slate-800/60 px-4 py-3">
      <div className="text-xs text-slate-400">{label}</div>
      <div className={cn('mt-1 text-2xl font-bold tabular-nums text-white', accent)}>{value}</div>
      {hint && <div className="mt-0.5 text-xs text-slate-500">{hint}</div>}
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
      <div className="rounded-2xl border border-dashed border-slate-700 px-5 py-4 text-slate-500">
        <span className="font-semibold">Chương {chapterNo}</span> · chưa có dữ liệu
      </div>
    );
  }
  const progress = chapter.lessons.map(l => lessonProgress(l, items, now));
  const learned = progress.reduce((n, p) => n + p.learned, 0);
  const total = progress.reduce((n, p) => n + p.total, 0);
  const pct = total ? Math.round((learned / total) * 100) : 0;

  return (
    <div className="rounded-2xl border border-slate-700 bg-slate-800/40 p-4">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-bold text-white">Chương {chapterNo}</h2>
        <div className="h-1.5 w-32 overflow-hidden rounded-full bg-slate-700">
          <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
        </div>
        <span className="text-xs text-slate-400">
          {learned}/{total} thẻ
        </span>
        {chapter.testQuestions > 0 && (
          <Link
            to="/course/review"
            search={{ mode: 'test', chapter: chapterNo }}
            className="ml-auto rounded-lg border border-slate-600 px-3 py-1 text-xs text-slate-300 hover:border-slate-400"
          >
            📝 Test tổng hợp chương ({chapter.testQuestions} câu)
          </Link>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {chapter.lessons.map((l, i) => {
          const p = progress[i];
          return (
            <Link
              key={l.key}
              to="/course/$chapter/$bai"
              params={{ chapter: String(chapterNo), bai: String(l.bai) }}
              search={{ part: 'kanji' }}
              className="group rounded-xl border border-slate-700 bg-slate-900/60 p-3 transition-colors hover:border-emerald-600"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">Bài {l.bai}</span>
                {p.due > 0 && (
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-300">{p.due} đến hạn</span>
                )}
              </div>
              <div className="mt-1 truncate text-xl tracking-wider text-slate-200">{l.kanjiPreview || '—'}</div>
              <div className="mt-1 truncate text-xs text-slate-500">{l.grammarTitles.join(' · ')}</div>
              <div className="mt-2 flex gap-3 text-xs text-slate-400">
                <span>漢 {l.counts.kanji}</span>
                <span>語 {l.counts.vocab}</span>
                <span>文 {l.counts.grammar}</span>
                <span>❓ {l.counts.questions}</span>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-800">
                <div className="h-full bg-emerald-500" style={{ width: `${p.total ? (p.learned / p.total) * 100 : 0}%` }} />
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
    <div className="mb-6 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-100">
      <p className="font-semibold">Đang dùng dữ liệu mẫu (1 bài tự soạn).</p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-amber-100/90">
        <li>
          Mở <code>dungmori.com/khoa-hoc/jlpt-n3</code> (đã đăng nhập), mở DevTools → Console, dán nội dung file{' '}
          <code>scripts/dungmori-scraper.js</code> rồi Enter.
        </li>
        <li>
          Khi các file <code>dungmori-n3-chN.json</code> đã tải về Downloads, chạy <code>npm run import:dungmori</code> trong repo.
        </li>
        <li>Khởi động lại <code>npm run dev</code>.</li>
      </ol>
    </div>
  );
}
