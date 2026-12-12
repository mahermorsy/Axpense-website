'use client';

import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink, Eye, Save, Trash2 } from 'lucide-react';
import { useAdmin, uid } from '@/lib/admin/store';
import type { AdminPost } from '@/lib/admin/types';
import { Btn, Card, ConfirmDialog, Field, Input, Modal, PageHeader, Select, Textarea, cx, fmtDate } from '@/components/admin/ui';
import { MarkdownEditor } from '@/components/admin/MarkdownEditor';
import { CoverImageField, TagsField } from '@/components/admin/BlogFields';
import { ArticleBody } from '@/components/blog/ArticleBody';
import { BlogCover } from '@/components/blog/BlogCover';
import { CATEGORIES, CATEGORY_KEYS, blogPath, categoryLabel, formatPostDate, readingMinutes } from '@/lib/blog-shared';

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9؀-ۿ]+/g, '-').replace(/(^-|-$)/g, '');

function blank(authorId: string, authorName?: string): AdminPost {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: uid('P'), slug: '', title: '', excerpt: '', category: CATEGORY_KEYS[0], status: 'draft', lang: 'en', publishedAt: '', updatedAt: today,
    views: 0, authorId, authorName: authorName ?? 'Axpense Team', content: '', tags: [],
  };
}

