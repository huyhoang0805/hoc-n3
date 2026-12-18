import React, { useMemo } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { useSrsStore } from '@/store/useSrsStore';
import { isDue } from '@/lib/srs';
import { cn } from '@/lib/utils';
import { getItemsByLevel, getLevelMeta } from '@/data/grammar';
import { urlToLevel } from '@/types';
import { KANJI_LIST } from '@/data/kanji';
import { COMPOUND_WORDS, compoundKey } from '@/data/compounds';
import { FOCUS_GRAMMAR, FOCUS_PARTICLES, focusKey } from '@/data/n3focus';
import { useAppStore } from '@/store/useAppStore';

const levelColors: Record<string, string> = {
  n5: 'text-green-400 border-green-500',
  n4: 'text-blue-400 border-blue-500',
  n3: 'text-rose-400 border-rose-500',
};

export function TabNav() {
  const router = useRouterState();
  const pathname = router.location.pathname;
  const learnedItems = useAppStore(s => s.learnedItems);

  const isKanji = pathname.startsWith('/kanji');
  const isGrammar = pathname.startsWith('/grammar');
  const isQuiz = pathname.startsWith('/quiz');
  const isReading = pathname.startsWith('/reading');
  const isTest = pathname.startsWith('/test');
  const isMinna = pathname.startsWith('/minna');
  const isVocab = pathname.startsWith('/vocab');
  const isN3Focus = pathname.startsWith('/n3');
  const isCourse = pathname.startsWith('/course');

  const srsItems = useSrsStore(s => s.items);
  const courseDue = useMemo(() => {
    const now = Date.now();
    let n = 0;
    for (const [key, state] of Object.entries(srsItems)) if (isDue(state, now) && key.startsWith('c:')) n++;
    return n;
  }, [srsItems]);

  const kanjiLearned = KANJI_LIST.filter(k => learnedItems.includes(k.id)).length;
  const compoundLearned = COMPOUND_WORDS.filter(w => learnedItems.includes(compoundKey(w.id))).length;
  const focusTotal = FOCUS_GRAMMAR.length + FOCUS_PARTICLES.length;
  const focusLearned =
    FOCUS_GRAMMAR.filter(g => learnedItems.includes(focusKey(g.id))).length +
    FOCUS_PARTICLES.filter(p => learnedItems.includes(focusKey(p.id))).length;

  return (
    <div className="sticky top-16 z-40 border-b border-line bg-canvas/95 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav className="flex gap-0.5 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          {/* Khoá N3 theo bài + ôn tập lặp lại ngắt quãng */}
          <Link
            to="/course"
            className={cn(
              'flex items-center gap-1.5 px-3 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all',
              isCourse
                ? 'text-primary border-primary bg-surface/60'
                : 'text-muted border-transparent hover:text-ink hover:border-faint'
            )}
          >
            <span>📘</span>
            <span>Khoá N3</span>
            {courseDue > 0 && (
              <span className="rounded-full bg-good/15 px-1.5 text-xs font-semibold text-good">{courseDue}</span>
            )}
          </Link>
          {isCourse && (
            <Link
              to="/course/review"
              search={{ mode: 'cards' }}
              className={cn(
                'flex items-center gap-1.5 px-3 py-3 text-xs font-medium border-b-2 whitespace-nowrap transition-all',
                pathname === '/course/review'
                  ? 'text-primary border-primary bg-surface/60'
                  : 'text-faint border-transparent hover:text-ink hover:border-faint'
              )}
            >
              🔁 Ôn tập
            </Link>
          )}
          {isCourse && (
            <Link
              to="/course/study"
              className={cn(
                'flex items-center gap-1.5 px-3 py-3 text-xs font-medium border-b-2 whitespace-nowrap transition-all',
                pathname === '/course/study'
                  ? 'text-primary border-primary bg-surface/60'
                  : 'text-faint border-transparent hover:text-ink hover:border-faint'
              )}
            >
              🧩 Tự chọn bài
            </Link>
          )}

          <div className="w-px bg-line my-2 mx-1" />

          {/* Grammar tabs */}
          {(['n5', 'n4', 'n3'] as const).map(level => {
            const isActive = pathname === `/grammar/${level}`;
            const dataLevel = urlToLevel(level);
            const items = getItemsByLevel(dataLevel);
            const meta = getLevelMeta(dataLevel);
            const learned = items.filter(i => learnedItems.includes(i.id)).length;
            return (
              <Link
                key={level}
                to={'/grammar/$level' as any}
                params={{ level }}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all',
                  isActive
                    ? `${levelColors[level]} bg-surface/60`
                    : 'text-muted border-transparent hover:text-ink hover:border-faint'
                )}
              >
                <span>{meta.badge}</span>
                <span>{meta.label}</span>
                <span className="text-xs text-faint">{learned}/{items.length}</span>
              </Link>
            );
          })}

          {/* Divider */}
          <div className="w-px bg-line my-2 mx-1" />

          {/* Kanji tab */}
          <Link
            to={'/kanji/' as any}
            className={cn(
              'flex items-center gap-1.5 px-3 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all',
              isKanji
                ? 'text-yellow-400 border-yellow-500 bg-surface/60'
                : 'text-muted border-transparent hover:text-ink hover:border-faint'
            )}
          >
            <span>🈳</span>
            <span>Kanji</span>
            <span className="text-xs text-faint">{kanjiLearned}/{KANJI_LIST.length}</span>
          </Link>

          {isKanji && (
            <>
              <Link
                to={'/kanji/flashcard' as any}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-3 text-xs font-medium border-b-2 whitespace-nowrap transition-all',
                  pathname === '/kanji/flashcard'
                    ? 'text-purple-400 border-purple-500 bg-surface/60'
                    : 'text-faint border-transparent hover:text-ink hover:border-faint'
                )}
              >
                🃏 Flashcard
              </Link>
              <Link
                to={'/kanji/quiz' as any}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-3 text-xs font-medium border-b-2 whitespace-nowrap transition-all',
                  pathname === '/kanji/quiz'
                    ? 'text-purple-400 border-purple-500 bg-surface/60'
                    : 'text-faint border-transparent hover:text-ink hover:border-faint'
                )}
              >
                ⚡ Quiz Kanji
              </Link>
            </>
          )}

          {/* Từ ghép (熟語) tab */}
          <Link
            to={'/vocab/' as any}
            className={cn(
              'flex items-center gap-1.5 px-3 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all',
              isVocab
                ? 'text-amber-400 border-amber-500 bg-surface/60'
                : 'text-muted border-transparent hover:text-ink hover:border-faint'
            )}
          >
            <span>🈴</span>
            <span>Từ ghép</span>
            <span className="text-xs text-faint">{compoundLearned}/{COMPOUND_WORDS.length}</span>
          </Link>

          {isVocab && (
            <Link
              to={'/vocab/quiz' as any}
              className={cn(
                'flex items-center gap-1.5 px-3 py-3 text-xs font-medium border-b-2 whitespace-nowrap transition-all',
                pathname === '/vocab/quiz'
                  ? 'text-purple-400 border-purple-500 bg-surface/60'
                  : 'text-faint border-transparent hover:text-ink hover:border-faint'
              )}
            >
              ⚡ Quiz
            </Link>
          )}

          {/* Trọng tâm N3 tab */}
          <Link
            to={'/n3/grammar' as any}
            className={cn(
              'flex items-center gap-1.5 px-3 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all',
              isN3Focus
                ? 'text-emerald-400 border-emerald-500 bg-surface/60'
                : 'text-muted border-transparent hover:text-ink hover:border-faint'
            )}
          >
            <span>🎯</span>
            <span>Trọng tâm N3</span>
            <span className="text-xs text-faint">{focusLearned}/{focusTotal}</span>
          </Link>

          {isN3Focus && (
            <>
              <Link
                to={'/n3/grammar' as any}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-3 text-xs font-medium border-b-2 whitespace-nowrap transition-all',
                  pathname === '/n3/grammar'
                    ? 'text-emerald-400 border-emerald-500 bg-surface/60'
                    : 'text-faint border-transparent hover:text-ink hover:border-faint'
                )}
              >
                📘 Ngữ pháp
              </Link>
              <Link
                to={'/n3/particles' as any}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-3 text-xs font-medium border-b-2 whitespace-nowrap transition-all',
                  pathname === '/n3/particles'
                    ? 'text-emerald-400 border-emerald-500 bg-surface/60'
                    : 'text-faint border-transparent hover:text-ink hover:border-faint'
                )}
              >
                🧩 Trợ từ
              </Link>
              <Link
                to={'/n3/quiz' as any}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-3 text-xs font-medium border-b-2 whitespace-nowrap transition-all',
                  pathname === '/n3/quiz'
                    ? 'text-purple-400 border-purple-500 bg-surface/60'
                    : 'text-faint border-transparent hover:text-ink hover:border-faint'
                )}
              >
                ⚡ Quiz
              </Link>
            </>
          )}

          {/* Minna tab */}
          <Link
            to={'/minna' as any}
            className={cn(
              'flex items-center gap-1.5 px-3 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all ml-auto',
              isMinna
                ? 'text-orange-400 border-orange-500 bg-surface/60'
                : 'text-muted border-transparent hover:text-ink hover:border-faint'
            )}
          >
            <span>📚</span>
            <span>Minna</span>
          </Link>

          {/* Test tab */}
          <Link
            to={'/test' as any}
            className={cn(
              'flex items-center gap-1.5 px-3 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all',
              isTest
                ? 'text-rose-400 border-rose-500 bg-surface/60'
                : 'text-muted border-transparent hover:text-ink hover:border-faint'
            )}
          >
            <span>📝</span>
            <span>Test N3</span>
          </Link>

          {/* Reading tab */}
          <Link
            to={'/reading' as any}
            className={cn(
              'flex items-center gap-1.5 px-3 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all',
              isReading
                ? 'text-cyan-400 border-cyan-500 bg-surface/60'
                : 'text-muted border-transparent hover:text-ink hover:border-faint'
            )}
          >
            <span>📖</span>
            <span>Đọc hiểu</span>
          </Link>

          {/* Quiz tab */}
          <Link
            to={'/quiz' as any}
            className={cn(
              'flex items-center gap-1.5 px-3 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all',
              isQuiz
                ? 'text-purple-400 border-purple-500 bg-surface/60'
                : 'text-muted border-transparent hover:text-ink hover:border-faint'
            )}
          >
            <span>⚡</span>
            <span>Quiz</span>
          </Link>
        </nav>
      </div>
    </div>
  );
}
