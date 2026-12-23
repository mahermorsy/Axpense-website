import Link from 'next/link';
import {
  Bell, BarChart3, CalendarClock, ClipboardCheck, ClipboardList, DollarSign, Fuel, Globe2, Headphones, Languages, Package, Rocket,
  ShieldCheck, Smartphone, Truck, UserCheck, Users, type LucideIcon,
} from 'lucide-react';
import { LivePricingCalculator as PricingCalculator } from './LivePricingCalculator';
import { PageBreadcrumbs } from '@/components/seo/PageBreadcrumbs';
import { JsonLd } from '@/components/seo/JsonLd';
import { FaqItem } from '@/components/home/FAQSection';
import { CtaBand } from '@/components/ui/AppSections';
import { TRUST_AR, TRUST_EN } from '@/components/home/TrustLine';
import { faqSchema, softwareApplicationSchema } from '@/lib/schema';
import { isConfirmed, type Capability } from '@/lib/capabilities';
import { getCurrency, money, type PricingConfig } from '@/lib/pricing';
import { lhref, type Lang } from '@/lib/i18n';
import { primaryCta } from '@/lib/cta';
import { plain } from '@/components/seo/Md';

type Feature = { icon: LucideIcon; en: string; ar: string; d: { en: string; ar: string }; href?: string; requires?: Capability; soon?: boolean };

// Everything is included in every subscription — no plan tiers to compare.
const FEATURES: Feature[] = [
  { icon: Truck, en: 'Vehicle Management', ar: 'إدارة المركبات', d: { en: 'Every vehicle, its documents and history in one place.', ar: 'كل مركبة ووثائقها وسجلها في مكان واحد.' }, href: '/features/vehicle-management' },
  { icon: Fuel, en: 'Fuel Management', ar: 'إدارة الوقود', d: { en: 'Record fill-ups and follow fuel costs per vehicle.', ar: 'سجّل التعبئة وتابع تكلفة الوقود لكل مركبة.' }, href: '/features/fuel-management', requires: 'fuelModule' },
  { icon: DollarSign, en: 'Expense Tracking', ar: 'تتبع المصروفات', d: { en: 'Log every fleet expense and see where money goes.', ar: 'سجّل كل مصروفات الأسطول واعرف أين تُنفق.' }, href: '/features/expense-management' },
  { icon: CalendarClock, en: 'Preventive Maintenance', ar: 'الصيانة الوقائية', d: { en: 'Service reminders by distance traveled.', ar: 'تذكيرات الصيانة حسب المسافة المقطوعة.' }, href: '/features/preventive-maintenance' },
  { icon: ClipboardList, en: 'Work Orders', ar: 'أوامر العمل', d: { en: 'Plan maintenance jobs and their tasks.', ar: 'خطّط أعمال الصيانة ومهامها.' }, href: '/features/work-orders', requires: 'workOrders' },
  { icon: ClipboardCheck, en: 'Vehicle Inspections', ar: 'فحص المركبات', d: { en: 'Inspections with a checklist for each vehicle.', ar: 'فحوصات بقائمة تحقق لكل مركبة.' }, href: '/features/inspection-management' },
  { icon: Package, en: 'Parts Management', ar: 'إدارة قطع الغيار', d: { en: 'Track vehicle parts and their lifecycle.', ar: 'تابع قطع الغيار ودورة حياتها.' }, href: '/features/spare-parts' },
  { icon: Users, en: 'Driver Management', ar: 'إدارة السائقين', d: { en: 'Driver records in one list.', ar: 'بيانات السائقين في قائمة واحدة.' }, href: '/features/drivers' },
  { icon: UserCheck, en: 'Assignments', ar: 'تعيين المركبات', d: { en: 'Know which driver has which vehicle.', ar: 'اعرف أي سائق يستخدم أي مركبة.' }, href: '/features/drivers' },
  { icon: BarChart3, en: 'Dashboard & Reports', ar: 'لوحات المتابعة والتقارير', d: { en: 'Costs and activity at a glance.', ar: 'التكاليف والنشاط في نظرة واحدة.' }, href: '/features/reports-analytics' },
  { icon: Bell, en: 'Alerts & Reminders', ar: 'التنبيهات والتذكيرات', d: { en: 'Get notified before something is due.', ar: 'تنبيه قبل موعد الاستحقاق.' }, href: '/features/preventive-maintenance', requires: 'alerts' },
  { icon: Smartphone, en: 'Mobile Access', ar: 'الوصول من الجوال', d: { en: 'Use Axpense from your phone.', ar: 'استخدم أكسبنس من جوالك.' }, soon: true },
];

