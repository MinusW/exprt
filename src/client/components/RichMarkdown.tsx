import React, { useMemo } from 'react';
import katex from 'katex';
import { marked } from 'marked';
import { highlightCodeToHtml } from '../utils/syntaxHighlight.js';

interface Props {
  content: string;
  className?: string;
}

marked.setOptions({
  gfm: true,
  breaks: true,
});

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderRichMarkdown(text: string): string {
  if (!text) return '';

  const codeBlocks: Array<{ lang: string; code: string }> = [];
  const mathBlocks: string[] = [];
  const mathInlines: string[] = [];

  // Step 0: Isolate fenced code blocks ```lang ... ``` so `$` inside code isn't treated as LaTeX
  //         and render them with highlight.js
  let preprocessed = text.replace(/```([a-zA-Z0-9_+-]*)[ \t]*\r?\n([\s\S]*?)```/g, (_, lang, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push({
      lang: (lang || '').trim(),
      code: code.replace(/\r?\n$/, ''),
    });
    return `%%%CODE_BLOCK_${idx}%%%`;
  });

  // Step 1: Protect block math $$...$$
  preprocessed = preprocessed.replace(/\$\$([\s\S]*?)\$\$/g, (_, math) => {
    const idx = mathBlocks.length;
    mathBlocks.push(math.trim());
    return `%%%MATH_BLOCK_${idx}%%%`;
  });

  // Step 2: Protect inline math $...$
  preprocessed = preprocessed.replace(/\$([^\$\n]+?)\$/g, (_, math) => {
    const idx = mathInlines.length;
    mathInlines.push(math.trim());
    return `%%%MATH_INLINE_${idx}%%%`;
  });

  // Step 3: Parse standard GitHub Flavored Markdown (headings, lists, tables, blockquotes, etc.)
  let html = marked.parse(preprocessed) as string;

  // Step 4: Restore fenced code blocks with highlight.js syntax highlighting
  html = html.replace(/%%%CODE_BLOCK_(\d+)%%%/g, (_, idxStr) => {
    const idx = parseInt(idxStr, 10);
    const block = codeBlocks[idx];
    if (!block) return '';
    const langHeader = block.lang
      ? `<div class="px-3 py-1 bg-slate-900 border-b border-slate-700 text-[10px] font-mono uppercase tracking-wider text-slate-400 select-none">${escapeHtml(block.lang)}</div>`
      : '';
    return `<div class="my-3 rounded-xl overflow-hidden border border-slate-700 bg-slate-950 text-slate-100 shadow-sm text-left">${langHeader}<pre class="hljs-dark p-3.5 overflow-x-auto font-mono text-xs sm:text-[13px] leading-6 whitespace-pre"><code>${highlightCodeToHtml(block.code, block.lang)}</code></pre></div>`;
  });

  // Step 5: Render math placeholders using KaTeX
  html = html.replace(/%%%MATH_BLOCK_(\d+)%%%/g, (_, idxStr) => {
    const idx = parseInt(idxStr, 10);
    const math = mathBlocks[idx] || '';
    try {
      const rendered = katex.renderToString(math, {
        displayMode: true,
        throwOnError: false,
      });
      return `<div class="my-4 text-center overflow-x-auto py-1">${rendered}</div>`;
    } catch {
      return `<code>$$${math}$$</code>`;
    }
  });

  html = html.replace(/%%%MATH_INLINE_(\d+)%%%/g, (_, idxStr) => {
    const idx = parseInt(idxStr, 10);
    const math = mathInlines[idx] || '';
    try {
      return katex.renderToString(math, {
        displayMode: false,
        throwOnError: false,
      });
    } catch {
      return `<code>$${math}$</code>`;
    }
  });

  // Wrap tables in a horizontally scrollable container so wide tables never overflow mobile viewports
  html = html.replace(/<table(\s[^>]*)?>[\s\S]*?<\/table>/g, (tableHtml) => {
    return `<div class="overflow-x-auto max-w-full my-3 -mx-1 px-1">${tableHtml}</div>`;
  });

  return html;
}

export const RichMarkdown: React.FC<Props> = ({ content, className = '' }) => {
  const htmlContent = useMemo(() => renderRichMarkdown(content), [content]);

  return (
    <div className={`prose prose-slate dark:prose-invert max-w-none min-w-0 break-words text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-sans ${className}`}>
      <div
        className="[&>h1]:text-xl [&>h1]:font-bold [&>h1]:text-slate-900 dark:[&>h1]:text-slate-100 [&>h1]:mt-5 [&>h1]:mb-3
                   [&>h2]:text-lg [&>h2]:font-bold [&>h2]:text-slate-900 dark:[&>h2]:text-slate-100 [&>h2]:mt-4 [&>h2]:mb-2.5 [&>h2]:border-b [&>h2]:border-slate-200 dark:[&>h2]:border-slate-700 [&>h2]:pb-1
                   [&>h3]:text-sm [&>h3]:sm:text-base [&>h3]:font-semibold [&>h3]:text-slate-800 dark:[&>h3]:text-slate-100 [&>h3]:mt-3.5 [&>h3]:mb-1.5
                   [&>h4]:text-xs [&>h4]:sm:text-sm [&>h4]:font-semibold [&>h4]:text-slate-800 dark:[&>h4]:text-slate-200 [&>h4]:mt-3 [&>h4]:mb-1
                   [&>p]:my-2.5 [&>p:first-child]:mt-0 [&>p:last-child]:mb-0 [&>p]:leading-relaxed
                   [&>ul]:list-disc [&>ul]:pl-5 [&>ul]:my-2.5 [&>ul>li]:my-1
                   [&>ol]:list-decimal [&>ol]:pl-5 [&>ol]:my-2.5 [&>ol>li]:my-1
                   [&>blockquote]:border-l-4 [&>blockquote]:border-sky-400 dark:[&>blockquote]:border-sky-500 [&>blockquote]:bg-sky-50/50 dark:[&>blockquote]:bg-sky-950/40 [&>blockquote]:pl-4 [&>blockquote]:pr-3 [&>blockquote]:py-2.5 [&>blockquote]:my-3 [&>blockquote]:rounded-r [&>blockquote]:italic [&>blockquote]:text-slate-700 dark:[&>blockquote]:text-slate-300
                   [&_table]:w-full [&_table]:border-collapse [&_table]:border [&_table]:border-slate-200 dark:[&_table]:border-slate-700
                   [&_table_th]:bg-slate-100 dark:[&_table_th]:bg-slate-800 [&_table_th]:text-slate-900 dark:[&_table_th]:text-slate-100 [&_table_th]:p-2 [&_table_th]:border [&_table_th]:border-slate-200 dark:[&_table_th]:border-slate-700 [&_table_th]:text-left [&_table_th]:font-semibold
                   [&_table_td]:p-2 [&_table_td]:border [&_table_td]:border-slate-200 dark:[&_table_td]:border-slate-700 dark:[&_table_td]:text-slate-200
                   [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:bg-slate-100 dark:[&_:not(pre)>code]:bg-slate-800 [&_:not(pre)>code]:text-slate-800 dark:[&_:not(pre)>code]:text-sky-300 [&_:not(pre)>code]:rounded [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-xs [&_:not(pre)>code]:border [&_:not(pre)>code]:border-slate-200 dark:[&_:not(pre)>code]:border-slate-700
                   [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden [&_.katex-display]:py-1"
        dangerouslySetInnerHTML={{ __html: htmlContent }}
      />
    </div>
  );
};
