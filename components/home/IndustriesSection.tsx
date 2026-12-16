import Link from 'next/link';
import { Building, Factory, HardHat, HeartPulse, Hotel, Truck, type LucideIcon } from 'lucide-react';
import { lhref, type Lang } from '@/lib/i18n';

type Copy = { title: string; desc: string; points: string[] };
type Industry = { icon: LucideIcon; href: string; en: Copy; ar: Copy };

// Points state only capabilities confirmed in the SaaS (see lib/capabilities.ts):
// no live GPS (the app's map uses simulated telemetry), route optimisation,
// non-vehicle equipment, sites/projects or production lines.
const INDUSTRIES: Industry[] = [
  { icon: Truck, href: '/industries/logistics',
    en: { title: 'Logistics & Transportation', desc: 'Keep trucks and vans serviced on time, track fuel and costs, and know who drives each vehicle.', points: ['Km-based preventive maintenance', 'Fuel and expense tracking', 'Driver assignment'] },
    ar: { title: 'اللوجستيات والنقل', desc: 'حافظ على صيانة الشاحنات والفانات في موعدها، وتابع الوقود والتكاليف، واعرف من يقود كل مركبة.', points: ['صيانة وقائية حسب الكيلومترات', 'تتبع الوقود والمصروفات', 'تعيين السائقين'] } },
  { icon: HardHat, href: '/industries/construction',
    en: { title: 'Construction', desc: 'Keep pickups, trucks and machinery serviced, inspected and costed.', points: ['Trucks, pickups and machinery records', 'Inspection checklists', 'Repair and spare parts costs'] },
    ar: { title: 'المقاولات والإنشاءات', desc: 'حافظ على صيانة البيك أب والشاحنات والمعدات الثقيلة وفحصها ومعرفة تكلفتها.', points: ['سجلات الشاحنات والبيك أب والمعدات', 'قوائم الفحص', 'تكاليف الإصلاح وقطع الغيار'] } },
  { icon: Factory, href: '/industries/manufacturing',
    en: { title: 'Manufacturing', desc: 'Keep delivery trucks, staff buses and company cars serviced, with parts and costs per vehicle.', points: ['Preventive maintenance', 'Spare parts lifecycle', 'Cost per vehicle'] },
    ar: { title: 'التصنيع', desc: 'حافظ على صيانة شاحنات التوزيع وحافلات الموظفين وسيارات الشركة، مع قطع الغيار والتكاليف لكل مركبة.', points: ['الصيانة الوقائية', 'دورة حياة قطع الغيار', 'التكلفة لكل مركبة'] } },
  { icon: Building, href: '/industries/real-estate',
    en: { title: 'Real Estate & Facilities', desc: 'Manage the service vehicles your property teams rely on, with servicing, inspections and costs.', points: ['Vehicle records and drivers', 'Service history per vehicle', 'Work orders and repair costs'] },
    ar: { title: 'العقارات والمرافق', desc: 'أدر مركبات الخدمة التي تعتمد عليها فرق العقارات، مع الصيانة والفحوصات والتكاليف.', points: ['سجلات المركبات والسائقين', 'سجل الصيانة لكل مركبة', 'أوامر العمل وتكاليف الإصلاح'] } },
  { icon: Hotel, href: '/industries/travel-hospitality',
    en: { title: 'Travel & Hospitality', desc: 'Keep guest-transport vehicles inspected, serviced and costed before every season.', points: ['Pre-trip inspections', 'Km-based servicing', 'Cost per vehicle'] },
    ar: { title: 'السياحة والضيافة', desc: 'حافظ على فحص مركبات نقل الضيوف وصيانتها ومعرفة تكلفتها قبل كل موسم.', points: ['فحص ما قبل الرحلة', 'صيانة حسب الكيلومترات', 'التكلفة لكل مركبة'] } },
  { icon: HeartPulse, href: '/industries/healthcare',
    en: { title: 'Healthcare', desc: 'Keep ambulances and patient-transport vehicles serviced, inspected and documented.', points: ['Scheduled servicing', 'Inspection checklists', 'Service history per vehicle'] },
    ar: { title: 'الرعاية الصحية', desc: 'حافظ على صيانة سيارات الإسعاف ومركبات نقل المرضى وفحصها وتوثيقها.', points: ['صيانة مجدولة', 'قوائم الفحص', 'سجل الصيانة لكل مركبة'] } },
];

const T = {
  en: { badge: 'Industry solutions', title: 'Built for ', accent: 'every industry', sub: 'One platform for the vehicles and machinery each industry runs, from servicing to costs.' },
  ar: { badge: 'حلول القطاعات', title: 'مصمم ', accent: 'لكل القطاعات', sub: 'منصة واحدة للمركبات والمعدات التي يعتمد عليها كل قطاع، من الصيانة إلى التكاليف.' },
};

// Layout copied from the Axpense app's "Built for Every Industry" section.
export function IndustriesSection({ lang = 'en' }: { lang?: Lang }) {
  const t = T[lang];
  return (
    <section className="bg-gradient-light py-16 sm:py-20">
      <div className="mx-auto max-w-wrap px-5 sm:px-7">
        <div className="mx-auto mb-10 max-w-3xl text-center sm:mb-12">
          <span className="mb-4 inline-block rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary">{t.badge}</span>
          <h2 className="mb-4 text-3xl font-bold text-foreground sm:text-4xl lg:text-5xl">{t.title}<span className="text-gradient">{t.accent}</span></h2>
          <p className="text-lg text-muted-foreground">{t.sub}</p>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {INDUSTRIES.map(({ icon: Icon, href, ...copy }) => {
            const { title, desc, points } = copy[lang];
            return (
              <Link key={href} href={lhref(lang, href)} className="group h-full rounded-2xl border border-border bg-gradient-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-card">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="mb-3 text-xl font-semibold text-foreground transition-colors group-hover:text-primary">{title}</h3>
                <p className="mb-5 text-muted-foreground">{desc}</p>
                <ul className="space-y-2.5">
                  {points.map((p) => (
                    <li key={p} className="flex items-center gap-2.5 text-sm text-muted-foreground"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{p}</li>
                  ))}
                </ul>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
