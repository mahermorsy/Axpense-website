import type { IndustryPageData } from '@/components/IndustryPage';

// Legacy industry pages (noindex) still linked from the homepage. The six
// indexable industry pages live in content/seo/industries/.
// Copy states only capabilities confirmed in the SaaS (vehicles incl. machinery,
// km-based maintenance, inspections, drivers, work orders, parts, fuel, expenses,
// reports, alerts). Non-vehicle equipment, sites/projects, scheduling, GPS and
// route optimisation are not claimed (see lib/capabilities.ts).
export const INDUSTRIES: Record<string, { en: IndustryPageData; ar: IndustryPageData }> = {
  'real-estate': {
    en: {
      title: 'Fleet Management for Real Estate & Facilities',
      metaTitle: 'Fleet Management Software for Real Estate & Facilities',
      description: 'Manage the service and maintenance vehicles your property teams rely on: servicing, inspections, drivers and costs. Built for real estate and facility companies in Egypt.',
      intro: 'Property and facility teams depend on vans, pickups and service vehicles every day. Axpense keeps their servicing, inspections and costs in one place.',
      challenges: [
        'Service vehicles shared between properties, each with a clearly assigned driver',
        'Preventive maintenance based on the kilometres each vehicle drives',
        'Inspection checklists with pass and fail results for every vehicle',
        'Fuel, repair and other costs recorded against each vehicle',
        'Work orders and spare parts for every repair',
      ],
      relevantFeatures: [
        { label: 'Fleet Management', href: '/fleet-management-software' },
        { label: 'Fleet Maintenance', href: '/fleet-maintenance-software' },
        { label: 'Expense Management', href: '/features/expense-management' },
      ],
    },
    ar: {
      title: 'إدارة الأسطول لقطاع العقارات والمرافق',
      metaTitle: 'برنامج إدارة الأسطول لشركات العقارات والمرافق',
      description: 'أدر مركبات الخدمة والصيانة التي تعتمد عليها فرق العقارات: الصيانة والفحوصات والسائقين والتكاليف. مصمم لشركات العقارات وإدارة المرافق في مصر.',
      intro: 'تعتمد فرق العقارات والمرافق على الفانات والبيك أب ومركبات الخدمة كل يوم. يجمع أكسبنس صيانتها وفحوصاتها وتكاليفها في مكان واحد.',
      challenges: [
        'مركبات خدمة مشتركة بين العقارات، ولكل منها سائق معيّن بوضوح',
        'صيانة وقائية حسب الكيلومترات التي تقطعها كل مركبة',
        'قوائم فحص بنتيجة نجاح أو رسوب لكل مركبة',
        'الوقود والإصلاحات والتكاليف الأخرى مسجلة على كل مركبة',
        'أوامر عمل وقطع غيار لكل إصلاح',
      ],
      relevantFeatures: [
        { label: 'إدارة الأسطول', href: '/fleet-management-software' },
        { label: 'صيانة الأسطول', href: '/fleet-maintenance-software' },
        { label: 'إدارة المصروفات', href: '/features/expense-management' },
      ],
    },
  },

  healthcare: {
    en: {
      title: 'Fleet Management for Healthcare',
      metaTitle: 'Fleet Management Software for Healthcare',
      description: 'Keep ambulances and patient-transport vehicles serviced, inspected and documented. Built for healthcare providers in Egypt.',
      intro: 'Ambulances and patient-transport vehicles cannot miss a service. Axpense keeps their maintenance, inspections and costs in one record per vehicle.',
      challenges: [
        'Preventive maintenance based on the kilometres each vehicle drives',
        'Inspection checklists with pass and fail results for every vehicle',
        'A full service history for each ambulance or transport vehicle',
        'Fuel and maintenance costs per vehicle',
        'Alerts when a service is due or overdue',
      ],
      relevantFeatures: [
        { label: 'Fleet Maintenance', href: '/fleet-maintenance-software' },
        { label: 'Inspections', href: '/features/inspection-management' },
        { label: 'Expense Management', href: '/features/expense-management' },
      ],
    },
    ar: {
      title: 'إدارة الأسطول لقطاع الرعاية الصحية',
      metaTitle: 'برنامج إدارة الأسطول لقطاع الرعاية الصحية',
      description: 'حافظ على صيانة سيارات الإسعاف ومركبات نقل المرضى وفحصها وتوثيقها. مصمم لمقدمي الرعاية الصحية في مصر.',
      intro: 'لا تحتمل سيارات الإسعاف ومركبات نقل المرضى تفويت صيانة. يجمع أكسبنس صيانتها وفحوصاتها وتكاليفها في سجل واحد لكل مركبة.',
      challenges: [
        'صيانة وقائية حسب الكيلومترات التي تقطعها كل مركبة',
        'قوائم فحص بنتيجة نجاح أو رسوب لكل مركبة',
        'سجل صيانة كامل لكل سيارة إسعاف أو مركبة نقل',
        'تكاليف الوقود والصيانة لكل مركبة',
        'تنبيهات عند اقتراب موعد الصيانة أو تأخرها',
      ],
      relevantFeatures: [
        { label: 'صيانة الأسطول', href: '/fleet-maintenance-software' },
        { label: 'الفحوصات', href: '/features/inspection-management' },
        { label: 'إدارة المصروفات', href: '/features/expense-management' },
      ],
    },
  },

  'travel-hospitality': {
    en: {
      title: 'Fleet Management for Travel & Hospitality',
      metaTitle: 'Fleet Management Software for Travel & Hospitality',
      description: 'Manage guest-transport vehicles, their maintenance, inspections and fuel costs. Built for travel and hospitality operators in Egypt.',
      intro: 'Guest transport vehicles need to be reliable every day. Axpense keeps maintenance on schedule and costs visible.',
      challenges: [
        'A clearly assigned driver for each transport vehicle',
        'Preventive maintenance so vehicles don’t fail during guest transport',
        'Fuel and operating cost tracking across a mixed vehicle fleet',
        'Inspection records for passenger-carrying vehicles',
        'Reports on what each vehicle costs to run',
      ],
      relevantFeatures: [
        { label: 'Fleet Management', href: '/fleet-management-software' },
        { label: 'Fleet Maintenance', href: '/fleet-maintenance-software' },
        { label: 'Expense Management', href: '/features/expense-management' },
      ],
    },
    ar: {
      title: 'إدارة الأسطول للسياحة والضيافة',
      metaTitle: 'برنامج إدارة الأسطول لقطاع السياحة والضيافة',
      description: 'أدر مركبات نقل الضيوف وصيانتها وفحوصاتها وتكاليف وقودها. مصمم لشركات السياحة والضيافة في مصر.',
      intro: 'يجب أن تكون مركبات نقل الضيوف موثوقة كل يوم. يبقي أكسبنس الصيانة في موعدها والتكاليف ظاهرة.',
      challenges: [
        'سائق معيّن بوضوح لكل مركبة نقل',
        'صيانة وقائية حتى لا تتعطل المركبات أثناء نقل الضيوف',
        'تتبع الوقود وتكاليف التشغيل في أسطول متنوع',
        'سجلات فحص المركبات التي تنقل الركاب',
        'تقارير بتكلفة تشغيل كل مركبة',
      ],
      relevantFeatures: [
        { label: 'إدارة الأسطول', href: '/fleet-management-software' },
        { label: 'صيانة الأسطول', href: '/fleet-maintenance-software' },
        { label: 'إدارة المصروفات', href: '/features/expense-management' },
      ],
    },
  },
};
