import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import { PricingView } from '@/components/pricing/PricingView';
import { loadPricing } from '@/lib/pricing-server';

const LANG = 'ar';

export const metadata: Metadata = buildMetadata({
  title: "أسعار برنامج إدارة الأسطول",
  description: "أسعار سنوية لإدارة الأسطول: 600 جنيه للمركبة في السوق المصري أو 55 دولارًا للسوق الدولي.",
  path: '/ar/pricing',
  enPath: '/pricing',
  pageType: 'page',
});

export default async function Page() {
  return <PricingView lang={LANG} config={await loadPricing()} />;
}
