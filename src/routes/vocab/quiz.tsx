import { useState, useEffect, useCallback } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import {
  COMPOUND_WORDS,
  COMPOUND_TOPICS,
  getWordsByTopic,
  type CompoundWord,
} from '@/data/compounds';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/vocab/quiz')({
  component: VocabQuizPage,
});

const JP = { fontFamily: "'Noto Sans JP', sans-serif" } as const;

type QType = 'reading' | 'meaning' | 'word';
type Phase = 'setup' | 'playing' | 'result';

interface Question {
  word: CompoundWord;
  type: QType;
  promptIsJp: boolean;
  answerIsJp: boolean;
  prompt: string;
  answer: string;
  choices: string[];
  hint: string;
}

const TYPE_LABELS: [QType, string][] = [
  ['reading', '熟語 → Cách đọc'],
  ['meaning', '熟語 → Nghĩa'],
  ['word', 'Nghĩa → 熟語'],
];

function uniqShuffle(values: string[], count: number, exclude: string): string[] {
  const pool = [...new Set(values)].filter(v => v && v !== exclude).sort(() => Math.random() - 0.5);
  return pool.slice(0, count);
}

function generateQuestions(pool: CompoundWord[], types: QType[], count: number): Question[] {
  const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, count);
  return shuffled
    .map<Question>(w => {
      const type = types[Math.floor(Math.random() * types.length)];
      let prompt = '', answer = '', promptIsJp = false, answerIsJp = false;
      let distractors: string[] = [];

      if (type === 'reading') {
        prompt = w.word; promptIsJp = true; answer = w.reading; answerIsJp = true;
        distractors = uniqShuffle(COMPOUND_WORDS.map(x => x.reading), 3, answer);
      } else if (type === 'meaning') {
        prompt = w.word; promptIsJp = true; answer = w.meaning_vi;
        distractors = uniqShuffle(COMPOUND_WORDS.map(x => x.meaning_vi), 3, answer);
      } else {
        prompt = w.meaning_vi; answer = w.word; answerIsJp = true;
        distractors = uniqShuffle(COMPOUND_WORDS.map(x => x.word), 3, answer);
      }

      const choices = [...new Set([answer, ...distractors])].sort(() => Math.random() - 0.5);
      const hint = `${w.word}（${w.reading}）= ${w.meaning_vi} [${w.han_viet}]`;
      return { word: w, type, prompt, answer, choices, promptIsJp, answerIsJp, hint };
    })
    .filter(q => q.choices.length >= 2);
}

