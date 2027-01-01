import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export type CodeLanguage = 'json' | 'bash' | 'javascript' | 'python' | 'auto';

interface CodeBlockProps {
  code: string;
  label?: string;
  language?: CodeLanguage;
  maxHeightClass?: string;
}

const TOKEN_COLORS = {
  key: 'text-[#2b261f] dark:text-[#f2ede3]', // warm ivory-charcoal
  string: 'text-[#7d5f24] dark:text-[#e4cfa0]', // champagne gold
  number: 'text-[#964f2d] dark:text-[#d9a682]', // burnished copper-bronze
  literal: 'text-[#876a22] dark:text-[#cbb06a]', // antique brass (true/false/null/None)
  keyword: 'text-[#7a4540] dark:text-[#d4a39c]', // smoked rose-bronze
  fn: 'text-[#524c41] dark:text-[#d8d0c0]', // soft champagne pearl
  flag: 'text-[#4b463d] dark:text-[#c7c0b4]', // pewter flags / cli options
  verb: 'text-[#6e5119] font-semibold dark:text-[#f0dcb0]', // GET / POST / curl
  punct: 'text-[#7c776e] dark:text-[#847e73]', // muted stone punctuation
  comment: 'text-[#8a847a] italic dark:text-[#706a60]', // warm ash comments
  plain: 'text-[#1c1a17] dark:text-[#ebe7df]', // legible warm base text
};

const LANG_ACCENT_DOT: Record<Exclude<CodeLanguage, 'auto'>, string> = {
  json: 'bg-[#9e7a34] dark:bg-[#e4cfa0]',
  bash: 'bg-[#8f5236] dark:bg-[#d9a682]',
  javascript: 'bg-[#7d5f24] dark:bg-[#cbb06a]',
  python: 'bg-[#57524a] dark:bg-[#d6d0c4]',
};

function detectLanguage(code: string, label?: string): Exclude<CodeLanguage, 'auto'> {
  const lbl = (label || '').toLowerCase();
  if (lbl.includes('json') || lbl.includes('response') || lbl.includes('error')) return 'json';
  if (lbl.includes('curl') || lbl.includes('bash') || lbl.includes('shell')) return 'bash';
  if (lbl.includes('javascript') || lbl.includes('js') || lbl.includes('node')) return 'javascript';
  if (lbl.includes('python') || lbl.includes('py')) return 'python';

  const trimmed = code.trim();
  if (trimmed.startsWith('curl ')) return 'bash';
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) return 'json';
  if (/^\s*import\s+requests\b/m.test(trimmed)) return 'python';
  return 'javascript';
}

function tokenizeJson(code: string): ReactNode[] {
  const regex =
    /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|([{}[\]:,])/g;
  const out: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(code)) !== null) {
    if (match.index > lastIndex) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.plain}>
          {code.slice(lastIndex, match.index)}
        </span>
      );
    }

    const [, str, colon, literal, num, punct] = match;
    if (str !== undefined) {
      if (colon !== undefined) {
        out.push(
          <span key={key++} className={TOKEN_COLORS.key}>
            {str}
          </span>
        );
        out.push(
          <span key={key++} className={TOKEN_COLORS.punct}>
            {colon}
          </span>
        );
      } else {
        out.push(
          <span key={key++} className={TOKEN_COLORS.string}>
            {str}
          </span>
        );
      }
    } else if (literal !== undefined) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.literal}>
          {literal}
        </span>
      );
    } else if (num !== undefined) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.number}>
          {num}
        </span>
      );
    } else if (punct !== undefined) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.punct}>
          {punct}
        </span>
      );
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < code.length) {
    out.push(
      <span key={key++} className={TOKEN_COLORS.plain}>
        {code.slice(lastIndex)}
      </span>
    );
  }
  return out;
}

function tokenizeBash(code: string): ReactNode[] {
  const regex =
    /(#.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b(?:curl|GET|POST|PUT|DELETE|PATCH)\b)|(\s-[a-zA-Z]+|\s--[a-zA-Z-]+)|(\\$)/gm;
  const out: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(code)) !== null) {
    if (match.index > lastIndex) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.plain}>
          {code.slice(lastIndex, match.index)}
        </span>
      );
    }
    const [, comment, str, verb, flag, cont] = match;
    if (comment) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.comment}>
          {comment}
        </span>
      );
    } else if (str) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.string}>
          {str}
        </span>
      );
    } else if (verb) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.verb}>
          {verb}
        </span>
      );
    } else if (flag) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.flag}>
          {flag}
        </span>
      );
    } else if (cont) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.punct}>
          {cont}
        </span>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < code.length) {
    out.push(
      <span key={key++} className={TOKEN_COLORS.plain}>
        {code.slice(lastIndex)}
      </span>
    );
  }
  return out;
}

