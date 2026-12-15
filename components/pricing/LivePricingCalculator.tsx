'use client';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { Minus, Plus, Layers, CarFront, ArrowRight } from 'lucide-react';

import { lhref, type Lang } from '@/lib/i18n';
import type { PricingConfig } from '@/lib/pricing';
import { DemoCtaLink } from '@/components/DemoCtaLink';
import { BOOK_DEMO_LABEL, bookDemoHref, isExternalHref } from '@/lib/cta';

type Props = { config:PricingConfig; lang:Lang; variant?:'full'|'compact'; children?:ReactNode };
const currencies = ['USD','SAR','AED','QAR','KWD','BHD','OMR','EUR'];
export function LivePricingCalculator({ lang, variant='full', children }:Props) {
  const ar = lang === 'ar';
  const [market,setMarket] = useState<'egypt'|'international'>('international');
  const [currency,setCurrency] = useState('USD');
  const [detected,setDetected] = useState<'egypt'|'international'|'unknown'|'loading'>('loading');
  const [vehicles,setVehicles] = useState(10);
  const [price,setPrice] = useState<{currency:string; vehicles:number; pricePerVehicleAnnual:number; annualTotal:number; rateStatus:string; updatedAt:string|null}|null>(null);
  const [loaded,setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('axpense-annual-pricing') || '{}');
      if (currencies.includes(saved.currency)) setCurrency(saved.currency);
      if (Number.isInteger(saved.vehicles) && saved.vehicles > 0 && saved.vehicles <= 1000000) setVehicles(saved.vehicles);
    } catch { /* storage unavailable */ }
    fetch('/api/market').then(r=>r.json()).then(data=>{
      if (data.market === 'egypt' || data.market === 'international') {
        setDetected(data.market);
        setMarket(data.market);
      } else { setDetected('unknown'); setMarket('international'); }
    }).catch(()=>{ setDetected('unknown'); setMarket('international'); });

  }, []);
  function choose(m:'egypt'|'international', c:string, n:number) {
    setMarket(m); setCurrency(c); setVehicles(n);
    try { localStorage.setItem('axpense-annual-pricing',JSON.stringify({market:m,currency:c,vehicles:n})); } catch { /* storage unavailable */ }
  }
  const code=market === 'egypt'?'EGP':currency;
  useEffect(() => {
    if (detected === 'loading') return;
    const controller = new AbortController(); setLoaded(false); setPrice(null);
    const params = new URLSearchParams({currency:code,vehicles:String(vehicles)});
    fetch('/api/price-quote?'+params, {signal:controller.signal}).then(r=>{ if (!r.ok) throw new Error('unavailable'); return r.json(); }).then(data=>setPrice(data)).catch(()=>{ if (!controller.signal.aborted) setPrice(null); }).finally(()=>{ if (!controller.signal.aborted) setLoaded(true); });
    return ()=>controller.abort();
  }, [code,vehicles,detected]);
  const unit=price && price.currency===code && price.vehicles===vehicles ? price.pricePerVehicleAnnual : null;
  const decimals=['KWD','BHD','OMR'].includes(code)?3:code==='EGP'?0:2;
  const format=(value:number)=>new Intl.NumberFormat(ar?'ar-EG':'en-US',{style:'currency',currency:code,maximumFractionDigits:decimals}).format(value);
  const query='?vehicles='+vehicles+'&currency='+code+'&billing=annual';
  return <div className="flex flex-col gap-10">
    <div className="flex flex-wrap items-center justify-center gap-3">
      <span className="rounded-xl border border-border bg-card px-5 py-3 text-sm font-semibold">{ar?'الفوترة سنوية':'Annual billing'}</span>
      {market === 'international' && <><label htmlFor="pricing-currency" className="text-sm font-semibold">{ar?'العملة':'Currency'}</label><select id="pricing-currency" value={currency} onChange={e=>choose(market,e.target.value,vehicles)} className="input-app h-12 w-auto min-w-28">{currencies.map(c=><option key={c} value={c}>{c}</option>)}</select></>}
      {market === 'egypt' && <span className="rounded-xl border border-border bg-card px-5 py-3 text-sm font-semibold">EGP</span>}
    </div>
    {detected === 'unknown' && <p className="-mt-6 text-center text-sm text-muted-foreground">{ar?'تعذّر تحديد الموقع؛ تُعرض الأسعار الدولية.':'Location unavailable; international pricing is shown.'}</p>}
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="card-app flex flex-col p-6 sm:p-8">
        <div className="flex items-start gap-4"><span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><CarFront className="h-7 w-7" /></span><div><label htmlFor="pricing-vehicles" className="text-xl font-bold sm:text-2xl">{ar?'كم مركبة تدير؟':'How many vehicles do you manage?'}</label><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{ar?'اختر عدد مركبات أسطولك لمعرفة السعر.':'Select the number of vehicles in your fleet to see your price.'}</p></div></div>
        <div className="mx-auto mt-10 flex w-full max-w-sm items-center gap-3"><button type="button" aria-label={ar?'إنقاص مركبة':'Remove one vehicle'} onClick={()=>choose(market,currency,Math.max(1,vehicles-1))} className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/40"><Minus /></button><input id="pricing-vehicles" type="number" min="1" max="1000000" value={vehicles} onChange={e=>choose(market,currency,Math.max(1,Math.min(1000000,Math.floor(Number(e.target.value)||1))))} className="h-20 w-full min-w-0 rounded-xl border border-border bg-background text-center text-4xl font-bold" /><button type="button" aria-label={ar?'إضافة مركبة':'Add one vehicle'} onClick={()=>choose(market,currency,Math.min(1000000,vehicles+1))} className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/40"><Plus /></button></div>
        <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-border pt-5"><span className="me-2 text-sm text-muted-foreground">{ar?'اختيار سريع:':'Quick select:'}</span>{[1,10,25,50,100].map(n=><button key={n} type="button" onClick={()=>choose(market,currency,n)} aria-pressed={vehicles===n} className={`h-10 rounded-lg border px-4 text-sm font-semibold ${vehicles===n?'border-primary/30 bg-primary/10 text-primary':'border-border bg-card'}`}>{n}</button>)}</div>
      </div>
      <div className="relative flex flex-col rounded-2xl border-2 border-primary bg-card p-6 shadow-glow sm:p-8" aria-live="polite"><div className="flex items-start gap-4"><span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Layers className="h-7 w-7" /></span><div><h2 className="text-xl font-bold sm:text-2xl">{ar?'خطتك في أكسبنس':'Your Axpense plan'}</h2><p className="mt-2 text-muted-foreground">{vehicles} {ar?'مركبة':'vehicles'}</p></div></div>
        {unit===null ? <p className="mt-8 text-muted-foreground">{!loaded?(ar?'جارٍ تحميل السعر…':'Loading price…'):(ar?'السعر غير متاح حاليًا.':'Price is currently unavailable.')}</p> : <><p className="mt-8 text-3xl font-bold sm:text-4xl"><bdi dir="ltr">{format(price!.annualTotal)}</bdi> <span className="text-lg font-normal text-muted-foreground">{ar?'/ السنة':'/ year'}</span></p><p className="mt-2 text-sm leading-relaxed text-foreground/80"><bdi dir="ltr">{format(unit)}</bdi> {ar?'للمركبة سنويًا، والدفع سنوي':'per vehicle / year, billed annually'}</p></>}
        {price?.updatedAt && unit!==null && <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{price.rateStatus==='stale'?(ar?'آخر سعر محفوظ وقد يكون قديمًا':'Last saved rate may be outdated'):(ar?'تاريخ سعر الصرف':'Exchange rate date')}: {new Date(price.updatedAt).toLocaleDateString(ar?'ar-EG':'en-US')}</p>}
        <p className="mt-2 text-sm text-muted-foreground"><a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer" className="underline">Rates By Exchange Rate API</a></p>
        <p className="mt-2 text-sm text-muted-foreground"><a href="https://db-ip.com" target="_blank" rel="noopener noreferrer" className="underline">IP Geolocation by DB-IP</a></p>
        <div className="mt-auto flex flex-col gap-3 pt-6 sm:flex-row"><DemoCtaLink href={isExternalHref(bookDemoHref(lang)) ? bookDemoHref(lang) : lhref(lang,'/')+query+'#contact-us'} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-[hsl(176_40%_42%)] px-6 font-semibold text-primary-foreground">{BOOK_DEMO_LABEL[lang]}<ArrowRight className="h-4 w-4 rtl:rotate-180" /></DemoCtaLink><Link href={lhref(lang,'/')+query+'#contact-us'} className="inline-flex h-12 w-full items-center justify-center rounded-xl border-2 border-primary/50 px-6">{ar?'تواصل معنا':'Contact Us'}</Link></div>
      </div>
    </div>{variant==='full' ? children : <p className="text-center"><Link href={lhref(lang,'/pricing')} className="text-sm font-semibold text-primary hover:underline">{ar?'اطّلع على كل الأسعار':'See full pricing'}</Link></p>}
  </div>;
}
