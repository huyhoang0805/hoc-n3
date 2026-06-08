import React, { useState, useEffect, useCallback } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { KANJI_GROUPS, KANJI_LIST, getKanjiByGroup } from '@/data/kanji';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/kanji/quiz')({
  component: KanjiQuizPage,
});

type QType = 'kanji-to-vi' | 'vi-to-kanji' | 'kanji-to-on' | 'kanji-to-kun';
type Phase = 'setup' | 'playing' | 'result';

interface Question {
  kanji: (typeof KANJI_LIST)[0];
  type: QType;
  prompt: string;
  answer: string;
  choices: string[];
}

function generateQuestions(
  pool: typeof KANJI_LIST,
  allKanji: typeof KANJI_LIST,
  types: QType[],
  count: number
): Question[] {
  const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, count);
  return shuffled.map(k => {
    const type = types[Math.floor(Math.random() * types.length)];
    let prompt = '';
    let answer = '';
    let choicePool: string[] = [];

    if (type === 'kanji-to-vi') {
      prompt = k.k;
      answer = k.vi.split(',')[0].trim();
      choicePool = allKanji
        .filter(x => x.id !== k.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map(x => x.vi.split(',')[0].trim());
    } else if (type === 'vi-to-kanji') {
      prompt = k.vi.split(',')[0].trim();
      answer = k.k;
      choicePool = allKanji
        .filter(x => x.id !== k.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map(x => x.k);
    } else if (type === 'kanji-to-on') {
      prompt = k.k;
      answer = k.on || k.kun;
      choicePool = allKanji
        .filter(x => x.id !== k.id && x.on)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map(x => x.on);
    } else {
      prompt = k.k;
      answer = k.kun || k.on;
      choicePool = allKanji
        .filter(x => x.id !== k.id && x.kun)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map(x => x.kun);
    }

    const choices = [...new Set([answer, ...choicePool])].slice(0, 4).sort(() => Math.random() - 0.5);
    return { kanji: k, type, prompt, answer, choices };
  }).filter(q => q.answer && q.choices.length >= 2);
}

function KanjiQuizPage() {
  const learnedItems = useAppStore(s => s.learnedItems);
  const toggleLearned = useAppStore(s => s.toggleLearned);

  const [phase, setPhase] = useState<Phase>('setup');
  const [selectedGroups, setSelectedGroups] = useState<Set<string>>(new Set());
  const [qTypes, setQTypes] = useState<Set<QType>>(new Set(['kanji-to-vi', 'vi-to-kanji']));
  const [qCount, setQCount] = useState(15);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [timer, setTimer] = useState(30);
  const [results, setResults] = useState<{ q: Question; correct: boolean; skipped: boolean }[]>([]);

  // Timer
  useEffect(() => {
    if (phase !== 'playing' || selected !== null) return;
    if (timer <= 0) { handleAnswer(null); return; }
    const t = setTimeout(() => setTimer(v => v - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, timer, selected]);

  const start = () => {
    const pool = selectedGroups.size > 0
      ? KANJI_LIST.filter(k => selectedGroups.has(k.g))
      : KANJI_LIST;
    const types = Array.from(qTypes) as QType[];
    if (types.length === 0 || pool.length < 4) return;
    const qs = generateQuestions(pool, KANJI_LIST, types, qCount);
    setQuestions(qs);
    setIdx(0);
    setSelected(null);
    setStreak(0);
    setScore(0);
    setTimer(30);
    setResults([]);
    setPhase('playing');
  };

  const handleAnswer = useCallback((choice: string | null) => {
    if (selected !== null || phase !== 'playing') return;
    const q = questions[idx];
    const skipped = choice === null;
    const correct = !skipped && choice === q.answer;
    setSelected(choice ?? '__skip__');
    if (correct) {
      setScore(s => s + 1);
      setStreak(s => s + 1);
    } else {
      setStreak(0);
    }
    setResults(r => [...r, { q, correct, skipped }]);

    setTimeout(() => {
      if (idx + 1 >= questions.length) {
        setPhase('result');
      } else {
        setIdx(i => i + 1);
        setSelected(null);
        setTimer(30);
      }
    }, 1200);
  }, [selected, phase, questions, idx]);

  const toggleGroup = (gid: string) => setSelectedGroups(s => {
    const n = new Set(s); n.has(gid) ? n.delete(gid) : n.add(gid); return n;
  });
  const toggleType = (t: QType) => setQTypes(s => {
    const n = new Set(s); n.has(t) ? n.delete(t) : n.add(t); return n;
  });

  if (phase === 'setup') {
    const pool = selectedGroups.size > 0 ? KANJI_LIST.filter(k => selectedGroups.has(k.g)) : KANJI_LIST;
    return (
      <div className="max-w-lg mx-auto px-4 py-6">
        <div className="text-center mb-6">
          <div className="text-3xl mb-2">⚡</div>
          <h2 className="text-xl font-black">Quiz Kanji</h2>
          <p className="text-sm text-slate-400 mt-1">Kiểm tra kiến thức kanji</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-3 text-center">
            <div className="text-2xl font-black text-purple-400">{pool.length}</div>
            <div className="text-xs text-slate-500">Kanji trong bộ</div>
          </div>
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-3 text-center">
            <div className="text-2xl font-black text-green-400">{pool.filter(k => learnedItems.includes(k.id)).length}</div>
            <div className="text-xs text-slate-500">Đã học</div>
          </div>
        </div>

        {/* Question types */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-3">
          <h3 className="text-sm font-bold mb-3">📝 Loại câu hỏi</h3>
          <div className="grid grid-cols-2 gap-2">
            {([
              ['kanji-to-vi', '漢字 → Nghĩa'],
              ['vi-to-kanji', 'Nghĩa → 漢字'],
              ['kanji-to-on', '漢字 → Âm On'],
              ['kanji-to-kun', '漢字 → Âm Kun'],
            ] as [QType, string][]).map(([t, label]) => (
              <button key={t} onClick={() => toggleType(t)}
                className={cn('px-3 py-2 rounded-lg text-xs font-semibold border transition-all text-left',
                  qTypes.has(t) ? 'bg-purple-900/30 border-purple-500 text-purple-300' : 'border-slate-700 text-slate-400 hover:border-slate-600')}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Count */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-3">
          <h3 className="text-sm font-bold mb-3">🔢 Số câu</h3>
          <div className="flex gap-2 flex-wrap">
            {[10, 15, 20, 30].map(n => (
              <button key={n} onClick={() => setQCount(n)}
                className={cn('px-4 py-1.5 rounded-lg text-sm font-semibold border transition-all',
                  qCount === n ? 'bg-purple-600 text-white border-purple-600' : 'border-slate-700 text-slate-400 hover:border-slate-600')}
              >{n}</button>
            ))}
          </div>
        </div>

        {/* Groups */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-4">
          <h3 className="text-sm font-bold mb-2">📚 Nhóm <span className="text-slate-500 font-normal">(trống = tất cả)</span></h3>
          <div className="grid grid-cols-2 gap-1 max-h-40 overflow-y-auto">
            {KANJI_GROUPS.map(g => (
              <button key={g.id} onClick={() => toggleGroup(g.id)}
                className={cn('flex items-center gap-1.5 px-2 py-1.5 rounded text-xs border transition-all',
                  selectedGroups.has(g.id) ? 'border-purple-500 bg-purple-900/20 text-slate-200' : 'border-slate-700 text-slate-400 hover:border-slate-600')}
              >
                <span>{g.icon}</span><span className="truncate">{g.name}</span>
              </button>
            ))}
          </div>
        </div>

        <button onClick={start} disabled={qTypes.size === 0 || pool.length < 4}
          className="w-full py-3.5 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl font-bold text-base disabled:opacity-40 disabled:cursor-not-allowed hover:-translate-y-0.5 transition-all"
        >
          ⚡ Bắt đầu Quiz
        </button>
      </div>
    );
  }

  if (phase === 'result') {
    const pct = Math.round((score / questions.length) * 100);
    const medal = pct >= 90 ? '🏆' : pct >= 70 ? '🥈' : pct >= 50 ? '🥉' : '📖';
    const wrong = results.filter(r => !r.correct && !r.skipped);
    return (
      <div className="max-w-lg mx-auto px-4 py-6">
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 text-center mb-4">
          <span className="text-5xl block mb-2">{medal}</span>
          <div className="text-4xl font-black">{score}/{questions.length}</div>
          <div className="text-sm text-slate-400 mb-4">{pct}% chính xác</div>
          <div className="h-2 bg-slate-700 rounded-full overflow-hidden mb-4">
            <div className="h-full bg-green-500 rounded-full" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="flex gap-2 mb-4">
          <button onClick={start} className="flex-1 py-2.5 rounded-xl font-semibold text-sm bg-purple-600 text-white hover:bg-purple-700">🔄 Thử lại</button>
          <button onClick={() => setPhase('setup')} className="flex-1 py-2.5 rounded-xl font-semibold text-sm border border-slate-700 text-slate-300 hover:border-slate-600">⚙ Cài đặt</button>
        </div>

        {wrong.length > 0 && (
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
            <h3 className="text-sm font-bold mb-3 text-rose-400">❌ Câu sai ({wrong.length})</h3>
            {wrong.map((r, i) => (
              <div key={i} className="flex items-start gap-3 py-2 border-b border-slate-700 last:border-0">
                <div className="text-2xl font-bold flex-shrink-0" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>{r.q.kanji.k}</div>
                <div>
                  <div className="text-sm font-semibold">{r.q.kanji.vi}</div>
                  <div className="text-xs text-slate-500" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
                    {r.q.kanji.on && <span className="text-orange-400 mr-2">音 {r.q.kanji.on}</span>}
                    {r.q.kanji.kun && <span className="text-green-400">訓 {r.q.kanji.kun}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="text-center mt-3">
          <Link to="/kanji/" className="text-xs text-slate-500 hover:text-slate-300">← Về danh sách kanji</Link>
        </div>
      </div>
    );
  }

  // Playing
  const q = questions[idx];
  const isJp = q.type === 'vi-to-kanji' || q.type === 'kanji-to-on' || q.type === 'kanji-to-kun';
  const promptIsJp = q.type === 'kanji-to-vi' || q.type === 'kanji-to-on' || q.type === 'kanji-to-kun';
  const timerColor = timer > 10 ? 'text-purple-400' : timer > 5 ? 'text-yellow-400' : 'text-rose-400';

  return (
    <div className="max-w-lg mx-auto px-4 py-5">
      {/* Top */}
      <div className="flex items-center gap-2 mb-2 flex-wrap">
        <button onClick={() => setPhase('setup')} className="px-3 py-1 text-xs border border-slate-700 text-slate-400 rounded hover:border-rose-500 hover:text-rose-400 transition-colors">✕</button>
        <span className="flex-1 text-center text-sm text-slate-400"><strong className="text-slate-200">{idx + 1}</strong> / {questions.length}</span>
        <span className="text-xs text-green-400 font-bold">✓ {score}</span>
        {streak > 1 && <span className="text-xs text-yellow-400">🔥 {streak}</span>}
        <span className={cn('text-sm font-bold tabular-nums', timerColor)}>{timer}s</span>
      </div>

      {/* Progress */}
      <div className="h-1.5 bg-slate-700 rounded-full mb-4 overflow-hidden">
        <div className="h-full bg-gradient-to-r from-purple-600 to-purple-400 rounded-full transition-all" style={{ width: `${((idx + 1) / questions.length) * 100}%` }} />
      </div>

      {/* Question */}
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 mb-4 text-center min-h-[100px] flex flex-col items-center justify-center gap-2">
        <div className="text-xs text-slate-500">
          {q.type === 'kanji-to-vi' ? 'Kanji này có nghĩa gì?' : q.type === 'vi-to-kanji' ? 'Chọn kanji đúng' : q.type === 'kanji-to-on' ? 'Âm On là gì?' : 'Âm Kun là gì?'}
        </div>
        <div
          className={cn('font-extrabold leading-none', promptIsJp ? 'text-[3rem]' : 'text-xl')}
          style={promptIsJp ? { fontFamily: "'Noto Sans JP', sans-serif" } : {}}
        >
          {q.prompt}
        </div>
      </div>

      {/* Choices */}
      <div className="flex flex-col gap-2 mb-3">
        {q.choices.map((choice, i) => {
          const isSelected = selected === choice || (selected === '__skip__' && choice === q.answer);
          const isAnswer = choice === q.answer;
          const answered = selected !== null;
          return (
            <button
              key={i}
              onClick={() => !answered && handleAnswer(choice)}
              disabled={answered}
              className={cn(
                'flex items-center gap-3 px-4 py-3 border rounded-xl text-left text-sm transition-all',
                !answered && 'hover:border-purple-500 hover:bg-purple-950/20',
                answered && isAnswer && 'border-green-500 bg-green-950/30',
                answered && isSelected && !isAnswer && 'border-rose-500 bg-rose-950/30',
                !answered && 'border-slate-700 bg-slate-800 text-slate-200'
              )}
            >
              <span className={cn(
                'w-6 h-6 rounded-full flex items-center justify-center text-xs font-black flex-shrink-0',
                answered && isAnswer ? 'bg-green-500 text-black' :
                answered && isSelected && !isAnswer ? 'bg-rose-500 text-white' : 'bg-slate-700 text-slate-400'
              )}>
                {String.fromCharCode(65 + i)}
              </span>
              <span
                className={cn(isJp && 'font-semibold text-base')}
                style={isJp ? { fontFamily: "'Noto Sans JP', sans-serif" } : {}}
              >
                {choice}
              </span>
            </button>
          );
        })}
      </div>

      <button onClick={() => handleAnswer(null)} className="w-full text-xs text-slate-500 hover:text-slate-300 py-1">Bỏ qua</button>

      {/* Feedback */}
      {selected && (
        <div className={cn('mt-3 rounded-xl p-4', selected === '__skip__' ? 'bg-slate-700/30 border border-slate-600' : selected === q.answer ? 'bg-green-950/40 border border-green-700' : 'bg-rose-950/40 border border-rose-700')}>
          <div className={cn('font-bold mb-2', selected === '__skip__' ? 'text-slate-400' : selected === q.answer ? 'text-green-400' : 'text-rose-400')}>
            {selected === '__skip__' ? '⏭ Bỏ qua' : selected === q.answer ? '✓ Chính xác!' : '✗ Sai rồi!'}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-3xl font-black" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>{q.kanji.k}</span>
            <div>
              <div className="font-semibold text-sm">{q.kanji.vi}</div>
              <div className="text-xs" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
                {q.kanji.on && <span className="text-orange-400 mr-2">音 {q.kanji.on}</span>}
                {q.kanji.kun && <span className="text-green-400">訓 {q.kanji.kun}</span>}
              </div>
            </div>
          </div>
          {q.kanji.tip && <div className="text-xs text-purple-300 italic mt-2">💡 {q.kanji.tip}</div>}
        </div>
      )}
    </div>
  );
}
