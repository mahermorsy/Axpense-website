import Link from 'next/link';
import type { ReactNode } from 'react';
import { isExternalHref } from '@/lib/cta';

/** Book a Demo link: a plain <a> for an external booking URL, otherwise a Next link. */
export function DemoCtaLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  if (isExternalHref(href)) return <a href={href} className={className}>{children}</a>;
  return <Link href={href} className={className}>{children}</Link>;
}
