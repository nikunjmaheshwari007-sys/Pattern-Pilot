import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { PREMIUM_EASE } from './MotionPrimitives';

export interface CustomSelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  meta?: string;
}

interface CustomSelectProps<T extends string = string> {
  id?: string;
  value: T | '';
  onChange: (value: T) => void;
  options: CustomSelectOption<T>[];
  placeholder?: string;
  ariaLabel?: string;
  leadingIcon?: ReactNode;
  size?: 'sm' | 'md';
  align?: 'left' | 'right' | 'responsive';
  className?: string;
  menuClassName?: string;
}

export function CustomSelect<T extends string = string>({
  id,
  value,
  onChange,
  options,
  placeholder = 'Select...',
  ariaLabel,
  leadingIcon,
  size = 'md',
  align = 'right',
  className = '',
  menuClassName = '',
}: CustomSelectProps<T>) {
  const generatedId = useId();
  const listboxId = `${id || generatedId}-listbox`;
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!open) return;

    const currentIdx = options.findIndex((opt) => opt.value === value);
    setActiveIndex(currentIdx >= 0 ? currentIdx : 0);

    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onFocusOut = (e: FocusEvent) => {
      const next = e.relatedTarget as Node | null;
      if (next && containerRef.current && !containerRef.current.contains(next)) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    const containerEl = containerRef.current;
    containerEl?.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      containerEl?.removeEventListener('focusout', onFocusOut);
    };
  }, [open, options, value]);

  const handleSelect = (nextValue: T) => {
    onChange(nextValue);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      setActiveIndex((prev) => {
        if (options.length === 0) return -1;
        if (e.key === 'ArrowDown') return (prev + 1) % options.length;
        return (prev - 1 + options.length) % options.length;
      });
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (open && activeIndex >= 0 && options[activeIndex]) {
        e.preventDefault();
        handleSelect(options[activeIndex].value);
      }
    }
  };

  const sizeClasses =
    size === 'sm'
      ? 'h-9 rounded-lg px-3 gap-2 text-[13px]'
      : 'h-10 rounded-xl pl-3.5 pr-3 gap-2.5 text-sm';

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className={`group inline-flex w-full items-center justify-between border font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/35 ${sizeClasses} ${
          open
            ? 'border-violet-500/60 bg-[var(--surface-elevated)] text-slate-900 shadow-sm dark:border-violet-400/55 dark:bg-[#141722] dark:text-white'
            : 'border-slate-200/95 bg-[var(--surface-elevated)] text-slate-800 hover:border-slate-300 hover:bg-slate-50/80 dark:border-white/10 dark:bg-[#11131a] dark:text-slate-100 dark:hover:border-white/20 dark:hover:bg-[#151822]'
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {leadingIcon && (
            <span className="shrink-0 text-slate-400 transition-colors group-hover:text-violet-600 dark:text-slate-500 dark:group-hover:text-violet-400">
              {leadingIcon}
            </span>
          )}
          <span
            className={`truncate ${
              selectedOption
                ? 'text-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>

        <ChevronDown
          aria-hidden="true"
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ease-out group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-200 ${
            open ? 'rotate-180 text-violet-600 dark:text-violet-400' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={listboxId}
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: PREMIUM_EASE }}
            className={`absolute top-[calc(100%+8px)] z-50 min-w-full max-w-[calc(100vw-2.5rem)] overflow-hidden rounded-xl border border-slate-200/90 bg-white/95 p-1.5 backdrop-blur-xl shadow-[0_18px_40px_-14px_rgba(14,16,21,0.18)] dark:border-white/10 dark:bg-[#12151e]/95 dark:shadow-[0_24px_56px_-12px_rgba(0,0,0,0.75)] ${
              align === 'left'
                ? 'left-0'
                : align === 'responsive'
                  ? 'left-0 sm:left-auto sm:right-0'
                  : 'right-0'
            } ${menuClassName}`}
          >
            {options.map((option, index) => {
              const isSelected = option.value === value;
              const isHighlighted = index === activeIndex;
              return (
                <li key={option.value} role="none">
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => handleSelect(option.value)}
                    className={`flex w-full items-start justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors duration-100 cursor-pointer ${
                      isSelected
                        ? 'bg-violet-50 text-violet-950 dark:bg-violet-500/14 dark:text-white'
                        : isHighlighted
                          ? 'bg-slate-100/85 text-slate-900 dark:bg-white/[0.06] dark:text-white'
                          : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <span className="truncate text-[13px] font-medium leading-snug">
                          {option.label}
                        </span>
                        {option.meta && (
                          <span className="shrink-0 font-mono text-[11px] text-slate-400 dark:text-slate-500">
                            {option.meta}
                          </span>
                        )}
                      </div>
                      {option.description && (
                        <p className="mt-0.5 line-clamp-2 text-[12px] leading-relaxed text-slate-500 dark:text-slate-400">
                          {option.description}
                        </p>
                      )}
                    </div>

                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
                      {isSelected && (
                        <Check
                          aria-hidden="true"
                          className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400"
                        />
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
