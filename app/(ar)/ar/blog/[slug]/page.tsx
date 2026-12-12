import { BlogRoute, blogMetadata } from '@/lib/blog-route';

// Publication status is checked for each request.
export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = await params;
  return blogMetadata(p.slug, 'ar');
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const p = await params;
  return <BlogRoute slug={p.slug} lang="ar" />;
}
