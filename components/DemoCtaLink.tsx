import Link from 'next/link';
import type { ReactNode } from 'react';

export function DemoCtaLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  return <Link href={href} className={className}>{children}</Link>;
}
