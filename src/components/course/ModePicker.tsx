import { useState, type ReactNode } from 'react';
import { QUIZ_DIRECTIONS } from '@/lib/card-quiz';
import {
  DEFAULT_STUDY_OPTIONS,
  LIMIT_CHOICES,
  STUDY_MODES,
  type StudyMode,
  type StudyOptions,
} from '@/lib/study-modes';
import { cn } from '@/lib/utils';

interface ModePickerProps {
  cardCount: number;
  questionCount: number;
  dueCount: number;
  newCount: number;
  newPerSession: number;
  onStart: (mode: StudyMode, options: StudyOptions) => void;
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'rounded-full border-2 px-3 py-1 text-sm font-semibold transition-colors',
        active ? 'border-primary bg-primary/10 text-primary' : 'border-line text-muted hover:text-ink',
      )}
    >
      {children}
    </button>
  );
}

/** Chọn chế độ học (kiểu Quizlet) + tuỳ chọn trộn, chiều thẻ, số lượng. */
export function ModePicker({ cardCount, questionCount, dueCount, newCount, newPerSession, onStart }: ModePickerProps) {
  const [mode, setMode] = useState<Exclude<StudyMode, 'cram'>>('srs');
  const [opts, setOpts] = useState<StudyOptions>(DEFAULT_STUDY_OPTIONS);
  const set = (patch: Partial<StudyOptions>) => setOpts(o => ({ ...o, ...patch }));

  const countFor = (uses: 'cards' | 'questions') => (uses === 'cards' ? cardCount : questionCount);
  const info = STUDY_MODES.find(m => m.id === mode)!;
  const srsNothingToDo = mode === 'srs' && dueCount === 0 && newCount === 0;
  const runMode: StudyMode = srsNothingToDo ? 'cram' : mode;
  const disabled = countFor(info.uses) < info.min;

  const badge = (id: (typeof STUDY_MODES)[number]['id']) => {
    if (id === 'srs') {
      if (dueCount === 0 && newCount === 0) return cardCount ? 'đã học hết' : '0 thẻ';
      return `${dueCount} ôn · ${Math.min(newCount, newPerSession)} mới`;
    }
    const n = countFor(STUDY_MODES.find(m => m.id === id)!.uses);
    return id === 'practice' ? `${n} câu` : `${n} thẻ`;
  };

  return (
    <div className="panel p-4 sm:p-5">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {STUDY_MODES.map(m => {
          const off = countFor(m.uses) < m.min;
          return (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              disabled={off}
              className={cn(
                'flex flex-col items-start gap-1 rounded-2xl border-2 border-b-4 p-3 text-left transition-colors disabled:opacity-40',
                mode === m.id ? 'border-primary bg-primary/5' : 'border-line hover:bg-raised',
              )}
            >
              <span className="text-2xl">{m.icon}</span>
              <span className="font-bold text-ink">{m.title}</span>
              <span className="text-[11px] font-semibold text-primary">{badge(m.id)}</span>
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-sm text-muted">{info.desc}</p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Chip active={opts.shuffle} onClick={() => set({ shuffle: !opts.shuffle })}>
          🔀 Trộn {opts.shuffle ? 'bật' : 'tắt'}
        </Chip>
        {mode === 'flip' && (
          <>
            <Chip active={!opts.reverse} onClick={() => set({ reverse: false })}>Nhật → Việt</Chip>
            <Chip active={opts.reverse} onClick={() => set({ reverse: true })}>Việt → Nhật</Chip>
          </>
        )}
        {mode === 'quiz' &&
          QUIZ_DIRECTIONS.map(d => (
            <Chip key={d.id} active={opts.direction === d.id} onClick={() => set({ direction: d.id })}>
              {d.label}
            </Chip>
          ))}
        {(mode === 'quiz' || mode === 'match' || mode === 'practice') && (
          <>
            <span className="ml-1 text-xs text-faint">Số lượng:</span>
            {LIMIT_CHOICES.map(n => (
              <Chip key={String(n)} active={opts.limit === n} onClick={() => set({ limit: n })}>
                {n ?? 'Tất cả'}
              </Chip>
            ))}
          </>
        )}
      </div>

      <button onClick={() => onStart(runMode, opts)} disabled={disabled} className="btn-primary mt-4 w-full sm:w-auto sm:px-10">
        {srsNothingToDo ? 'Ôn sớm các thẻ sắp quên' : `Bắt đầu · ${info.title}`}
      </button>
    </div>
  );
}