export default function EditPostPage() {
  const params = useParams<{ id: string }>();
  const { posts, me, savePost, deletePost, toast, ready } = useAdmin();
  const router = useRouter();
  const isNew = params.id === 'new';
  const [post, setPost] = useState<AdminPost | null>(null);
  const [saved, setSaved] = useState<AdminPost | null>(null);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [preview, setPreview] = useState(false);
  const [del, setDel] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!ready || post) return;
    const found = posts.find((p) => p.id === params.id);
    const initial = isNew ? blank(me?.id ?? 'u1', me?.name) : found ?? null;
    setPost(initial);
    setSaved(isNew ? null : initial);
  }, [ready, posts, params.id, isNew, me, post]);

  const dirty = !!post && JSON.stringify(post) !== JSON.stringify(saved);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  if (!ready) return null;
  if (!post) return <Card className="p-10 text-center"><p className="font-semibold text-foreground">Article not found</p><Link href="/admin/blog" className="mt-2 inline-block text-sm text-primary hover:underline">Back to articles</Link></Card>;

  const set = (p: Partial<AdminPost>) => setPost({ ...post, ...p });
  const ar = post.lang === 'ar';
  const dir = ar ? 'rtl' : undefined;
  const seoTitle = post.seoTitle || post.title;
  const seoDesc = post.seoDescription || post.excerpt;
  const url = `axpense.net/${ar ? 'ar/' : ''}blog/${post.slug || 'your-article'}`;
  const livePath = saved?.status === 'published' ? blogPath(saved.slug, saved.lang) : null;
  const scheduled = post.status === 'published' && post.publishedAt > new Date().toISOString().slice(0, 10);

  async function save(status?: AdminPost['status']) {
    const next = { ...post!, status: status ?? post!.status };
    const errs: string[] = [];
    if (!next.title.trim()) errs.push('Add a title.');
    if (!next.slug.trim()) errs.push('Add a URL slug.');
    if (posts.some((p) => p.slug === next.slug && p.lang === next.lang && p.id !== next.id)) errs.push('Another article already uses this URL slug.');
    if (next.status === 'published') {
      if (!next.excerpt.trim()) errs.push('Add an excerpt before publishing.');
      if (!next.content.trim()) errs.push('Write the article content before publishing.');
      if (next.coverImageUrl && !next.coverImageAlt?.trim()) errs.push('Add alt text for the featured image.');
    }
    setErrors(errs);
    if (errs.length) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const today = new Date().toISOString().slice(0, 10);
    const draft = { ...next, updatedAt: today, publishedAt: next.status === 'published' ? next.publishedAt || today : next.publishedAt };
    setSaving(true);
    const result = await savePost(draft);
    setSaving(false);
    if (!result) return; // error toast already shown
    setPost(result);
    setSaved(result);
    toast(result.status === 'published' ? 'Article published — the website updates in a few seconds' : status === 'draft' && saved?.status === 'published' ? 'Article unpublished (now a draft)' : 'Draft saved');
    if (isNew || result.id !== post!.id) router.replace(`/admin/blog/${result.id}`);
  }

  return (
    <>
      <Link href="/admin/blog" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4" />All articles</Link>
      <PageHeader title={isNew ? 'New article' : 'Edit article'}
        desc={saved?.status === 'published' ? 'Published — changes go live when you click Update.' : 'Draft — not visible on the website.'}
        actions={<>
          {livePath && <a href={livePath} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"><ExternalLink className="h-4 w-4" />View</a>}
          <Btn onClick={() => setPreview(true)}><Eye />Preview</Btn>
          {saved?.status === 'published'
            ? <Btn disabled={saving} onClick={() => save('draft')}><Save />Unpublish</Btn>
            : <Btn disabled={saving} onClick={() => save('draft')}><Save />Save draft</Btn>}
          <Btn variant="primary" disabled={saving} onClick={() => save('published')}>{saved?.status === 'published' ? 'Update' : 'Publish'}</Btn>
        </>} />

      {errors.length > 0 && <div role="alert" className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{errors.map((e) => <p key={e}>{e}</p>)}</div>}
      {dirty && !isNew && <p className="mb-4 text-xs text-amber-700">You have unsaved changes.</p>}

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          <Card className="space-y-4 p-5">
            <Field label="Title" htmlFor="title">
              <Input id="title" value={post.title} dir={dir} onChange={(e) => set({ title: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })} placeholder="e.g. How to calculate fleet cost" />
            </Field>
            <Field label="Excerpt" htmlFor="excerpt" hint={`${post.excerpt.length}/160 — shown under the title, on the blog list and cards.`}>
              <Textarea id="excerpt" rows={2} maxLength={300} dir={dir} value={post.excerpt} onChange={(e) => set({ excerpt: e.target.value })} />
            </Field>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">Content</h2>
              <span className="text-xs text-muted-foreground">{readingMinutes({ excerpt: post.excerpt, content: post.content, language: post.lang })} min read</span>
            </div>
            <MarkdownEditor value={post.content} onChange={(content) => set({ content })} lang={post.lang} onError={(m) => toast(m, 'error')} />
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="space-y-4 p-5">
            <h2 className="text-base font-semibold text-foreground">Publishing</h2>
            <Field label="Status" htmlFor="status"><Select id="status" value={post.status} onChange={(e) => set({ status: e.target.value as AdminPost['status'] })}><option value="draft">Draft</option><option value="published">Published</option></Select></Field>
            <Field label="Publish date" htmlFor="pub" hint={scheduled ? 'Scheduled: the article goes live on this date.' : 'Leave empty to use the day you publish.'}><Input id="pub" type="date" value={post.publishedAt} onChange={(e) => set({ publishedAt: e.target.value })} /></Field>
            <Field label="Language" htmlFor="lang"><Select id="lang" value={post.lang} onChange={(e) => set({ lang: e.target.value as 'en' | 'ar' })}><option value="en">English</option><option value="ar">Arabic</option></Select></Field>
            {!isNew && (
              <dl className="grid grid-cols-2 gap-2 rounded-lg bg-muted/40 p-3 text-xs">
                <div><dt className="text-muted-foreground">Created</dt><dd className="font-medium text-foreground">{post.createdAt ? fmtDate(post.createdAt.slice(0, 10)) : '—'}</dd></div>
                <div><dt className="text-muted-foreground">Last updated</dt><dd className="font-medium text-foreground">{fmtDate(post.updatedAt)}</dd></div>
              </dl>
            )}
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="text-base font-semibold text-foreground">Featured image</h2>
            <CoverImageField value={post.coverImageUrl} onChange={(coverImageUrl) => set({ coverImageUrl, ...(coverImageUrl ? {} : { coverImageAlt: '' }) })} onError={(m) => toast(m, 'error')} />
            <Field label="Image alt text" htmlFor="alt" hint="Describe the image for screen readers and search engines.">
              <Input id="alt" value={post.coverImageAlt ?? ''} dir={dir} maxLength={200} disabled={!post.coverImageUrl} onChange={(e) => set({ coverImageAlt: e.target.value })} placeholder={post.coverImageUrl ? 'e.g. Technician inspecting a delivery van' : 'Upload an image first'} />
            </Field>
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="text-base font-semibold text-foreground">Details</h2>
            <Field label="URL slug" htmlFor="slug" hint={`/${ar ? 'ar/' : ''}blog/${post.slug || '…'}${saved?.status === 'published' && saved.slug !== post.slug ? ' — changing it breaks links to the old URL' : ''}`}>
              <Input id="slug" value={post.slug} onChange={(e) => { setSlugTouched(true); set({ slug: slugify(e.target.value) }); }} />
            </Field>
            <Field label="Category" htmlFor="cat">
              <Select id="cat" value={post.category} onChange={(e) => set({ category: e.target.value })}>
                {!CATEGORY_KEYS.includes(post.category as never) && <option value={post.category}>{post.category}</option>}
                {CATEGORY_KEYS.map((c) => <option key={c} value={c}>{CATEGORIES[c].en}</option>)}
              </Select>
            </Field>
            <Field label="Author" htmlFor="author"><Input id="author" value={post.authorName ?? ''} dir={dir} maxLength={120} onChange={(e) => set({ authorName: e.target.value })} placeholder="Axpense Team" /></Field>
            <Field label="Tags" htmlFor="tags" hint="Up to 15. Shown at the end of the article."><TagsField value={post.tags} onChange={(tags) => set({ tags })} dir={dir} /></Field>
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="text-base font-semibold text-foreground">Search engine (SEO)</h2>
            <Field label="SEO title" htmlFor="seot" hint={`${seoTitle.length}/60 characters`}><Input id="seot" value={post.seoTitle ?? ''} dir={dir} maxLength={70} placeholder={post.title || 'Defaults to the title'} onChange={(e) => set({ seoTitle: e.target.value })} /></Field>
            <Field label="Meta description" htmlFor="seod" hint={`${seoDesc.length}/155 characters`}><Textarea id="seod" rows={3} dir={dir} maxLength={170} value={post.seoDescription ?? ''} placeholder={post.excerpt || 'Defaults to the excerpt'} onChange={(e) => set({ seoDescription: e.target.value })} /></Field>
            <div className="rounded-lg border border-border p-3" aria-label="Google result preview" dir={dir}>
              <p className="truncate text-xs text-muted-foreground" dir="ltr">{url}</p>
              <p className={cx('truncate text-base', seoTitle.length > 60 ? 'text-amber-700' : 'text-[#1a0dab]')}>{seoTitle || 'Article title'} | Axpense</p>
              <p className="line-clamp-2 text-xs text-muted-foreground">{seoDesc || 'Meta description preview.'}</p>
            </div>
          </Card>

          {!isNew && <Btn variant="ghost" className="w-full text-destructive" onClick={() => setDel(true)}><Trash2 />Delete article</Btn>}
        </div>
      </div>

      <Modal open={preview} onClose={() => setPreview(false)} title="Preview — as it will appear on the website" wide>
        <article dir={ar ? 'rtl' : 'ltr'} lang={post.lang} className={ar ? 'font-arabic' : ''}>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span className="inline-block rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">{categoryLabel(post.category, post.lang)}</span>
            <span>{formatPostDate(post.publishedAt || new Date().toISOString(), post.lang)}</span>
            {post.authorName && <span>· {post.authorName}</span>}
          </div>
          <h1 className="mt-3 text-3xl font-bold text-foreground">{post.title || 'Untitled article'}</h1>
          {post.excerpt && <p className="mt-2 text-lg text-muted-foreground">{post.excerpt}</p>}
          <div className="my-6 aspect-[21/9] overflow-hidden rounded-2xl border border-border"><BlogCover category={post.category} size="lg" image={post.coverImageUrl} alt={post.coverImageAlt} /></div>
          <ArticleBody markdown={post.content} lang={post.lang} empty="No content yet." />
          {post.tags.length > 0 && <ul className="mt-8 flex flex-wrap gap-2">{post.tags.map((t) => <li key={t} className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">#{t}</li>)}</ul>}
        </article>
      </Modal>
      <ConfirmDialog open={del} onCancel={() => setDel(false)} onConfirm={async () => { await deletePost(post.id); toast('Article deleted'); router.replace('/admin/blog'); }} title="Delete this article?" body={`“${post.title}” will be removed from the website and the admin.`} />
    </>
  );
}
