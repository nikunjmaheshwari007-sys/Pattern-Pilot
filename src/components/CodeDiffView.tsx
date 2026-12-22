import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface DiffLine {
  type: 'same' | 'remove' | 'add';
  text: string;
  oldLine?: number;
  newLine?: number;
}

/**
 * Lightweight LCS line diff bounded safely so large snippets render instantaneously.
 */
function computeLineDiff(beforeRaw: string, afterRaw: string): DiffLine[] {
  const before = beforeRaw.replace(/\r\n/g, '\n').split('\n');
  const after = afterRaw.replace(/\r\n/g, '\n').split('\n');
  const m = before.length;
  const n = after.length;

  // Fallback for very huge files to keep UI instantaneous
  if (m * n > 90_000) {
    return [
      ...before.map((text, i) => ({ type: 'remove' as const, text, oldLine: i + 1 })),
      ...after.map((text, i) => ({ type: 'add' as const, text, newLine: i + 1 })),
    ];
  }

  const dp: Int32Array[] = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (before[i] === after[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const result: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (before[i] === after[j]) {
      result.push({ type: 'same', text: before[i], oldLine: i + 1, newLine: j + 1 });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: 'remove', text: before[i], oldLine: i + 1 });
      i += 1;
    } else {
      result.push({ type: 'add', text: after[j], newLine: j + 1 });
      j += 1;
    }
  }
  while (i < m) {
    result.push({ type: 'remove', text: before[i], oldLine: i + 1 });
    i += 1;
  }
  while (j < n) {
    result.push({ type: 'add', text: after[j], newLine: j + 1 });
    j += 1;
  }
  return result;
}

interface CodeDiffViewProps {
  original: string;
  refactored: string;
  language: string;
}

export function CodeDiffView({ original, refactored, language }: CodeDiffViewProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const lines = useMemo(() => computeLineDiff(original, refactored), [original, refactored]);
  const addedCount = useMemo(() => lines.filter((l) => l.type === 'add').length, [lines]);
  const removedCount = useMemo(() => lines.filter((l) => l.type === 'remove').length, [lines]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(refactored);
      setCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setCopied(false);
      }, 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-[#0d1017] text-slate-100 dark:border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-white/[0.03] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-3 font-mono">
          <span className="text-slate-300">{language} diff</span>
          <span className="text-emerald-400">+{addedCount}</span>
          <span className="text-rose-400">-{removedCount}</span>
        </div>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition-colors hover:bg-white/10"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Copied clean code' : 'Copy clean code'}</span>
        </button>
      </div>

      <div className="max-h-[480px] overflow-auto font-mono text-[12.5px] leading-[1.65]">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, idx) => {
              const rowBg =
                line.type === 'add'
                  ? 'bg-emerald-500/[0.12] text-emerald-100'
                  : line.type === 'remove'
                  ? 'bg-rose-500/[0.12] text-rose-200/90'
                  : 'text-slate-300';
              const gutterColor =
                line.type === 'add'
                  ? 'text-emerald-400'
                  : line.type === 'remove'
                  ? 'text-rose-400'
                  : 'text-slate-600';
              const symbol = line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' ';

              return (
                <tr key={idx} className={rowBg}>
                  <td className="w-9 select-none pr-2 pl-3 text-right text-[11px] tabular-nums text-slate-500">
                    {line.oldLine ?? ''}
                  </td>
                  <td className="w-9 select-none pr-2 text-right text-[11px] tabular-nums text-slate-500">
                    {line.newLine ?? ''}
                  </td>
                  <td className={`w-5 select-none text-center font-bold ${gutterColor}`}>
                    {symbol}
                  </td>
                  <td className="whitespace-pre pr-4">{line.text || ' '}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
