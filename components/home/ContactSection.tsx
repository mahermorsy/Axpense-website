import { CheckCircle2, MessageCircle, Truck } from 'lucide-react';
import { LeadForm } from '@/components/LeadForm';
import type { Lang } from '@/lib/i18n';

export function ContactSection({ lang }: { lang: Lang }) {
  const ar = lang === 'ar';
  const points = ar ? ['عرض المنتج', 'الأسعار والخطط', 'المساعدة في التطبيق', 'الإجابة عن أسئلتك'] : ['Product demo', 'Pricing & plans', 'Implementation support', 'Answers to your questions'];
  return <section id="contact-us" className="scroll-mt-24 bg-background px-5 py-16 sm:px-7 sm:py-20" aria-labelledby="home-contact-title">
    <div className="mx-auto grid max-w-7xl overflow-hidden rounded-3xl border border-border bg-card shadow-card lg:grid-cols-[minmax(260px,0.85fr)_minmax(0,1.65fr)]">
      <div className="bg-primary/5 p-6 sm:p-9 lg:p-10">
        <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-primary"><MessageCircle className="h-4 w-4" />{ar ? 'تواصل معنا' : 'Contact Us'}</span>
        <h2 id="home-contact-title" className="mt-6 text-3xl font-bold text-foreground sm:text-4xl">{ar ? 'تواصل مع' : 'Get in touch with'} <span className="text-primary">Axpense</span></h2>
        <p className="mt-4 leading-7 text-muted-foreground">{ar ? 'هل لديك أسئلة عن إدارة أسطولك وأصولك؟ فريقنا هنا لمساعدتك.' : 'Have questions about managing your fleet and assets? Our team is here to help.'}</p>
        <Truck className="mt-8 h-16 w-16 text-primary/70" aria-hidden="true" />
        <ul className="mt-7 grid gap-3">{points.map(point => <li key={point} className="flex items-center gap-3 text-sm font-medium text-foreground"><CheckCircle2 className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />{point}</li>)}</ul>
      </div>
      <div className="min-w-0 p-6 sm:p-9 lg:p-10"><h3 className="text-2xl font-bold text-foreground">{ar ? 'تواصل معنا' : 'Contact Us'}</h3><p className="mb-6 mt-2 text-sm text-muted-foreground">{ar ? 'أرسل بياناتك وسيتواصل معك فريق أكسبنس قريبًا.' : 'Reach out and the Axpense team will get back to you soon.'}</p><LeadForm lang={lang} /></div>
    </div>
  </section>;
}
