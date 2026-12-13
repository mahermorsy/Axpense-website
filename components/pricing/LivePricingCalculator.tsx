'use client';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { Minus, Plus, Sparkles, ArrowRight } from 'lucide-react';

import { lhref, type Lang } from '@/lib/i18n';
import type { PricingConfig } from '@/lib/pricing';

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
    let savedMarket: string | undefined;
    try {
      const saved = JSON.parse(localStorage.getItem('axpense-annual-pricing') || '{}');
      savedMarket = saved.market;
      // Restore the market only after the approximate location is known.
      if (currencies.includes(saved.currency)) setCurrency(saved.currency);
      if (Number.isInteger(saved.vehicles) && saved.vehicles > 0 && saved.vehicles <= 1000000) setVehicles(saved.vehicles);
    } catch { /* storage unavailable */ }
    fetch('/api/market').then(r=>r.json()).then(data=>{
      if (data.market === 'egypt' || data.market === 'international') {
        setDetected(data.market);
        if (data.market === 'international') setMarket('international');
        else setMarket(savedMarket === 'international' ? 'international' : 'egypt');
      } else { setDetected('unknown'); if (savedMarket === 'egypt') setMarket('egypt'); }
    }).catch(()=>{ setDetected('unknown'); if (savedMarket === 'egypt') setMarket('egypt'); });

  }, []);
  function choose(m:'egypt'|'international', c:string, n:number) {
    setMarket(m); setCurrency(c); setVehicles(n);
    try { localStorage.setItem('axpense-annual-pricing',JSON.stringify({market:m,currency:c,vehicles:n})); } catch { /* storage unavailable */ }
  }
  const code=market === 'egypt'?'EGP':currency;
  useEffect(() => {
    const controller = new AbortController(); setLoaded(false); setPrice(null);
    const params = new URLSearchParams({currency:code,vehicles:String(vehicles)});
    fetch('/api/price-quote?'+params, {signal:controller.signal}).then(r=>{ if (!r.ok) throw new Error('unavailable'); return r.json(); }).then(data=>setPrice(data)).catch(()=>{ if (!controller.signal.aborted) setPrice(null); }).finally(()=>{ if (!controller.signal.aborted) setLoaded(true); });
    return ()=>controller.abort();
  }, [code,vehicles]);
  const unit=price && price.currency===code && price.vehicles===vehicles ? price.pricePerVehicleAnnual : null;
  const decimals=['KWD','BHD','OMR'].includes(code)?3:code==='EGP'?0:2;
  const format=(value:number)=>new Intl.NumberFormat(ar?'ar-EG':'en-US',{style:'currency',currency:code,maximumFractionDigits:decimals}).format(value);
  const query='?vehicles='+vehicles+'&currency='+code+'&billing=annual';
  return <div className="flex flex-col gap-10">
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.05fr_0.95fr]">
      <div className="card-app flex flex-col justify-center p-6 sm:p-8">
        <label className="text-sm font-semibold" htmlFor="pricing-market">{ar?'السوق':'Market'}</label>
        <select id="pricing-market" value={market} onChange={e=>choose(e.target.value as 'egypt'|'international',currency,vehicles)} className={`input-app mt-2 ${variant === 'full' ? 'h-12' : ''}`}>{(detected === 'egypt' || detected === 'unknown') && <option value="egypt">{ar?'مصر':'Egypt'}</option>}<option value="international">{ar?'خارج مصر':'Outside Egypt'}</option></select>
        {detected === 'unknown' && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{ar?'لم نتمكن من تحديد موقعك، يرجى اختيار السوق.':'Location unavailable; please select your market.'}</p>}
        {market === 'international' && <><label className="mt-5 text-sm font-semibold" htmlFor="pricing-currency">{ar?'العملة':'Currency'}</label><select id="pricing-currency" value={currency} onChange={e=>choose(market,e.target.value,vehicles)} className={`input-app mt-2 ${variant === 'full' ? 'h-12' : ''}`}>{currencies.map(c=><option key={c} value={c}>{c}</option>)}</select></>}
        <label htmlFor="pricing-vehicles" className="mt-6 text-lg font-semibold">{ar?'كم مركبة تديرها؟':'How many vehicles do you manage?'}</label>
        <div className="mt-5 flex items-center gap-3"><button type="button" aria-label={ar?'إنقاص مركبة':'Remove one vehicle'} onClick={()=>choose(market,currency,Math.max(1,vehicles-1))} className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-border"><Minus /></button><input id="pricing-vehicles" type="number" min="1" max="1000000" value={vehicles} onChange={e=>choose(market,currency,Math.max(1,Math.min(1000000,Math.floor(Number(e.target.value)||1))))} className="h-14 w-full min-w-0 rounded-xl border border-border bg-background text-center text-3xl font-bold" /><button type="button" aria-label={ar?'إضافة مركبة':'Add one vehicle'} onClick={()=>choose(market,currency,Math.min(1000000,vehicles+1))} className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-border"><Plus /></button></div>
        <div className="mt-5 flex flex-wrap gap-2">{[1,10,25,50,100].map(n=><button key={n} type="button" onClick={()=>choose(market,currency,n)} aria-pressed={vehicles===n} className="h-9 rounded-full border border-border px-4 text-sm">{n}</button>)}</div>
      </div>
      <div className="relative flex flex-col rounded-2xl border border-primary bg-gradient-to-b from-card to-muted/50 p-6 shadow-glow sm:p-8" aria-live="polite"><p className="flex items-center gap-2 text-sm font-semibold text-primary"><Sparkles className="h-4 w-4" />{ar?'خطتك في أكسبنس':'Your Axpense plan'}</p><p className="mt-3 text-xl font-bold">{vehicles} {ar?'مركبة':'vehicles'}</p>
        {unit===null ? <p className="mt-5 text-muted-foreground">{!loaded?(ar?'جارٍ تحميل سعر الصرف…':'Loading exchange rate…'):(ar?'سعر الصرف غير متاح حاليًا.':'Exchange rate is currently unavailable.')}</p> : <><p className="mt-4 text-3xl font-bold sm:text-4xl"><bdi dir="ltr">{format(price!.annualTotal)}</bdi></p><p className="mt-2 text-sm leading-relaxed text-foreground/80"><bdi dir="ltr">{format(unit)}</bdi> {ar?'للمركبة سنويًا، والدفع سنوي':'per vehicle / year, billed annually'}</p></>}
        {price?.updatedAt && unit!==null && <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{price.rateStatus==='stale'?(ar?'آخر سعر محفوظ وقد يكون قديمًا':'Last saved rate may be outdated'):(ar?'تاريخ سعر الصرف':'Exchange rate date')}: {new Date(price.updatedAt).toLocaleDateString(ar?'ar-EG':'en-US')}</p>}
        <p className="mt-2 text-sm text-muted-foreground"><a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer" className="underline">Rates By Exchange Rate API</a></p>
        <div className="mt-auto flex flex-col gap-3 pt-6 sm:flex-row"><Link href={lhref(lang,'/')+query+'#contact-us'} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-[hsl(176_40%_42%)] px-6 font-semibold text-primary-foreground">{ar?'احجز عرضًا تجريبيًا':'Book a Demo'}<ArrowRight className="h-4 w-4 rtl:rotate-180" /></Link><Link href={lhref(lang,'/')+query+'#contact-us'} className="inline-flex h-12 w-full items-center justify-center rounded-xl border-2 border-primary/50 px-6">{ar?'تواصل معنا':'Contact Us'}</Link></div>
      </div>
    </div>{variant==='full' ? children : <p className="text-center"><Link href={lhref(lang,'/pricing')} className="text-sm font-semibold text-primary hover:underline">{ar?'اطّلع على كل الأسعار':'See full pricing'}</Link></p>}
  </div>;
}
