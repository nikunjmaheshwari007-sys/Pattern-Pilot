import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CommandPalette } from './components/CommandPalette';
import { WorkspaceLoader } from './components/WorkspaceLoader';
import { PREMIUM_EASE, ScrollProgressBar } from './components/MotionPrimitives';
import { HomePage } from './pages/HomePage';
import { TryItPage } from './pages/TryItPage';
import { DocsPage } from './pages/DocsPage';
import { PatternsPage } from './pages/PatternsPage';
import { LoginPage } from './pages/LoginPage';

function normalizePath(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/app' || clean === '/docs' || clean === '/patterns' || clean === '/login') {
    return clean;
  }
  return '/';
}

function AppShell() {
  const { user, authReady } = useAuth();
  const [currentPath, setCurrentPath] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );
  const [commandOpen, setCommandOpen] = useState(false);
  const [showLoader, setShowLoader] = useState(true);

  const handleLoaderComplete = useCallback(() => {
    setShowLoader(false);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Once signed in from /login, take the user smoothly to the Home page
  useEffect(() => {
    if (authReady && user && currentPath === '/login') {
      window.history.replaceState({}, '', '/');
      setCurrentPath('/');
      window.scrollTo({ top: 0 });
    }
  }, [authReady, user, currentPath]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (currentPath === '/login') return;
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPath]);

  const navigate = (target: string) => {
    const [pathname] = target.split('?');
    window.history.pushState({}, '', target);
    setCurrentPath(normalizePath(pathname));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <WorkspaceLoader
        visible={showLoader}
        authReady={authReady}
        onComplete={handleLoaderComplete}
      />

      {currentPath === '/login' && !user ? (
        <AnimatePresence mode="wait">
          <motion.div
            key="login-page"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.99 }}
            transition={{ duration: 0.3, ease: PREMIUM_EASE }}
          >
            <LoginPage onBackHome={() => navigate('/')} />
          </motion.div>
        </AnimatePresence>
      ) : (
        <div className="flex min-h-screen flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)] transition-colors duration-300">
          <ScrollProgressBar />
          <Navbar
            currentPath={currentPath}
            onNavigate={navigate}
            onOpenCommandPalette={() => setCommandOpen(true)}
          />

          <main className="flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentPath}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: PREMIUM_EASE }}
              >
                {currentPath === '/' && <HomePage onNavigate={navigate} />}
                {currentPath === '/app' && <TryItPage />}
                {currentPath === '/docs' && <DocsPage />}
                {currentPath === '/patterns' && <PatternsPage onNavigate={navigate} />}
              </motion.div>
            </AnimatePresence>
          </main>

          <Footer onNavigate={navigate} />
          <CommandPalette
            open={commandOpen}
            onClose={() => setCommandOpen(false)}
            onNavigate={navigate}
          />
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <AppShell />
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
