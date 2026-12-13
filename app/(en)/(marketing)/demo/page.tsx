import { redirect } from 'next/navigation';
import { contactRedirect } from '@/lib/contact-redirect';

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  redirect(contactRedirect('en', await searchParams));
}