function tokenizeScript(code: string, isPython: boolean): ReactNode[] {
  const keywords = isPython
    ? 'import|from|as|def|class|return|if|elif|else|not|and|or|in|for|while|with|try|except'
    : 'const|let|var|await|async|function|return|import|export|from|if|else|new|class|typeof|try|catch';
  const literals = isPython ? 'True|False|None' : 'true|false|null|undefined';
  const commentPattern = isPython ? '#.*$' : '//.*$';
  const regex = new RegExp(
    `(${commentPattern})|("(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*'|\`(?:\\\\.|[^\`\\\\])*\`)|\\b(${keywords})\\b|\\b(${literals})\\b|(-?\\d+(?:\\.\\d+)?)|\\b([A-Za-z_][A-Za-z0-9_]*)(?=\\s*\\()|([{}[\\](),;:.])`,
    'gm'
  );

  const out: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(code)) !== null) {
    if (match.index > lastIndex) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.plain}>
          {code.slice(lastIndex, match.index)}
        </span>
      );
    }
    const [, comment, str, kw, lit, num, fnName, punct] = match;
    if (comment) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.comment}>
          {comment}
        </span>
      );
    } else if (str) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.string}>
          {str}
        </span>
      );
    } else if (kw) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.keyword}>
          {kw}
        </span>
      );
    } else if (lit) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.literal}>
          {lit}
        </span>
      );
    } else if (num) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.number}>
          {num}
        </span>
      );
    } else if (fnName) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.fn}>
          {fnName}
        </span>
      );
    } else if (punct) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.punct}>
          {punct}
        </span>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < code.length) {
    out.push(
      <span key={key++} className={TOKEN_COLORS.plain}>
        {code.slice(lastIndex)}
      </span>
    );
  }
  return out;
}

export function CodeBlock({
  code,
  label,
  language = 'auto',
  maxHeightClass = 'max-h-[420px]',
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const { showToast } = useToast();

  const resolvedLang = useMemo(
    () => (language === 'auto' ? detectLanguage(code, label) : language),
    [code, label, language]
  );

  const highlighted = useMemo(() => {
    if (resolvedLang === 'json') return tokenizeJson(code);
    if (resolvedLang === 'bash') return tokenizeBash(code);
    return tokenizeScript(code, resolvedLang === 'python');
  }, [code, resolvedLang]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      showToast('Copied!');
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setCopied(false);
      }, 1800);
    } catch {
      showToast('Could not copy automatically. Please select and copy.', 'error');
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[#e6e1d7] bg-[#faf9f6] text-[#1c1a17] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_10px_28px_-22px_rgba(125,95,36,0.16)] dark:border-white/[0.1] dark:bg-[#0b0a09] dark:text-[#ebe7df] dark:shadow-[0_12px_32px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(228,207,160,0.12)]">
      <div className="flex items-center justify-between border-b border-[#e6e1d7] bg-[#f3f0ea] px-4 py-2.5 dark:border-white/[0.08] dark:bg-[#12110e]">
        <div className="flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className={`h-2 w-2 shrink-0 rounded-full ${LANG_ACCENT_DOT[resolvedLang]} opacity-90`}
          />
          <span className="truncate font-mono text-xs text-[#57524a] dark:text-[#d6d0c4]">
            {label || 'Code'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd9cd] bg-white/85 px-3 py-1 text-xs font-medium text-[#3f3a32] transition-colors duration-150 hover:border-[var(--accent)] hover:bg-[rgba(var(--accent-rgb),0.1)] hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] whitespace-nowrap shrink-0 cursor-pointer dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-[#e6e0d4] dark:hover:border-[rgba(var(--accent-rgb),0.55)] dark:hover:bg-[rgba(var(--accent-rgb),0.14)] dark:hover:text-[var(--accent)]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#7d5f24] dark:text-[#e4cfa0]" />
              <span className="text-[#7d5f24] dark:text-[#e4cfa0]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className={`${maxHeightClass} overflow-auto px-5 py-4 font-mono text-[13px] leading-[1.7] text-[#1c1a17] dark:text-[#ebe7df]`}>
        <code>{highlighted}</code>
      </pre>
    </div>
  );
}
