import { ChevronDown } from 'lucide-react';
import { Section, SectionHead } from '../Section';
import type { Lang } from '@/lib/i18n';
import { inline } from '../seo/Md';

export const HOME_FAQS = {
  en: [
    { q: 'Who is Axpense built for?', a: 'Businesses in Egypt and MENA that run vehicles and machinery — logistics, construction, manufacturing, real estate, and more.' },
    { q: 'How do I get started?', a: 'Click Book a Demo to create your company account. The Axpense team reviews new accounts and helps you set up your vehicles; you can also contact us for a walkthrough.' },
    { q: 'Does Axpense work in Arabic?', a: 'Yes. The Axpense app has a full Arabic interface with a right-to-left layout, alongside English and French. The language is set in your company settings.' },
    { q: 'How are maintenance reminders triggered?', a: 'Service intervals can be set by kilometres driven or by date, so each vehicle is reminded based on how it is actually used.' },
  ],
  ar: [
    { q: 'لمن صُمم أكسبنس؟', a: 'للشركات في مصر ومنطقة الشرق الأوسط وشمال أفريقيا التي تشغّل مركبات ومعدات — اللوجستيات والمقاولات والتصنيع والعقارات وغيرها.' },
    { q: 'كيف أبدأ؟', a: 'اضغط «احجز عرضًا تجريبيًا» لإنشاء حساب شركتك. يراجع فريق أكسبنس الحسابات الجديدة ويساعدك في إضافة مركباتك، ويمكنك أيضًا التواصل معنا لجولة في المنتج.' },
    { q: 'هل يعمل أكسبنس باللغة العربية؟', a: 'نعم. يتوفر تطبيق أكسبنس بواجهة عربية كاملة من اليمين إلى اليسار، إلى جانب الإنجليزية والفرنسية. تُحدَّد اللغة من إعدادات الشركة.' },
    { q: 'كيف تعمل تنبيهات الصيانة؟', a: 'يمكن ضبط فترات الصيانة حسب الكيلومترات المقطوعة أو حسب التاريخ، فتصل التنبيهات لكل مركبة بناءً على استخدامها الفعلي.' },
  ],
};

export function FAQSection({ lang = 'en' }: { lang?: Lang }) {
  return (
    <Section>
      <SectionHead eyebrow={lang === 'ar' ? 'الأسئلة الشائعة' : 'FAQ'} title={lang === 'ar' ? 'أسئلة متكررة' : 'Common questions'} center />
      <div className="mx-auto flex max-w-2xl flex-col gap-3">
        {HOME_FAQS[lang].map((item) => <FaqItem key={item.q} q={item.q} a={item.a} />)}
      </div>
    </Section>
  );
}

// Visible accordion that opens without JavaScript (<details>/<summary>). The
// answer accepts markdown-lite links; FAQPage schema uses the plain text.
export function FaqItem({ q, a, lang = 'en' }: { q: string; a: string; lang?: Lang }) {
  return (
    <details className="card-app group p-5 open:border-primary/30">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-foreground">
        {q}
        <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 group-open:text-primary" aria-hidden="true" />
      </summary>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{inline(a, lang)}</p>
    </details>
  );
}
