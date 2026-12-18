import type { ReactNode } from 'react';

/** Thanh trên cùng của mọi lượt học: thoát · tiến độ · nhãn bên phải. */
export function SessionHeader({ progress, label, onExit, extra }: { progress: number; label: ReactNode; onExit: () => void; extra?: ReactNode }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <button onClick={onExit} className="text-lg text-faint hover:text-ink" aria-label="Thoát">
        ✕
      </button>
      <div className="h-3 flex-1 overflow-hidden rounded-full bg-raised">
        <div
          className="h-full rounded-full bg-good transition-all duration-500"
          style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
        />
      </div>
      {extra}
      <span className="text-xs font-semibold tabular-nums text-muted">{label}</span>
    </div>
  );
}
