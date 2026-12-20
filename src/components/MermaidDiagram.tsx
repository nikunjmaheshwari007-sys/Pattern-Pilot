import { useEffect, useId, useState } from 'react';
import DOMPurify from 'dompurify';
import { useTheme } from '../context/ThemeContext';
import { HelpTooltip } from './HelpTooltip';

interface MermaidDiagramProps {
  chart: string | undefined;
  title?: string;
}

export function MermaidDiagram({ chart, title = 'Pattern structure diagram' }: MermaidDiagramProps) {
  const { theme } = useTheme();
  const [svg, setSvg] = useState<string | null>(null);
  const rawId = useId();
  const safeId = `mermaid-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  useEffect(() => {
    let cancelled = false;
    const cleaned = (chart || '')
      .trim()
      .replace(/^```(?:mermaid)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .replace(/\\n/g, '\n')
      .trim();

    if (!cleaned || (!cleaned.startsWith('classDiagram') && !cleaned.startsWith('flowchart') && !cleaned.startsWith('graph') && !cleaned.startsWith('sequenceDiagram'))) {
      setSvg(null);
      return;
    }

    (async () => {
      try {
        const mermaidModule = await import('mermaid');
        const mermaid = mermaidModule.default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: theme === 'dark' ? 'dark' : 'default',
          fontFamily: 'Inter, system-ui, sans-serif',
        });

        const { svg: rendered } = await mermaid.render(`${safeId}-${Date.now()}`, cleaned);
        const sanitized = DOMPurify.sanitize(rendered, {
          USE_PROFILES: { svg: true, svgFilters: true },
          ADD_TAGS: ['foreignObject'],
        });
        if (!cancelled) {
          setSvg(sanitized);
        }
      } catch {
        // Quietly hide diagram if Mermaid syntax cannot be rendered
        if (!cancelled) {
          setSvg(null);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [chart, theme, safeId]);

  if (!svg) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center text-sm font-semibold text-slate-800 dark:text-slate-100">
        <span>{title}</span>
        <HelpTooltip
          label="UML Diagram"
          explanation="A simple map of boxes and arrows showing how classes in this pattern connect together."
        />
      </div>
      <div
        className="mermaid-svg-wrap overflow-x-auto rounded-lg bg-slate-50 p-4 dark:bg-slate-950"
        // Safe: sanitized strictly via DOMPurify SVG profile from Mermaid strict-mode output
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    </div>
  );
}
