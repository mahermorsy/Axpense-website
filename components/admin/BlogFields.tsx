'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ImageUp, Loader2, RefreshCw, Trash2, X } from 'lucide-react';
import { checkImageFile, MEDIA_MAX_BYTES, uploadImage } from '@/lib/admin/api';
import { safeImageSrc } from '@/lib/blog-shared';
import { cx } from './ui';

/**
 * Featured image picker: drag & drop or browse, client-side type/size check, upload to the API
 * (stored in the database, served at /media/{id}), preview, replace and remove.
 * While uploading, a local preview is shown; only the server URL is ever saved.
 */
export function CoverImageField({ value, onChange, onError }: { value?: string; onChange: (url: string | undefined) => void; onError: (msg: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [local, setLocal] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const [broken, setBroken] = useState(false);
  const src = local ?? safeImageSrc(value);

  useEffect(() => () => { if (local) URL.revokeObjectURL(local); }, [local]);
  useEffect(() => setBroken(false), [value]);

  async function pick(file: File | undefined) {
    if (!file) return;
    const problem = checkImageFile(file);
    if (problem) { onError(problem); return; }
    const preview = URL.createObjectURL(file);
    setLocal(preview);
    setBusy(true);
    try {
      const media = await uploadImage(file);
      onChange(media.url);
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
      setLocal(null);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div>
      <input ref={input} id="cover-file" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => void pick(e.target.files?.[0])} />
      {src ? (
        <div className="space-y-2">
          <div className="relative aspect-[16/9] overflow-hidden rounded-lg border border-border bg-muted">
            {broken
              ? <div className="flex h-full items-center justify-center p-4 text-center text-xs text-muted-foreground">The image can’t be loaded. Replace or remove it.</div>
              // eslint-disable-next-line @next/next/no-img-element
              : <img src={src} alt="Featured image preview" className="h-full w-full object-contain" onError={() => setBroken(true)} />}
            {busy && <div className="absolute inset-0 flex items-center justify-center bg-card/70"><Loader2 className="h-6 w-6 animate-spin text-primary" /><span className="sr-only">Uploading…</span></div>}
          </div>
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => input.current?.click()} className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border text-sm font-medium hover:bg-muted disabled:opacity-50"><RefreshCw className="h-4 w-4" />Replace</button>
            <button type="button" disabled={busy} onClick={() => onChange(undefined)} className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border text-sm font-medium text-destructive hover:bg-red-50 disabled:opacity-50"><Trash2 className="h-4 w-4" />Remove</button>
          </div>
        </div>
      ) : (
        <label
          htmlFor="cover-file"
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); void pick(e.dataTransfer.files?.[0]); }}
          className={cx('flex aspect-[16/9] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-4 text-center transition-colors', drag ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-muted/40')}
        >
          {busy ? <Loader2 className="h-6 w-6 animate-spin text-primary" /> : <ImageUp className="h-6 w-6 text-muted-foreground" />}
          <span className="text-sm font-medium text-foreground">Drop an image or click to upload</span>
          <span className="text-xs text-muted-foreground">JPG, PNG or WebP · max {MEDIA_MAX_BYTES / 1024 / 1024} MB · 1600×900 recommended</span>
        </label>
      )}
    </div>
  );
}

/** Tags: Enter or comma adds, × or Backspace removes. Commas are not allowed inside a tag. */
export function TagsField({ value, onChange, id = 'tags', dir }: { value: string[]; onChange: (tags: string[]) => void; id?: string; dir?: 'rtl' | 'ltr' }) {
  const [draft, setDraft] = useState('');
  const add = (raw: string) => {
    const parts = raw.split(',').map((t) => t.trim()).filter(Boolean);
    if (!parts.length) return;
    const next = [...value];
    for (const p of parts) if (!next.some((t) => t.toLowerCase() === p.toLowerCase()) && next.length < 15) next.push(p.slice(0, 40));
    onChange(next);
    setDraft('');
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(draft); }
    else if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1));
  };
  return (
    <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-input bg-card px-2 py-1.5 focus-within:ring-2 focus-within:ring-ring" dir={dir}>
      {value.map((t) => (
        <span key={t} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
          {t}
          <button type="button" aria-label={`Remove tag ${t}`} onClick={() => onChange(value.filter((x) => x !== t))} className="rounded-full hover:text-destructive"><X className="h-3 w-3" /></button>
        </span>
      ))}
      <input id={id} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKey} onBlur={() => add(draft)}
        placeholder={value.length ? '' : 'Add a tag and press Enter'} className="min-w-[8rem] flex-1 bg-transparent px-1 text-sm outline-none" />
    </div>
  );
}
