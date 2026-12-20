import type { PatternCategory } from '../../shared/patterns';

export function getCategoryColorClasses(category: PatternCategory | 'None' | string) {
  switch (category) {
    case 'Creational':
      return {
        text: 'text-purple-700 dark:text-purple-300',
        dot: 'bg-purple-600 dark:bg-purple-400',
        border: 'border-purple-200 dark:border-purple-800/70',
        softBg: 'bg-purple-50 dark:bg-purple-950/50',
        bar: 'bg-gradient-to-r from-purple-600 to-violet-500',
      };
    case 'Structural':
      return {
        text: 'text-blue-700 dark:text-blue-300',
        dot: 'bg-blue-600 dark:bg-blue-400',
        border: 'border-blue-200 dark:border-blue-800/70',
        softBg: 'bg-blue-50 dark:bg-blue-950/50',
        bar: 'bg-gradient-to-r from-blue-600 to-sky-500',
      };
    case 'Behavioral':
      return {
        text: 'text-orange-700 dark:text-orange-300',
        dot: 'bg-orange-600 dark:bg-orange-400',
        border: 'border-orange-200 dark:border-orange-800/70',
        softBg: 'bg-orange-50 dark:bg-orange-950/50',
        bar: 'bg-gradient-to-r from-orange-500 to-amber-500',
      };
    default:
      return {
        text: 'text-slate-600 dark:text-slate-400',
        dot: 'bg-slate-400',
        border: 'border-slate-200 dark:border-slate-700',
        softBg: 'bg-slate-100 dark:bg-slate-800',
        bar: 'bg-slate-400',
      };
  }
}

export function CategoryLabel({ category }: { category: PatternCategory | 'None' | string }) {
  const styles = getCategoryColorClasses(category);
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${styles.text}`}>
      <span className={`h-2 w-2 rounded-full ${styles.dot}`} aria-hidden="true" />
      <span>{category}</span>
    </span>
  );
}
