import { useState, useEffect, useCallback } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import {
  FOCUS_GRAMMAR,
  PARTICLE_FILL,
  type FocusGrammar,
} from '@/data/n3focus';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/n3/quiz')({
  component: N3QuizPage,
});

const JP = { fontFamily: "'Noto Sans JP', sans-serif" } as const;

type Mode = 'grammar' | 'particle' | 'mix';
type Phase = 'setup' | 'playing' | 'result';

interface Question {
  prompt: string;
  promptIsJp: boolean;
  answer: string;
  answerIsJp: boolean;
  choices: string[];
  question: string;
  explanation: string;
}

function pick<T>(arr: T[], n: number): T[] {
  return [...arr].sort(() => Math.random() - 0.5).slice(0, n);
}

function buildGrammarQ(g: FocusGrammar): Question {
  const usage = Math.random() < 0.5;
  if (usage) {
    // meaning -> title
    const distractors = pick(FOCUS_GRAMMAR.filter(x => x.id !== g.id), 3).map(x => x.title);
    return {
      question: 'Mẫu nào mang nghĩa này?',
      prompt: g.meaning_vi, promptIsJp: false,
      answer: g.title, answerIsJp: true,
      choices: [...new Set([g.title, ...distractors])].sort(() => Math.random() - 0.5),
      explanation: `${g.title}（${g.romaji}）= ${g.meaning_vi}. ${g.structure}`,
    };
  }
  // title -> meaning
  const distractors = pick(FOCUS_GRAMMAR.filter(x => x.id !== g.id), 3).map(x => x.meaning_vi);
  return {
    question: 'Mẫu này nghĩa là gì?',
    prompt: g.title, promptIsJp: true,
    answer: g.meaning_vi, answerIsJp: false,
    choices: [...new Set([g.meaning_vi, ...distractors])].sort(() => Math.random() - 0.5),
    explanation: `${g.title}（${g.romaji}）= ${g.meaning_vi}. ${g.structure}`,
  };
}

function buildParticleQ(item: typeof PARTICLE_FILL[number]): Question {
  return {
    question: 'Điền trợ từ thích hợp:',
    prompt: item.sentence, promptIsJp: true,
    answer: item.answer, answerIsJp: true,
    choices: [...item.options].sort(() => Math.random() - 0.5),
    explanation: item.explanation,
  };
}

function generate(mode: Mode, count: number): Question[] {
  let qs: Question[] = [];
  if (mode === 'grammar') {
    qs = pick(FOCUS_GRAMMAR, count).map(buildGrammarQ);
  } else if (mode === 'particle') {
    qs = pick(PARTICLE_FILL, count).map(buildParticleQ);
  } else {
    const half = Math.ceil(count / 2);
    qs = [
      ...pick(FOCUS_GRAMMAR, half).map(buildGrammarQ),
      ...pick(PARTICLE_FILL, count - half).map(buildParticleQ),
    ].sort(() => Math.random() - 0.5);
  }
  return qs.filter(q => q.choices.length >= 2).slice(0, count);
}

const MODES: [Mode, string, string][] = [
  ['grammar', '📘 Ngữ pháp', 'Nhận diện mẫu ↔ nghĩa'],
  ['particle', '🧩 Điền trợ từ', 'Khoét は/が/に/で... trong câu'],
  ['mix', '🎲 Trộn', 'Cả ngữ pháp lẫn trợ từ'],
];

