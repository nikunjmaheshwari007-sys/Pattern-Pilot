import { useEffect, useRef, useState } from 'react';
import { Moon, Sun, Menu, X, LogIn, LogOut, Clock, Bookmark, Search } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { PREMIUM_EASE } from './MotionPrimitives';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  onOpenCommandPalette?: () => void;
}

const NAV_ITEMS = [
  { label: 'Home', path: '/' },
  { label: 'Try It', path: '/app' },
  { label: 'API Docs', path: '/docs' },
  { label: 'Patterns', path: '/patterns' },
];

export function Navbar({ currentPath, onNavigate, onOpenCommandPalette }: NavbarProps) {
  const { theme, toggleTheme } = useTheme();
  const { user, profile, authReady, authBusy, signOutUser } = useAuth();
  const [navMenuOpen, setNavMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const navMenuRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.photoURL]);

  useEffect(() => {
    if (!navMenuOpen && !accountOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (navMenuOpen && navMenuRef.current && !navMenuRef.current.contains(target)) {
        setNavMenuOpen(false);
      }
      if (accountOpen && accountRef.current && !accountRef.current.contains(target)) {
        setAccountOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNavMenuOpen(false);
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [navMenuOpen, accountOpen]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    setNavMenuOpen(false);
    setAccountOpen(false);
    onNavigate(path);
  };

  const setThemeMode = (target: 'light' | 'dark') => {
    if (theme !== target) toggleTheme();
  };

  const displayName =
    profile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Account';
  const initials =
    displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'U';

  return (
    <header
      className={`sticky top-0 z-40 border-b hairline-rule backdrop-blur-md transition-all duration-300 ${
        scrolled
          ? 'bg-[var(--surface-elevated)]/95 shadow-sm shadow-slate-900/5 dark:shadow-black/30'
          : 'bg-[var(--surface-elevated)]/80'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-6">
        {/* Zone 1: Brand wordmark */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="font-display inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-md dark:text-white"
        >
          <motion.span
            whileHover={{ rotate: 6, scale: 1.06 }}
            transition={{ type: 'spring', stiffness: 420, damping: 22 }}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-blue-600 text-white shadow-sm"
            aria-hidden="true"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <path d="M14 17.5h7" />
              <path d="M17.5 14v7" />
            </svg>
          </motion.span>
          <span>PatternPilot</span>
        </a>

        {/* Zone 2: 4 exact navigation items */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const active = currentPath === item.path;
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLinkClick(e, item.path)}
                aria-current={active ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-sm ${
                  active
                    ? 'text-violet-700 dark:text-violet-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <motion.span
                    layoutId="nav-active-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-x-0 -bottom-[21px] h-0.5 rounded-full bg-gradient-to-r from-violet-600 to-blue-600"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Menu button + Account avatar */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Menu button (replaces standalone theme toggle) */}
          <div className="relative flex items-center" ref={navMenuRef}>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                setAccountOpen(false);
                setNavMenuOpen((v) => !v);
              }}
              aria-label={navMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={navMenuOpen}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {navMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </motion.button>

            <AnimatePresence>
              {navMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: PREMIUM_EASE }}
                  className="absolute right-0 top-full mt-2 w-60 overflow-hidden rounded-xl border hairline-rule bg-[var(--surface-elevated)] shadow-xl"
                >
                  {/* Primary navigation links on mobile */}
                  <div className="border-b hairline-rule p-1.5 md:hidden">
                    {NAV_ITEMS.map((item) => {
                      const active = currentPath === item.path;
                      return (
                        <a
                          key={item.path}
                          href={item.path}
                          onClick={(e) => handleLinkClick(e, item.path)}
                          aria-current={active ? 'page' : undefined}
                          className={`block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                            active
                              ? 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                              : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          {item.label}
                        </a>
                      );
                    })}
                  </div>

                  {/* Quick workspace links */}
                  <div className="border-b hairline-rule p-1.5">
                    {onOpenCommandPalette && (
                      <button
                        type="button"
                        onClick={() => {
                          setNavMenuOpen(false);
                          onOpenCommandPalette();
                        }}
                        className="flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <Search className="h-4 w-4 text-slate-400" />
                          <span>Quick search</span>
                        </span>
                        <kbd className="rounded border hairline-rule bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                          ⌘K
                        </kbd>
                      </button>
                    )}
                    {user && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setNavMenuOpen(false);
                            onNavigate('/app?history=1');
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Clock className="h-4 w-4 text-slate-400" />
                          <span>Saved history</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setNavMenuOpen(false);
                            onNavigate('/patterns?saved=1');
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Bookmark className="h-4 w-4 text-slate-400" />
                          <span>Saved patterns</span>
                        </button>
                      </>
                    )}
                  </div>

                  {/* Appearance switch inside menu */}
                  <div className="p-3">
                    <p className="mb-2 px-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                      Appearance
                    </p>
                    <div
                      role="group"
                      aria-label="Theme mode"
                      className="grid grid-cols-2 rounded-lg border hairline-rule bg-[var(--surface-subtle)] p-1"
                    >
                      <button
                        type="button"
                        onClick={() => setThemeMode('light')}
                        aria-pressed={theme === 'light'}
                        className={`relative flex h-8 items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors ${
                          theme === 'light'
                            ? 'text-slate-950'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                      >
                        {theme === 'light' && (
                          <motion.span
                            layoutId="navbar-theme-pill"
                            transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                            className="absolute inset-0 rounded-md bg-white shadow-xs"
                          />
                        )}
                        <Sun className="relative z-10 h-3.5 w-3.5" />
                        <span className="relative z-10">Light</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setThemeMode('dark')}
                        aria-pressed={theme === 'dark'}
                        className={`relative flex h-8 items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors ${
                          theme === 'dark'
                            ? 'text-white'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                      >
                        {theme === 'dark' && (
                          <motion.span
                            layoutId="navbar-theme-pill"
                            transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                            className="absolute inset-0 rounded-md bg-slate-900 shadow-xs"
                          />
                        )}
                        <Moon className="relative z-10 h-3.5 w-3.5" />
                        <span className="relative z-10">Dark</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Account avatar (far-right corner, no name in top bar) */}
          {authReady && (
            <>
              {user ? (
                <div className="relative flex items-center" ref={accountRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setNavMenuOpen(false);
                      setAccountOpen((v) => !v);
                    }}
                    aria-expanded={accountOpen}
                    aria-label="Account menu"
                    title={displayName}
                    className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white transition-colors hover:border-violet-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-violet-700"
                  >
                    {user.photoURL && !avatarError ? (
                      <img
                        src={user.photoURL}
                        alt=""
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarError(true)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-600 to-blue-600 text-xs font-bold text-white">
                        {initials}
                      </span>
                    )}
                  </button>

                  <AnimatePresence>
                    {accountOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.98 }}
                        transition={{ duration: 0.16, ease: PREMIUM_EASE }}
                        className="absolute right-0 top-full mt-2 w-60 overflow-hidden rounded-xl border hairline-rule bg-[var(--surface-elevated)] shadow-xl"
                      >
                        <div className="border-b hairline-rule px-4 py-3">
                          <p className="truncate text-sm font-semibold text-slate-950 dark:text-white">
                            {displayName}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {user.email || user.phoneNumber}
                          </p>
                        </div>
                        <div className="p-1.5">
                          <button
                            type="button"
                            disabled={authBusy}
                            onClick={() => {
                              setAccountOpen(false);
                              void signOutUser();
                            }}
                            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50 dark:text-rose-400 dark:hover:bg-rose-950/60"
                          >
                            <LogOut className="h-4 w-4" />
                            <span>Sign out</span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 transition-colors hover:border-violet-300 hover:bg-violet-50/50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-violet-700 dark:hover:bg-violet-950/40"
                >
                  <LogIn className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                  <span className="hidden sm:inline">Sign in</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
