import type { Lang } from '@/lib/i18n';
import { splitQuickAnswer } from '@/lib/blog-shared';
import { MarkdownContent } from './MarkdownContent';

/**
 * The article text as it appears on the website: an opening "## Quick answer" section is shown
 * in the highlighted answer box, the rest is rendered as Markdown. Shared by the public article
 * page and the admin preview.
 */
export function ArticleBody({ markdown, lang, empty }: { markdown: string; lang: Lang; empty?: string }) {
  const { answer, body } = splitQuickAnswer(markdown ?? '');
  if (!answer && !body.trim()) return empty ? <p className="text-muted-foreground">{empty}</p> : null;
  return (
    <>
      {answer && (
        <section id="quick-answer" className="mb-10 rounded-2xl border border-primary/25 bg-panel-1 p-6">
          <h2 className="mb-2 text-lg font-semibold text-foreground">{answer.heading}</h2>
          <MarkdownContent markdown={answer.body} lang={lang} className="!text-foreground [&>p:first-child]:mt-0 [&>p:last-child]:mb-0" />
        </section>
      )}
      {body.trim() && <MarkdownContent markdown={body} lang={lang} />}
    </>
  );
}
