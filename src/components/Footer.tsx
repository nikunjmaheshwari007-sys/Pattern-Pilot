import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface FooterProps {
  onNavigate: (path: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { theme, toggleTheme } = useTheme();

  const go = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  const setThemeMode = (target: 'light' | 'dark') => {
    if (theme !== target) toggleTheme();
  };

  return (
    <footer className="border-t hairline-rule bg-[var(--surface-elevated)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
          PatternPilot
        </p>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-6 text-sm text-slate-600 dark:text-slate-400"
          >
            <a href="/" onClick={(e) => go(e, '/')} className="hover:text-slate-900 dark:hover:text-white">
              Home
            </a>
            <a href="/app" onClick={(e) => go(e, '/app')} className="hover:text-slate-900 dark:hover:text-white">
              Try It
            </a>
            <a href="/docs" onClick={(e) => go(e, '/docs')} className="hover:text-slate-900 dark:hover:text-white">
              API Docs
            </a>
            <a href="/patterns" onClick={(e) => go(e, '/patterns')} className="hover:text-slate-900 dark:hover:text-white">
              Patterns
            </a>
            <a
              href="/api/v1/openapi.json"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900 dark:hover:text-white"
            >
              OpenAPI JSON
            </a>
          </nav>

          {/* Compact Light / Dark switch */}
          <div
            role="group"
            aria-label="Theme mode"
            className="inline-flex w-fit items-center rounded-lg border hairline-rule bg-[var(--surface-subtle)] p-0.5"
          >
            <button
              type="button"
              onClick={() => setThemeMode('light')}
              aria-label="Light mode"
              aria-pressed={theme === 'light'}
              className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                theme === 'light'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setThemeMode('dark')}
              aria-label="Dark mode"
              aria-pressed={theme === 'dark'}
              className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                theme === 'dark'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
