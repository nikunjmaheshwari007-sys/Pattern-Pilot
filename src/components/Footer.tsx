interface FooterProps {
  onNavigate: (path: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const go = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
          PatternPilot
        </p>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6 text-sm text-slate-600 dark:text-slate-400">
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
            rel="noreferrer"
            className="hover:text-slate-900 dark:hover:text-white"
          >
            OpenAPI JSON
          </a>
        </nav>
      </div>
    </footer>
  );
}
