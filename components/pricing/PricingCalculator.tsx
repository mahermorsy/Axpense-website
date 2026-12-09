'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Minus, Plus } from 'lucide-react';
import { annualPerVehicle, money, planQuery, quote, type PricingConfig } from '@/lib/pricing';
import { lhref, type Lang } from '@/lib/i18n';

const KEY = 'axpense-pricing-v1';
export function PricingCalculator({ config, lang, variant = 'full', children }: { config: PricingConfig; lang: Lang; variant?: 'full' | 'compact'; children?: ReactNode }) {
  const ar = lang === 'ar';
  const markets = [{ id: 'egypt' as const, code: 'EGP', en: 'Egypt', ar: 'مصر' }, { id: 'saudi' as const, code: 'USD', en: 'Saudi Arabia', ar: 'السعودية' }, { id: 'international' as const, code: 'USD', en: 'Outside Egypt', ar: 'خارج مصر' }];
  const [market, setMarket] = useState<'egypt' | 'saudi' | 'international'>('egypt');
  const code = market === 'egypt' ? 'EGP' : 'USD';
  const [vehicles, setVehicles] = useState(1);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
      const q = new URLSearchParams(window.location.search);
      const market = q.get('currency') || saved.currency;
      const savedMarket = q.get('market') || saved.market;
      if (savedMarket === 'egypt' || savedMarket === 'saudi' || savedMarket === 'international') setMarket(savedMarket);
      else if (market === 'EGP' || market === 'USD') setMarket(market === 'EGP' ? 'egypt' : 'international');
      const count = Number(q.get('vehicles') || saved.vehicles);
      if (count >= 1 && Number.isFinite(count)) setVehicles(Math.floor(count));
    } catch { /* Storage can be unavailable. */ }
    setReady(true);
  }, []);
  useEffect(() => { if (ready) try { localStorage.setItem(KEY, JSON.stringify({ market, currency: code, vehicles, billing: 'annual' })); } catch { /* Optional preference. */ } }, [ready, market, code, vehicles]);
  const currency = config.currencies.find(c => c.code === code);
  const result = useMemo(() => currency ? quote(config, currency, vehicles) : null, [config, currency, vehicles]);
  const setCount = (n: number) => setVehicles(Math.max(1, Math.floor(Number.isFinite(n) ? n : 1)));
  const query = planQuery(vehicles, code, 'annual') + '&market=' + market;
  return <div className="flex flex-col gap-10">
    <div className="mx-auto w-full max-w-3xl rounded-2xl border border-border bg-card p-5 shadow-card sm:p-8">
      <fieldset><legend className="mb-3 text-sm font-semibold text-foreground">{ar ? 'اختر السوق' : 'Choose your market'}</legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">{markets.map(m => { const c = config.currencies.find(x => x.code === m.code); return <button key={m.id} type="button" disabled={!c} aria-pressed={market === m.id} onClick={() => setMarket(m.id)} className={`rounded-xl border p-4 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${market === m.id ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted'}`}>
          <span className="block font-semibold">{ar ? m.ar : m.en}</span>
          <span className="text-sm text-muted-foreground">{c ? money(annualPerVehicle(c, c.tiers[0]?.monthly ?? 0), c, lang) : (ar ? 'السعر غير متاح' : 'Price unavailable')} {c ? (ar ? 'لكل مركبة سنويًا' : 'per vehicle / year') : ''}</span>
        </button>})}</div>
      </fieldset>
      <label htmlFor={`vehicles-${variant}`} className="mt-6 block text-sm font-semibold">{ar ? 'عدد المركبات' : 'Number of vehicles'}</label>
      <div className="mt-2 flex items-center gap-2"><button type="button" aria-label={ar ? 'إنقاص مركبة' : 'Remove one vehicle'} onClick={() => setCount(vehicles - 1)} className="rounded-lg border border-border p-3"><Minus className="h-4 w-4" /></button>
        <input id={`vehicles-${variant}`} type="number" min="1" value={vehicles} onChange={e => setCount(Number(e.target.value))} className="input-app w-28 text-center" />
        <button type="button" aria-label={ar ? 'إضافة مركبة' : 'Add one vehicle'} onClick={() => setCount(vehicles + 1)} className="rounded-lg border border-border p-3"><Plus className="h-4 w-4" /></button></div>
      <div aria-live="polite" className="mt-6 rounded-xl bg-muted/50 p-5">{result?.kind === 'priced' && currency ? <>
        <p className="text-sm text-muted-foreground">{ar ? 'الإجمالي السنوي' : 'Annual total'}</p><p className="mt-1 text-3xl font-bold" dir="auto">{money(result.annualTotal, currency, lang)}</p>
        <p className="mt-2 text-sm text-muted-foreground">{money(result.perVehicleAnnual, currency, lang)} {ar ? 'للمركبة سنويًا · الفوترة سنوية' : 'per vehicle / year · billed annually'}</p>
        <p className="mt-1 text-sm text-muted-foreground">{ar ? 'يعادل تقريبًا' : 'Equivalent to approximately'} {money(result.perVehicleAnnual / 12, currency, lang, 2)} {ar ? 'للمركبة شهريًا، والدفع سنوي' : 'per vehicle / month, billed annually'}</p>
      </> : <p>{ar ? 'تواصل معنا للحصول على السعر' : 'Contact us for pricing'}</p>}</div>
      <Link href={lhref(lang, '/demo') + query} className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-gradient-primary px-6 py-3 font-semibold text-primary-foreground">{ar ? 'احجز عرضًا تجريبيًا' : 'Book a Demo'}</Link>
    </div>{children}
  </div>;
}