function VocabQuizPage() {
  const [phase, setPhase] = useState<Phase>('setup');
  const [selectedTopics, setSelectedTopics] = useState<Set<string>>(new Set());
  const [qTypes, setQTypes] = useState<Set<QType>>(new Set(['reading', 'meaning']));
  const [qCount, setQCount] = useState(15);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timer, setTimer] = useState(30);
  const [results, setResults] = useState<{ q: Question; correct: boolean; skipped: boolean }[]>([]);

  const poolFor = (topics: Set<string>) =>
    topics.size > 0 ? COMPOUND_WORDS.filter(w => topics.has(w.topic)) : COMPOUND_WORDS;

  const handleAnswer = useCallback((choice: string | null) => {
    if (selected !== null || phase !== 'playing') return;
    const q = questions[idx];
    const skipped = choice === null;
    const correct = !skipped && choice === q.answer;
    setSelected(choice ?? '__skip__');
    if (correct) { setScore(s => s + 1); setStreak(s => s + 1); } else { setStreak(0); }
    setResults(r => [...r, { q, correct, skipped }]);
    setTimeout(() => {
      if (idx + 1 >= questions.length) setPhase('result');
      else { setIdx(i => i + 1); setSelected(null); setTimer(30); }
    }, 1200);
  }, [selected, phase, questions, idx]);

  // Timer
  useEffect(() => {
    if (phase !== 'playing' || selected !== null) return;
    if (timer <= 0) { handleAnswer(null); return; }
    const t = setTimeout(() => setTimer(v => v - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, timer, selected, handleAnswer]);

  const start = () => {
    const pool = poolFor(selectedTopics);
    const types = Array.from(qTypes);
    if (types.length === 0 || pool.length < 4) return;
    setQuestions(generateQuestions(pool, types, qCount));
    setIdx(0); setSelected(null); setScore(0); setStreak(0); setTimer(30); setResults([]);
    setPhase('playing');
  };

  const toggleTopic = (c: string) => setSelectedTopics(s => {
    const n = new Set(s); n.has(c) ? n.delete(c) : n.add(c); return n;
  });
  const toggleType = (t: QType) => setQTypes(s => {
    const n = new Set(s); n.has(t) ? n.delete(t) : n.add(t); return n;
  });

  // ---- Setup ----
  if (phase === 'setup') {
    const pool = poolFor(selectedTopics);
    return (
      <div className="max-w-lg mx-auto px-4 py-6">
        <div className="text-center mb-6">
          <div className="text-3xl mb-2">⚡</div>
          <h2 className="text-xl font-black">Quiz Từ ghép N3</h2>
          <p className="text-sm text-slate-400 mt-1">Luyện đọc & nghĩa 熟語 hay gặp trong đề</p>
        </div>

        <div className="bg-slate-800 border border-slate-700 rounded-xl p-3 mb-3 text-center">
          <div className="text-2xl font-black text-purple-400">{pool.length}</div>
          <div className="text-xs text-slate-500">từ trong phạm vi đã chọn</div>
        </div>

        {/* Types */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-3">
          <h3 className="text-sm font-bold mb-3">📝 Loại câu hỏi</h3>
          <div className="grid grid-cols-1 gap-2">
            {TYPE_LABELS.map(([t, label]) => (
              <button key={t} onClick={() => toggleType(t)}
                className={cn('px-3 py-2 rounded-lg text-sm font-semibold border transition-all text-left',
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

        {/* Topics */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-4">
          <h3 className="text-sm font-bold mb-2">📚 Chủ đề <span className="text-slate-500 font-normal">(trống = tất cả)</span></h3>
          <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto">
            {COMPOUND_TOPICS.map(t => (
              <button key={t.code} onClick={() => toggleTopic(t.code)}
                className={cn('flex items-center gap-1.5 px-2 py-1.5 rounded text-xs border transition-all text-left',
                  selectedTopics.has(t.code) ? 'border-purple-500 bg-purple-900/20 text-slate-200' : 'border-slate-700 text-slate-400 hover:border-slate-600')}
              >
                <span>{t.icon}</span><span className="truncate">{t.name}</span>
                <span className="ml-auto text-slate-500">{getWordsByTopic(t.code).length}</span>
              </button>
            ))}
          </div>
        </div>

        <button onClick={start} disabled={qTypes.size === 0 || pool.length < 4}
          className="w-full py-3.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-bold text-base disabled:opacity-40 disabled:cursor-not-allowed hover:-translate-y-0.5 transition-all"
        >
          ⚡ Bắt đầu Quiz
        </button>
        <div className="text-center mt-3">
          <Link to={'/vocab/' as any} className="text-xs text-slate-500 hover:text-slate-300">← Về danh sách từ ghép</Link>
        </div>
      </div>
    );
  }

  // ---- Result ----
  if (phase === 'result') {
    const pct = questions.length ? Math.round((score / questions.length) * 100) : 0;
    const medal = pct >= 90 ? '🏆' : pct >= 70 ? '🥈' : pct >= 50 ? '🥉' : '📖';
    const wrong = results.filter(r => !r.correct);
    return (
      <div className="max-w-lg mx-auto px-4 py-6">
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 text-center mb-4">
          <span className="text-5xl block mb-2">{medal}</span>
          <div className="text-4xl font-black">{score}/{questions.length}</div>
          <div className="text-sm text-slate-400 mb-4">{pct}% chính xác</div>
          <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
            <div className="h-full bg-green-500 rounded-full" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="flex gap-2 mb-4">
          <button onClick={start} className="flex-1 py-2.5 rounded-xl font-semibold text-sm bg-purple-600 text-white hover:bg-purple-700">🔄 Thử lại</button>
          <button onClick={() => setPhase('setup')} className="flex-1 py-2.5 rounded-xl font-semibold text-sm border border-slate-700 text-slate-300 hover:border-slate-600">⚙ Cài đặt</button>
        </div>

        {wrong.length > 0 && (
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
            <h3 className="text-sm font-bold mb-3 text-rose-400">❌ Cần ôn lại ({wrong.length})</h3>
            {wrong.map((r, i) => (
              <div key={i} className="flex items-start gap-3 py-2 border-b border-slate-700 last:border-0">
                <div className="text-2xl font-bold shrink-0" style={JP}>{r.q.word.word}</div>
                <div className="min-w-0">
                  <div className="text-sm text-blue-400" style={JP}>{r.q.word.reading}</div>
                  <div className="text-xs font-bold uppercase text-amber-400">{r.q.word.han_viet}</div>
                  <div className="text-sm text-slate-300">{r.q.word.meaning_vi}</div>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="text-center mt-3">
          <Link to={'/vocab/' as any} className="text-xs text-slate-500 hover:text-slate-300">← Về danh sách từ ghép</Link>
        </div>
      </div>
    );
  }

  // ---- Playing ----
  const q = questions[idx];
  const timerColor = timer > 10 ? 'text-purple-400' : timer > 5 ? 'text-yellow-400' : 'text-rose-400';

  return (
    <div className="max-w-lg mx-auto px-4 py-5">
      <div className="flex items-center gap-2 mb-2 flex-wrap">
        <button onClick={() => setPhase('setup')} className="px-3 py-1 text-xs border border-slate-700 text-slate-400 rounded hover:border-rose-500 hover:text-rose-400 transition-colors">✕</button>
        <span className="flex-1 text-center text-sm text-slate-400"><strong className="text-slate-200">{idx + 1}</strong> / {questions.length}</span>
        <span className="text-xs text-green-400 font-bold">✓ {score}</span>
        {streak > 1 && <span className="text-xs text-yellow-400">🔥 {streak}</span>}
        <span className={cn('text-sm font-bold tabular-nums', timerColor)}>{timer}s</span>
      </div>

      <div className="h-1.5 bg-slate-700 rounded-full mb-4 overflow-hidden">
        <div className="h-full bg-gradient-to-r from-purple-600 to-purple-400 rounded-full transition-all" style={{ width: `${((idx + 1) / questions.length) * 100}%` }} />
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 mb-4 text-center min-h-[110px] flex flex-col items-center justify-center gap-2">
        <div className="text-xs text-slate-500">
          {q.type === 'reading' ? 'Từ này đọc thế nào?' : q.type === 'meaning' ? 'Từ này nghĩa là gì?' : 'Chọn từ ghép đúng'}
        </div>
        <div
          className={cn('font-extrabold leading-tight', q.promptIsJp ? 'text-[2.75rem]' : 'text-xl')}
          style={q.promptIsJp ? JP : undefined}
        >
          {q.prompt}
        </div>
      </div>

      <div className="flex flex-col gap-2 mb-3">
        {q.choices.map((choice, i) => {
          const answered = selected !== null;
          const isAnswer = choice === q.answer;
          const isSelected = selected === choice || (selected === '__skip__' && isAnswer);
          return (
            <button
              key={i}
              onClick={() => !answered && handleAnswer(choice)}
              disabled={answered}
              className={cn(
                'flex items-center gap-3 px-4 py-3 border rounded-xl text-left text-sm transition-all',
                !answered && 'border-slate-700 bg-slate-800 text-slate-200 hover:border-purple-500 hover:bg-purple-950/20',
                answered && isAnswer && 'border-green-500 bg-green-950/30',
                answered && isSelected && !isAnswer && 'border-rose-500 bg-rose-950/30'
              )}
            >
              <span className={cn('w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0',
                answered && isAnswer ? 'bg-green-500 text-black' : answered && isSelected && !isAnswer ? 'bg-rose-500 text-white' : 'bg-slate-700 text-slate-400')}>
                {String.fromCharCode(65 + i)}
              </span>
              <span className={cn(q.answerIsJp && 'font-semibold text-base')} style={q.answerIsJp ? JP : undefined}>{choice}</span>
            </button>
          );
        })}
      </div>

      <button onClick={() => handleAnswer(null)} className="w-full text-xs text-slate-500 hover:text-slate-300 py-1">Bỏ qua</button>

      {selected && (
        <div className={cn('mt-3 rounded-xl p-4', selected === '__skip__' ? 'bg-slate-700/30 border border-slate-600' : selected === q.answer ? 'bg-green-950/40 border border-green-700' : 'bg-rose-950/40 border border-rose-700')}>
          <div className={cn('font-bold mb-2', selected === '__skip__' ? 'text-slate-400' : selected === q.answer ? 'text-green-400' : 'text-rose-400')}>
            {selected === '__skip__' ? '⏭ Bỏ qua' : selected === q.answer ? '✓ Chính xác!' : '✗ Sai rồi!'}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-3xl font-black" style={JP}>{q.word.word}</span>
            <div>
              <div className="text-sm text-blue-400" style={JP}>{q.word.reading}</div>
              <div className="text-xs font-bold uppercase text-amber-400">{q.word.han_viet}</div>
              <div className="text-sm text-slate-300">{q.word.meaning_vi}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