function N3QuizPage() {
  const [phase, setPhase] = useState<Phase>('setup');
  const [mode, setMode] = useState<Mode>('grammar');
  const [qCount, setQCount] = useState(15);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timer, setTimer] = useState(30);
  const [results, setResults] = useState<{ q: Question; correct: boolean }[]>([]);

  const maxFor = (m: Mode) => m === 'grammar' ? FOCUS_GRAMMAR.length : m === 'particle' ? PARTICLE_FILL.length : FOCUS_GRAMMAR.length + PARTICLE_FILL.length;

  const handleAnswer = useCallback((choice: string | null) => {
    if (selected !== null || phase !== 'playing') return;
    const q = questions[idx];
    const correct = choice !== null && choice === q.answer;
    setSelected(choice ?? '__skip__');
    if (correct) { setScore(s => s + 1); setStreak(s => s + 1); } else { setStreak(0); }
    setResults(r => [...r, { q, correct }]);
    setTimeout(() => {
      if (idx + 1 >= questions.length) setPhase('result');
      else { setIdx(i => i + 1); setSelected(null); setTimer(30); }
    }, 1300);
  }, [selected, phase, questions, idx]);

  useEffect(() => {
    if (phase !== 'playing' || selected !== null) return;
    if (timer <= 0) { handleAnswer(null); return; }
    const t = setTimeout(() => setTimer(v => v - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, timer, selected, handleAnswer]);

  const start = () => {
    const qs = generate(mode, Math.min(qCount, maxFor(mode)));
    if (qs.length < 1) return;
    setQuestions(qs); setIdx(0); setSelected(null); setScore(0); setStreak(0); setTimer(30); setResults([]);
    setPhase('playing');
  };

  if (phase === 'setup') {
    return (
      <div className="max-w-lg mx-auto px-4 py-6">
        <div className="text-center mb-6">
          <div className="text-3xl mb-2">⚡</div>
          <h2 className="text-xl font-black">Quiz Trọng tâm N3</h2>
          <p className="text-sm text-slate-400 mt-1">Ngữ pháp bổ sung & điền trợ từ</p>
        </div>

        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-3">
          <h3 className="text-sm font-bold mb-3">🎯 Chế độ</h3>
          <div className="grid grid-cols-1 gap-2">
            {MODES.map(([m, label, desc]) => (
              <button key={m} onClick={() => setMode(m)}
                className={cn('px-3 py-2.5 rounded-lg border transition-all text-left',
                  mode === m ? 'bg-purple-900/30 border-purple-500' : 'border-slate-700 hover:border-slate-600')}>
                <div className={cn('text-sm font-semibold', mode === m ? 'text-purple-300' : 'text-slate-300')}>{label}</div>
                <div className="text-xs text-slate-500">{desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-4">
          <h3 className="text-sm font-bold mb-3">🔢 Số câu <span className="text-slate-500 font-normal">(tối đa {maxFor(mode)})</span></h3>
          <div className="flex gap-2 flex-wrap">
            {[10, 15, 20, 30].map(n => (
              <button key={n} onClick={() => setQCount(n)}
                className={cn('px-4 py-1.5 rounded-lg text-sm font-semibold border transition-all',
                  qCount === n ? 'bg-purple-600 text-white border-purple-600' : 'border-slate-700 text-slate-400 hover:border-slate-600')}>{n}</button>
            ))}
          </div>
        </div>

        <button onClick={start}
          className="w-full py-3.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-bold text-base hover:-translate-y-0.5 transition-all">
          ⚡ Bắt đầu Quiz
        </button>
        <div className="text-center mt-3">
          <Link to={'/n3/grammar' as any} className="text-xs text-slate-500 hover:text-slate-300">← Về ngữ pháp trọng tâm</Link>
        </div>
      </div>
    );
  }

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
          <div className="h-2 bg-slate-700 rounded-full overflow-hidden"><div className="h-full bg-green-500 rounded-full" style={{ width: `${pct}%` }} /></div>
        </div>
        <div className="flex gap-2 mb-4">
          <button onClick={start} className="flex-1 py-2.5 rounded-xl font-semibold text-sm bg-purple-600 text-white hover:bg-purple-700">🔄 Thử lại</button>
          <button onClick={() => setPhase('setup')} className="flex-1 py-2.5 rounded-xl font-semibold text-sm border border-slate-700 text-slate-300 hover:border-slate-600">⚙ Cài đặt</button>
        </div>
        {wrong.length > 0 && (
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
            <h3 className="text-sm font-bold mb-3 text-rose-400">❌ Cần ôn lại ({wrong.length})</h3>
            {wrong.map((r, i) => (
              <div key={i} className="py-2 border-b border-slate-700 last:border-0">
                <div className="text-sm" style={JP}>{r.q.prompt}</div>
                <div className="text-xs text-green-400 mt-0.5">✓ {r.q.answer}</div>
                <div className="text-xs text-slate-400 mt-0.5">{r.q.explanation}</div>
              </div>
            ))}
          </div>
        )}
        <div className="text-center mt-3">
          <Link to={'/n3/grammar' as any} className="text-xs text-slate-500 hover:text-slate-300">← Về ngữ pháp trọng tâm</Link>
        </div>
      </div>
    );
  }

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
        <div className="text-xs text-slate-500">{q.question}</div>
        <div className={cn('font-extrabold leading-snug', q.promptIsJp ? 'text-2xl sm:text-3xl' : 'text-lg')} style={q.promptIsJp ? JP : undefined}>{q.prompt}</div>
      </div>

      <div className="flex flex-col gap-2 mb-3">
        {q.choices.map((choice, i) => {
          const answered = selected !== null;
          const isAnswer = choice === q.answer;
          const isSelected = selected === choice || (selected === '__skip__' && isAnswer);
          return (
            <button key={i} onClick={() => !answered && handleAnswer(choice)} disabled={answered}
              className={cn('flex items-center gap-3 px-4 py-3 border rounded-xl text-left text-sm transition-all',
                !answered && 'border-slate-700 bg-slate-800 text-slate-200 hover:border-purple-500 hover:bg-purple-950/20',
                answered && isAnswer && 'border-green-500 bg-green-950/30',
                answered && isSelected && !isAnswer && 'border-rose-500 bg-rose-950/30')}>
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
          <div className={cn('font-bold mb-1', selected === '__skip__' ? 'text-slate-400' : selected === q.answer ? 'text-green-400' : 'text-rose-400')}>
            {selected === '__skip__' ? '⏭ Bỏ qua' : selected === q.answer ? '✓ Chính xác!' : '✗ Sai rồi!'}
          </div>
          <div className="text-sm" style={JP}>Đáp án: <span className="text-green-400 font-bold">{q.answer}</span></div>
          <div className="text-xs text-slate-300 mt-1">{q.explanation}</div>
        </div>
      )}
    </div>
  );
}