const T = {
  en: {
    crumb: 'Pricing', badge: 'Simple per-vehicle pricing',
    h1a: 'Fleet management software pricing,', h1b: 'per vehicle',
    sub: 'A simple, transparent plan that scales with your fleet.',
    featTitle: 'What’s included in your plan', featSub: 'Everything you need to manage, track, and optimize your fleet.', soon: 'Coming soon',
    menaTitle: 'Local prices for Egypt, the Gulf and the wider region', menaSub: 'Prices are set per market in each currency, not converted from a daily exchange rate, so your price doesn’t move when currencies do.',
    menaNote: 'Prices are shown per vehicle per month. Annual billing saves {p}%.',
    trustTitle: 'Onboarding and support included',
    trust: [
      { icon: Rocket, title: 'Live in one day', desc: 'We help you add your vehicles, set your first maintenance intervals and show your team the daily routine.' },
      { icon: Languages, title: 'Arabic & English', desc: 'Your team works in the language they prefer, from the workshop to management.' },
      { icon: Headphones, title: 'Free onboarding', desc: 'Onboarding is included in every subscription, whatever your fleet size.' },
      { icon: ShieldCheck, title: 'Free sign-up', desc: 'Sign up without a credit card. Your account is activated after our team reviews it.' },
    ],
    faqTitle: 'Pricing questions',
    cta: { title: 'See your fleet in Axpense', accent: 'this week', subtitle: 'Sign up for free, or talk to our team about a larger fleet.', sales: 'Contact Us' },
  },
  ar: {
    crumb: 'الأسعار', badge: 'تسعير بسيط حسب المركبة',
    h1a: 'أسعار برنامج إدارة الأسطول', h1b: 'حسب عدد المركبات',
    sub: 'خطة بسيطة وواضحة تنمو مع أسطولك.',
    featTitle: 'ما تشمله خطتك', featSub: 'كل ما تحتاجه لإدارة أسطولك ومتابعته وتحسينه.', soon: 'قريبًا',
    menaTitle: 'أسعار محلية لمصر والخليج والمنطقة', menaSub: 'نحدد السعر لكل سوق بعملته، ولا نحوّله يوميًا من سعر الصرف، فلا يتغير سعرك مع تقلب العملات.',
    menaNote: 'الأسعار لكل مركبة شهريًا. الاشتراك السنوي يوفّر {p}%.',
    trustTitle: 'التهيئة والدعم متضمنان',
    trust: [
      { icon: Rocket, title: 'التشغيل خلال يوم', desc: 'نساعدك في إضافة مركباتك وضبط أول فترات صيانة وتعريف فريقك بالروتين اليومي.' },
      { icon: Languages, title: 'العربية والإنجليزية', desc: 'يعمل فريقك باللغة التي يفضّلها، من الورشة إلى الإدارة.' },
      { icon: Headphones, title: 'تهيئة مجانية', desc: 'التهيئة متضمنة في كل اشتراك أيًّا كان حجم أسطولك.' },
      { icon: ShieldCheck, title: 'التسجيل مجاني', desc: 'سجّل بدون بطاقة ائتمان، ويُفعَّل حسابك بعد مراجعة فريقنا له.' },
    ],
    faqTitle: 'أسئلة عن الأسعار',
    cta: { title: 'شاهد أسطولك على أكسبنس', accent: 'هذا الأسبوع', subtitle: 'سجّل مجانًا، أو تحدث مع فريقنا عن أسطول أكبر.', sales: 'تواصل معنا' },
  },
};

export function pricingFaqs(_config: PricingConfig, lang: Lang) {
  return lang === 'ar' ? [
    { q:'كيف يُحسب السعر؟', a:'داخل مصر 600 جنيه لكل مركبة سنويًا. خارج مصر السعر المرجعي 55 دولارًا لكل مركبة سنويًا، وتُعرض العملات الأخرى بتحويل استرشادي.' },
    { q:'كيف تتم الفوترة؟', a:'الدفع سنوي.' },
  ] : [
    { q:'How is pricing calculated?', a:'In Egypt the price is 600 EGP per vehicle annually. Outside Egypt the reference price is 55 USD per vehicle annually, with indicative conversions to other currencies.' },
    { q:'How does billing work?', a:'Billing is annual.' },
  ];
}

