import Image from 'next/image';
import { safeImageSrc } from '@/lib/blog-shared';
import { BookOpen, ClipboardCheck, DollarSign, Package, Truck, Wrench, type LucideIcon } from 'lucide-react';

const COVERS: Record<string, { icon: LucideIcon; from: string; to: string }> = {
  'fleet-management': { icon: Truck, from: 'from-primary', to: 'to-panel-4' },
  'fleet-maintenance': { icon: Wrench, from: 'from-panel-3', to: 'to-primary' },
  'fleet-costs': { icon: DollarSign, from: 'from-primary', to: 'to-[hsl(180_45%_30%)]' },
  'fleet-inspections': { icon: ClipboardCheck, from: 'from-panel-2', to: 'to-primary' },
  'asset-management': { icon: Package, from: 'from-panel-4', to: 'to-primary' },
};

// The article's featured image when it has one; otherwise branded cover art (brand gradient,
// dot grid and the category icon). Only uploaded (/media/…) or https images are used.
// Uploaded images (/media/…) go through next/image, so each visitor downloads a WebP/AVIF at the size it is shown
// (tens of KB) instead of the original upload (often a 1–2 MB PNG). `sizes` says how wide the cover is displayed.
// `fit`: cards crop slightly to fill the frame (every card the same height); the article page shows the whole image.
export function BlogCover({ category, size = 'md', image, alt = '', priority = false, sizes = '(min-width: 1024px) 400px, (min-width: 768px) 50vw, 100vw', fit = size === 'md' ? 'cover' : 'contain' }: { category: string; size?: 'md' | 'lg'; image?: string; alt?: string; priority?: boolean; sizes?: string; fit?: 'cover' | 'contain' }) {
  const c = COVERS[category] ?? { icon: BookOpen, from: 'from-primary', to: 'to-panel-4' };
  const Icon = c.icon;
  const src = safeImageSrc(image);
  if (src.startsWith('/media/')) {
    return (
      <div className="relative h-full min-h-[inherit] w-full bg-muted">
        <Image src={src} alt={alt} fill sizes={sizes} preload={priority} loading={priority ? 'eager' : 'lazy'} className={fit === 'cover' ? 'object-cover' : 'object-contain'} />
      </div>
    );
  }
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async" className={`h-full w-full bg-muted ${fit === 'cover' ? 'object-cover' : 'object-contain'}`} />;
  }
  return (
    <div aria-hidden="true" className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br ${c.from} ${c.to}`}>
      <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '22px 22px' }} />
      <div className="absolute -bottom-16 -end-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
      <div className={`relative flex items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm ${size === 'lg' ? 'h-24 w-24' : 'h-16 w-16'}`}>
        <Icon className={`text-white ${size === 'lg' ? 'h-12 w-12' : 'h-8 w-8'}`} />
      </div>
    </div>
  );
}
