import type { ReactNode } from 'react';

interface SessionDoneProps {
  title: string;
  lines: string[];
  onExit: () => void;
  icon?: string;
  children?: ReactNode;
}

export function SessionDone({ title, lines, onExit, icon = '🎉', children }: SessionDoneProps) {
  return (
    <div className="panel mx-auto max-w-md p-8 text-center">
      <div className="text-5xl">{icon}</div>
      <h2 className="mt-3 text-xl font-bold text-ink">{title}</h2>
      <div className="mt-2 space-y-1 text-sm text-muted">
        {lines.map((l, i) => (
          <p key={i}>{l}</p>
        ))}
      </div>
      {children}
      <button onClick={onExit} className="btn-primary mt-6 w-full">
        Quay lại
      </button>
    </div>
  );
}
