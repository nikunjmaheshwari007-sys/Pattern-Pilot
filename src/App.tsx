import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { PREMIUM_EASE, ScrollProgressBar } from './components/MotionPrimitives';
import { HomePage } from './pages/HomePage';
import { TryItPage } from './pages/TryItPage';
import { DocsPage } from './pages/DocsPage';
import { PatternsPage } from './pages/PatternsPage';

function normalizePath(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/app' || clean === '/docs' || clean === '/patterns') return clean;
  return '/';
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (target: string) => {
    const [pathname] = target.split('?');
    window.history.pushState({}, '', target);
    setCurrentPath(normalizePath(pathname));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <div className="flex min-h-screen flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)] transition-colors duration-300">
                <ScrollProgressBar />
                <Navbar currentPath={currentPath} onNavigate={navigate} />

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
                      {currentPath === '/patterns' && <PatternsPage />}
                    </motion.div>
                  </AnimatePresence>
                </main>

                <Footer onNavigate={navigate} />
              </div>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