export function PricingView({ lang, config }: { lang: Lang; config: PricingConfig }) {
  const t = T[lang];
  const faqs = pricingFaqs(config, lang);
  const features = FEATURES.filter((f) => f.soon || isConfirmed(f.requires));
  const path = lhref(lang, '/pricing');
  return (
    <div className="bg-gradient-hero">
      <JsonLd data={softwareApplicationSchema({ name: 'Axpense', description: t.sub, path, lang, featureList: features.filter((f) => !f.soon).map((f) => f[lang]) })} />
      <JsonLd data={faqSchema(faqs.map((f) => ({ q: f.q, a: plain(f.a) })))} />
      <PageBreadcrumbs lang={lang} label={t.crumb} path="/pricing" visuallyHidden />

      <section className="relative overflow-hidden pb-16 pt-10 sm:pt-12">
        <div aria-hidden="true" className="pointer-events-none absolute left-1/4 top-0 h-96 w-96 rounded-full bg-primary/5 blur-3xl" />
        <div className="relative mx-auto max-w-wrap px-5 sm:px-7">
          <div className="mx-auto mb-8 max-w-6xl text-center">
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl text-balance rtl:leading-[1.3]">{t.h1a} {t.h1b}</h1>
            <p className="mt-4 text-lg text-muted-foreground sm:text-xl">{t.sub}</p>
          </div>

          <PricingCalculator config={config} lang={lang}>
            <section aria-labelledby="included-title" className="pt-6">
              <div className="mx-auto mb-8 max-w-2xl text-center">
                <h2 id="included-title" className="text-2xl font-bold text-foreground sm:text-3xl text-balance">{t.featTitle}</h2>
                <p className="mt-3 text-muted-foreground sm:text-lg">{t.featSub}</p>
              </div>
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {features.map(({ icon: Icon, href, soon, d, ...f }) => {
                  const body = (
                    <>
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-7 w-7" aria-hidden="true" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2 font-bold text-foreground">{f[lang]}{soon && <span className="rounded-full bg-muted/60 px-2 py-0.5 text-xs font-medium text-muted-foreground">{t.soon}</span>}</span>
                        <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{d[lang]}</span>
                      </span>
                    </>
                  );
                  return (
                    <li key={f.en} className="h-full">
                      {href ? (
                        <Link href={lhref(lang, href)} className="flex h-full items-start gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/40">{body}</Link>
                      ) : (
                        <div className="flex h-full items-start gap-4 rounded-2xl border border-dashed border-border bg-card p-5">{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          </PricingCalculator>
        </div>
      </section>

      <section className="pb-4"><div className="mx-auto max-w-wrap px-5 sm:px-7"><div className="mx-auto flex max-w-3xl items-start gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Globe2 className="h-5 w-5" aria-hidden="true" /></span><div><h2 className="text-lg font-bold text-foreground">{lang === 'ar' ? 'الأسعار حسب السوق' : 'Pricing by market'}</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{lang === 'ar' ? 'سعر مصر مستقل، وتُحسب العملات الأخرى من الدولار بسعر صرف استرشادي.' : 'The Egypt price is independent; other currencies are indicative conversions from USD.'}</p></div></div></div></section>

      <section className="py-16">
        <div className="mx-auto max-w-wrap px-5 sm:px-7">
          <h2 className="mb-8 text-center text-2xl font-bold text-foreground sm:text-3xl">{t.trustTitle}</h2>
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {t.trust.map(({ icon: Icon, title, desc }) => (
              <li key={title} className="card-app p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-primary"><Icon className="h-5 w-5 text-primary-foreground" aria-hidden="true" /></span>
                <h3 className="mt-4 font-semibold text-foreground">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-border bg-gradient-light py-16">
        <div className="mx-auto max-w-3xl px-5 sm:px-7">
          <h2 className="mb-8 text-center text-2xl font-bold text-foreground sm:text-3xl">{t.faqTitle}</h2>
          <div className="flex flex-col gap-3">{faqs.map((f) => <FaqItem key={f.q} q={f.q} a={f.a} lang={lang} />)}</div>
        </div>
      </section>

      <CtaBand title={t.cta.title} accent={t.cta.accent} subtitle={t.cta.subtitle} primary={primaryCta(lang)} secondary={{ label: t.cta.sales, href: lhref(lang, '/') + '#contact-us' }} checks={lang === 'ar' ? TRUST_AR : TRUST_EN} />
    </div>
  );
}
