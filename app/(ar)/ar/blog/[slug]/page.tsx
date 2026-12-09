import { BlogRoute, blogMetadata, blogParams } from '@/lib/blog-route';

// New articles published from the admin work without a rebuild; pages refresh every 5 min
// and immediately after an admin change (/api/revalidate). Unknown slugs return 404.
export const dynamicParams = true;
export const revalidate = 300;
export async function generateStaticParams() {
  return blogParams('ar');
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = await params;
  return blogMetadata(p.slug, 'ar');
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const p = await params;
  return <BlogRoute slug={p.slug} lang="ar" />;
}
