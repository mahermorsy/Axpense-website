'use client';

import { useRef, useState, type ReactNode } from 'react';
import {
  Bold, Code, Columns2, Eye, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Loader2, Minus, PencilLine, Quote, SquareCode, Table,
} from 'lucide-react';
import { ArticleBody } from '@/components/blog/ArticleBody';
import { checkImageFile, uploadImage } from '@/lib/admin/api';
import type { Lang } from '@/lib/i18n';
import { cx } from './ui';

type Mode = 'split' | 'write' | 'preview';

/**
 * Markdown editor for blog articles: toolbar + keyboard shortcuts (Ctrl/Cmd+B, I, K), image
 * upload into the text, and a live preview rendered by the same component as the public
 * article page. The Markdown text is stored exactly as typed.
 */
export function MarkdownEditor({ value, onChange, lang, id = 'content', onError }: {
  value: string;
  onChange: (v: string) => void;
  lang: Lang;
  id?: string;
  onError?: (message: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<Mode>('split');
  const [uploading, setUploading] = useState(false);
  const rtl = lang === 'ar';

  /** Replace the selection, keeping the browser's undo history where supported. */
  function replace(start: number, end: number, text: string, selStart: number, selEnd: number) {
    const ta = ref.current;
    if (!ta) return;
    ta.focus();
    ta.setSelectionRange(start, end);
    const ok = typeof document !== 'undefined' && document.execCommand?.('insertText', false, text);
    if (!ok) onChange(ta.value.slice(0, start) + text + ta.value.slice(end));
    requestAnimationFrame(() => { ta.focus(); ta.setSelectionRange(selStart, selEnd); });
  }

  /** **bold**, *italic*, `code`, [text](url) … around the selection (or a placeholder). */
  function wrap(before: string, after: string, placeholder: string) {
    const ta = ref.current; if (!ta) return;
    const { selectionStart: s, selectionEnd: e } = ta;
    const sel = ta.value.slice(s, e) || placeholder;
    replace(s, e, before + sel + after, s + before.length, s + before.length + sel.length);
  }

  /** Prefix every selected line ("## ", "- ", "1. ", "> "). */
  function prefixLines(prefix: string | ((i: number) => string), placeholder: string) {
    const ta = ref.current; if (!ta) return;
    const v = ta.value;
    const start = v.lastIndexOf('\n', ta.selectionStart - 1) + 1;
    const endIdx = v.indexOf('\n', ta.selectionEnd);
    const end = endIdx === -1 ? v.length : endIdx;
    const lines = (v.slice(start, end) || placeholder).split('\n');
    const text = lines.map((l, i) => (typeof prefix === 'function' ? prefix(i) : prefix) + l.replace(/^(#{1,6}\s+|[-*+]\s+|\d+\.\s+|>\s?)/, '')).join('\n');
    replace(start, end, text, start, start + text.length);
  }

  /** Insert a block on its own lines at the cursor. */
  function block(text: string, selectFrom = 0, selectLen = 0) {
    const ta = ref.current; if (!ta) return;
    const { selectionStart: s, selectionEnd: e, value: v } = ta;
    const before = s > 0 && v[s - 1] !== '\n' ? '\n\n' : s > 1 && v[s - 2] !== '\n' ? '\n' : '';
    const after = v[e] && v[e] !== '\n' ? '\n\n' : '\n';
    const insert = before + text + after;
    const at = s + before.length + selectFrom;
    replace(s, e, insert, at, at + selectLen);
  }

  function link() {
    const ta = ref.current; if (!ta) return;
    const { selectionStart: s, selectionEnd: e } = ta;
    const label = ta.value.slice(s, e) || (rtl ? 'نص الرابط' : 'link text');
    const text = `[${label}](https://)`;
    replace(s, e, text, s + label.length + 3, s + text.length - 1);
  }

  async function insertImage(file: File) {
    const problem = checkImageFile(file);
    if (problem) { onError?.(problem); return; }
    setUploading(true);
    try {
      const media = await uploadImage(file);
      const alt = file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').trim() || 'image';
      block(`![${alt}](${media.url})`, 2, alt.length);
    } catch (e) {
      onError?.((e as Error).message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  const tools: { label: string; icon: ReactNode; run: () => void; key?: string }[] = [
    { label: 'Heading 2', icon: <Heading2 />, run: () => prefixLines('## ', rtl ? 'عنوان' : 'Heading') },
    { label: 'Heading 3', icon: <Heading3 />, run: () => prefixLines('### ', rtl ? 'عنوان فرعي' : 'Subheading') },
    { label: 'Bold (Ctrl+B)', icon: <Bold />, run: () => wrap('**', '**', rtl ? 'نص عريض' : 'bold text'), key: 'b' },
    { label: 'Italic (Ctrl+I)', icon: <Italic />, run: () => wrap('*', '*', rtl ? 'نص مائل' : 'italic text'), key: 'i' },
    { label: 'Bulleted list', icon: <List />, run: () => prefixLines('- ', rtl ? 'عنصر' : 'Item') },
    { label: 'Numbered list', icon: <ListOrdered />, run: () => prefixLines((i) => `${i + 1}. `, rtl ? 'عنصر' : 'Item') },
    { label: 'Link (Ctrl+K)', icon: <Link2 />, run: link, key: 'k' },
    { label: 'Quote', icon: <Quote />, run: () => prefixLines('> ', rtl ? 'اقتباس' : 'Quote') },
    { label: 'Inline code', icon: <Code />, run: () => wrap('`', '`', 'code') },
    { label: 'Code block', icon: <SquareCode />, run: () => block('```\ncode\n```', 4, 4) },
    { label: 'Table', icon: <Table />, run: () => block(rtl ? '| العمود 1 | العمود 2 |\n| --- | --- |\n| قيمة | قيمة |' : '| Column 1 | Column 2 |\n| --- | --- |\n| Value | Value |', 2, rtl ? 8 : 8) },
    { label: 'Horizontal rule', icon: <Minus />, run: () => block('---') },
  ];

  const btn = 'inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40 [&_svg]:h-4 [&_svg]:w-4';
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;

  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/40 px-2 py-1.5" role="toolbar" aria-label="Formatting">
        {tools.map((t) => (
          <button key={t.label} type="button" title={t.label} aria-label={t.label} className={btn} disabled={mode === 'preview'} onClick={t.run}>{t.icon}</button>
        ))}
        <button type="button" title="Upload image into the article" aria-label="Upload image into the article" className={btn} disabled={mode === 'preview' || uploading} onClick={() => fileRef.current?.click()}>
          {uploading ? <Loader2 className="animate-spin" /> : <ImagePlus />}
        </button>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void insertImage(f); }} />
        <div className="ms-auto flex rounded-lg border border-border bg-card p-0.5" role="group" aria-label="Editor view">
          {([['write', <PencilLine key="w" />, 'Write'], ['split', <Columns2 key="s" />, 'Split'], ['preview', <Eye key="p" />, 'Preview']] as const).map(([m, icon, label]) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}
              className={cx('inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium [&_svg]:h-3.5 [&_svg]:w-3.5', mode === m ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground', m === 'split' && 'hidden xl:inline-flex')}>
              {icon}{label}
            </button>
          ))}
        </div>
      </div>

      <div className={cx('grid', mode === 'split' && 'xl:grid-cols-2')}>
        <div className={cx(mode === 'preview' && 'hidden', mode === 'split' && 'xl:border-e xl:border-border')}>
          <label htmlFor={id} className="sr-only">Article content (Markdown)</label>
          <textarea
            ref={ref}
            id={id}
            value={value}
            dir={rtl ? 'rtl' : 'ltr'}
            spellCheck
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (!(e.ctrlKey || e.metaKey)) return;
              const tool = tools.find((t) => t.key === e.key.toLowerCase());
              if (tool) { e.preventDefault(); tool.run(); }
            }}
            placeholder={rtl ? '## الإجابة المختصرة\n\nاكتب المقال هنا باستخدام Markdown…' : '## Quick answer\n\nWrite the article here using Markdown…'}
            // Monospace fonts have no Arabic glyphs and break letter joining, so Arabic uses the Arabic font.
            className={cx('block min-h-[520px] w-full resize-y bg-card p-4 leading-7 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring', rtl ? 'font-arabic text-[15px]' : 'font-mono text-sm')}
          />
        </div>
        <div className={cx('max-h-[720px] min-h-[520px] overflow-y-auto bg-background p-5', mode === 'write' && 'hidden', mode === 'split' && 'hidden xl:block', rtl && 'font-arabic')} dir={rtl ? 'rtl' : 'ltr'} aria-label="Live preview">
          <ArticleBody markdown={value} lang={lang} empty={rtl ? 'ستظهر المعاينة هنا.' : 'The preview appears here.'} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/30 px-3 py-1.5 text-xs text-muted-foreground">
        <span>Markdown: <code>## Heading</code> · <code>**bold**</code> · <code>*italic*</code> · <code>- list</code> · <code>[link](https://…)</code> · tables. Start with <code>## Quick answer</code> to show the answer box.</span>
        <span className="tabular-nums">{words.toLocaleString('en-US')} words</span>
      </div>
    </div>
  );
}
