import { SeoRoute, seoMetadata, seoParams } from '@/lib/seo-route';

// true (not false): these pages show related blog articles, so they are re-rendered when the
// blog changes; Next 16 answers 404 when such a page is regenerated under dynamicParams=false.
// Unknown slugs still 404 via notFound() in SeoRoute.
export const dynamicParams = true;
export function generateStaticParams() {
  return seoParams('feature');
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = await params;
  return seoMetadata(`/features/${p.slug}`, 'en');
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const p = await params;
  return <SeoRoute enPath={`/features/${p.slug}`} lang="en" />;
}
