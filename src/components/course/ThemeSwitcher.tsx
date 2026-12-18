import { STUDY_THEMES, useThemeStore } from '@/store/useThemeStore';
import { cn } from '@/lib/utils';

export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const theme = useThemeStore(s => s.theme);
  const setTheme = useThemeStore(s => s.setTheme);
  return (
    <div role="radiogroup" aria-label="Giao diện" className="inline-flex gap-1 rounded-xl bg-raised p-1">
      {STUDY_THEMES.map(t => (
        <button
          key={t.id}
          role="radio"
          aria-checked={theme === t.id}
          aria-label={t.label}
          title={t.hint}
          onClick={() => setTheme(t.id)}
          className={cn(
            'rounded-lg px-2.5 py-1.5 text-sm font-semibold transition-colors',
            theme === t.id ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink',
          )}
        >
          <span>{t.icon}</span>
          {!compact && <span className="ml-1">{t.label}</span>}
        </button>
      ))}
    </div>
  );
}
