import { redirect } from 'next/navigation';
import { demoRedirect } from '@/lib/contact-redirect';

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  redirect(demoRedirect('ar', await searchParams));
}
