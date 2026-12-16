import Image from 'next/image';
import { CheckCircle2, Headphones, MessageCircle } from 'lucide-react';
import { LeadForm } from '@/components/LeadForm';
import type { Lang } from '@/lib/i18n';

// Soft edges so the photo's own background blends into the panel.
const FADE = { maskImage: 'linear-gradient(to right, transparent, #000 7%, #000 93%, transparent), linear-gradient(to bottom, transparent, #000 8%, #000 94%, transparent)', maskComposite: 'intersect', WebkitMaskComposite: 'source-in' } as const;

export function ContactSection({ lang }: { lang: Lang }) {
  const ar = lang === 'ar';
  const points = ar ? ['عرض المنتج', 'الأسعار والخطط', 'المساعدة في التطبيق', 'الإجابة عن أسئلتك'] : ['Product demo', 'Pricing & plans', 'Implementation support', 'Answers to your questions'];
  return <section id="contact-us" className="scroll-mt-16 bg-background px-5 py-12 sm:px-7 sm:py-16 lg:scroll-mt-20" aria-labelledby="home-contact-title">
    <div className="mx-auto grid max-w-[calc(theme(maxWidth.wrap)-3.5rem)] overflow-hidden rounded-3xl border border-border bg-card shadow-card lg:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.65fr)]">
      <div className="relative overflow-hidden bg-primary/5 p-6 lg:p-7">
        <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-primary"><Headphones className="h-4 w-4" />{ar ? 'تواصل معنا' : 'Contact Us'}</span>
        <h2 id="home-contact-title" className="mt-4 text-3xl font-bold leading-tight text-foreground">{ar ? 'تواصل مع' : 'Get in touch with'} <span className="text-primary">Axpense</span></h2>
        <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">{ar ? 'هل لديك أسئلة عن إدارة أسطولك وأصولك؟ فريقنا هنا لمساعدتك.' : 'Have questions about managing your fleet and assets? Our team is here to help.'}</p>
        <div className="mt-5 flex w-full max-w-sm justify-center rounded-2xl bg-gradient-to-br from-primary/10 to-sky-50 px-3 pb-1 pt-3">
          <Image src="/contact-fleet.webp" alt={ar ? 'مركبات أسطول متنوعة' : 'A fleet of vehicles'} width={362} height={197} sizes="330px" className="h-auto w-full max-w-[330px] mix-blend-multiply" style={FADE} />
        </div>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">{points.map(point => <li key={point} className="flex items-center gap-3 text-sm font-medium text-foreground"><CheckCircle2 className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />{point}</li>)}</ul>
      </div>
      <div className="min-w-0 p-6 lg:p-7"><div className="mb-4 flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><MessageCircle className="h-6 w-6" aria-hidden="true" /></span><div><h3 className="text-2xl font-bold text-foreground">{ar ? 'تواصل معنا' : 'Contact Us'}</h3><p className="mt-1 text-sm text-muted-foreground">{ar ? 'أرسل بياناتك وسيتواصل معك فريق أكسبنس قريبًا.' : 'Reach out and the Axpense team will get back to you soon.'}</p></div></div><LeadForm lang={lang} variant="contact" /></div>
    </div>
  </section>;
}
