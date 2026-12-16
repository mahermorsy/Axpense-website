import Link from 'next/link';
import { getImageProps } from 'next/image';
import type { ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { lhref, type Lang } from '@/lib/i18n';
import { bookDemoHref, isExternalHref } from '@/lib/cta';
import { headingSlugger, safeHref, safeImageSrc } from '@/lib/blog-shared';

/**
 * Article Markdown → HTML, used by the public article page AND the admin preview so both
 * look the same.
 *
 * Security: react-markdown builds React elements from the Markdown syntax tree; it never uses
 * dangerouslySetInnerHTML. Raw HTML in the Markdown is dropped (`skipHtml`), so <script>,
 * <iframe>, event handlers etc. never reach the page. Every link and image URL goes through
 * `urlTransform`: links allow http(s)/mailto/tel/site paths/#anchors, images allow uploaded
 * files (/media/{id}) and https only; anything else (javascript:, data:, vbscript:) is removed.
 *
 * Supported (CommonMark + GFM): headings, bold, italic, strikethrough, lists, task lists,
 * links, images, blockquotes, inline code, code blocks, horizontal rules and tables.
 */
export function MarkdownContent({ markdown, lang, className = '' }: { markdown: string; lang: Lang; className?: string }) {
  const slug = headingSlugger();
  const text = (children: ReactNode): string =>
    Array.isArray(children) ? children.map(text).join('') : typeof children === 'string' || typeof children === 'number' ? String(children)
      : children && typeof children === 'object' && 'props' in children ? text((children as { props: { children?: ReactNode } }).props.children) : '';

  const h2 = 'mb-4 mt-10 scroll-mt-24 text-2xl font-bold text-foreground first:mt-0';
  const components: Components = {
    // The page title is the only H1, so "#" in an article becomes an H2.
    h1: ({ children }) => <h2 id={slug(text(children))} className={h2}>{children}</h2>,
    h2: ({ children }) => <h2 id={slug(text(children))} className={h2}>{children}</h2>,
    h3: ({ children }) => <h3 id={slug(text(children))} className="mb-3 mt-8 scroll-mt-24 text-xl font-semibold text-foreground">{children}</h3>,
    h4: ({ children }) => <h4 className="mb-2 mt-6 text-lg font-semibold text-foreground">{children}</h4>,
    h5: ({ children }) => <h5 className="mb-2 mt-4 font-semibold text-foreground">{children}</h5>,
    h6: ({ children }) => <h6 className="mb-2 mt-4 font-semibold text-foreground">{children}</h6>,
    p: ({ children }) => <p className="my-4">{children}</p>,
    strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
    ul: ({ children, className: c }) => <ul className={c?.includes('contains-task-list') ? 'my-4 space-y-2' : 'my-4 list-disc space-y-2 ps-6 marker:text-primary'}>{children}</ul>,
    ol: ({ children, start }) => <ol start={start} className="my-4 list-decimal space-y-2 ps-6 marker:font-semibold marker:text-primary">{children}</ol>,
    li: ({ children }) => <li className="ps-1">{children}</li>,
    a: ({ href = '', children }) => {
      if (!href) return <>{children}</>;
      const cls = 'font-medium text-primary underline underline-offset-2 hover:no-underline';
      // "/demo" means Book a Demo: follow NEXT_PUBLIC_BOOK_DEMO_URL like every other demo button.
      if (href === '/demo' && isExternalHref(bookDemoHref(lang))) return <a href={bookDemoHref(lang)} className={cls}>{children}</a>;
      if (href.startsWith('/')) return <Link href={lhref(lang, href)} className={cls}>{children}</Link>;
      if (href.startsWith('#')) return <a href={href} className={cls}>{children}</a>;
      return <a href={href} className={cls} rel="noopener noreferrer" target="_blank">{children}</a>;
    },
    img: ({ src, alt }) => {
      const s = typeof src === 'string' ? safeImageSrc(src) : '';
      if (!s) return null;
      /* eslint-disable @next/next/no-img-element -- plain <img> so Markdown images keep their natural height */
      // Uploaded images get a resized WebP/AVIF srcset; the 16:9 width/height only reserve space until the image loads.
      const opt = s.startsWith('/media/') ? getImageProps({ src: s, alt: alt ?? '', width: 1600, height: 900, sizes: '(min-width: 896px) 848px, 100vw' }).props : null;
      return opt
        ? <img {...opt} alt={alt ?? ''} loading="lazy" decoding="async" style={undefined} className="my-6 h-auto w-full rounded-xl border border-border" />
        : <img src={s} alt={alt ?? ''} loading="lazy" decoding="async" className="my-6 h-auto w-full rounded-xl border border-border" />;
      /* eslint-enable @next/next/no-img-element */
    },
    blockquote: ({ children }) => <blockquote className="my-6 rounded-xl border border-primary/20 border-s-4 border-s-primary bg-primary/5 px-5 py-1 text-foreground">{children}</blockquote>,
    hr: () => <hr className="my-10 border-border" />,
    pre: ({ children }) => <pre dir="ltr" className="my-6 overflow-x-auto rounded-xl bg-[hsl(200_30%_14%)] p-4 text-sm leading-6 text-white [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-white">{children}</pre>,
    code: ({ children }) => <code dir="ltr" className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.9em] text-foreground">{children}</code>,
    table: ({ children }) => (
      <div className="my-6 overflow-x-auto rounded-xl border border-border" tabIndex={0}>
        <table className="w-full min-w-[480px] text-start text-sm">{children}</table>
      </div>
    ),
    thead: ({ children }) => <thead className="bg-muted/60 text-foreground">{children}</thead>,
    tr: ({ children }) => <tr className="border-t border-border first:border-t-0">{children}</tr>,
    th: ({ children, style }) => <th scope="col" style={style} className="px-4 py-3 text-start font-semibold">{children ?? <span className="sr-only">{lang === 'ar' ? 'البند' : 'Item'}</span>}</th>,
    td: ({ children, style }) => <td style={style} className="px-4 py-3 align-top">{children}</td>,
    input: ({ checked }) => <input type="checkbox" checked={!!checked} readOnly disabled className="me-2 accent-[hsl(var(--primary))]" />,
  };

  return (
    <div className={`blog-md text-[17px] leading-8 text-muted-foreground [overflow-wrap:anywhere] ${className}`} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={components}
        urlTransform={(url, key) => (key === 'src' ? safeImageSrc(url) : safeHref(url))}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
