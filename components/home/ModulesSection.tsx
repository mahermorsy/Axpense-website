import { BarChart3, ClipboardCheck, DollarSign, LayoutDashboard, Store, Truck, UserCog, Users, Wrench } from 'lucide-react';
import { Section, SectionHead } from '../Section';
import type { Lang } from '@/lib/i18n';

// The main modules of the Axpense app sidebar (checked against the SaaS Sidebar.tsx, Dec 2026).
// "Aerial view" is left out: its map currently runs on simulated telemetry, not live GPS devices.
const MODULES = [
  { icon: LayoutDashboard, en: 'Dashboard', ar: 'لوحة التحكم' },
  { icon: Truck, en: 'Vehicles', ar: 'المركبات' },
  { icon: Wrench, en: 'Maintenance', ar: 'الصيانة' },
  { icon: ClipboardCheck, en: 'Inspections', ar: 'الفحوصات' },
  { icon: DollarSign, en: 'Expenses', ar: 'المصروفات' },
  { icon: Users, en: 'Drivers', ar: 'السائقون' },
  { icon: Store, en: 'Vendors', ar: 'الموردون' },
  { icon: BarChart3, en: 'Reports', ar: 'التقارير' },
  { icon: UserCog, en: 'Roles & Users', ar: 'الصلاحيات والمستخدمون' },
];

const T = {
  en: { eyebrow: 'Inside the platform', title: 'The modules your operations team works in', desc: 'The main modules you’ll find in the app’s sidebar once you log in.' },
  ar: { eyebrow: 'داخل المنصة', title: 'الوحدات التي يعمل عليها فريق التشغيل', desc: 'الوحدات الرئيسية التي ستجدها في القائمة الجانبية للتطبيق بعد تسجيل الدخول.' },
};

export function ModulesSection({ lang = 'en' }: { lang?: Lang }) {
  const t = T[lang];
  return (
    <Section>
      <SectionHead eyebrow={t.eyebrow} title={t.title} description={t.desc} />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-9">
        {MODULES.map(({ icon: Icon, ...label }) => (
          <li key={label.en} className="card-app flex flex-col items-center gap-3 px-3 py-5 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-sidebar-accent text-sidebar-primary"><Icon className="h-5 w-5" aria-hidden="true" /></span>
            <span className="text-sm font-medium text-foreground">{label[lang]}</span>
          </li>
        ))}
      </ul>
    </Section>
  );
}
