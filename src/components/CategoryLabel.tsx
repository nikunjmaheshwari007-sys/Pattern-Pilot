import type { PatternCategory } from '../../shared/patterns';

export function getCategoryColorClasses(category: PatternCategory | 'None' | string) {
  switch (category) {
    case 'Creational':
    case 'Structural':
    case 'Behavioral':
      return {
        text: 'text-[var(--accent)]',
        dot: 'bg-[var(--accent)]',
        border: 'border-[rgba(var(--accent-rgb),0.3)]',
        softBg: 'bg-[rgba(var(--accent-rgb),0.1)]',
        bar: 'bg-[var(--accent)]',
      };
    default:
      return {
        text: 'text-[#52525b] dark:text-[#a1a1aa]',
        dot: 'bg-[#a1a1aa]',
        border: 'border-black/10 dark:border-white/12',
        softBg: 'bg-[#f4f4f5] dark:bg-white/[0.05]',
        bar: 'bg-[#a1a1aa]',
      };
  }
}

export function CategoryLabel({ category }: { category: PatternCategory | 'None' | string }) {
  const styles = getCategoryColorClasses(category);
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${styles.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} aria-hidden="true" />
      <span>{category}</span>
    </span>
  );
}
