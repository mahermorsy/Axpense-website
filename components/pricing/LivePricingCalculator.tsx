'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode, type KeyboardEvent } from 'react';
import { Minus, Plus, Layers, CarFront, CalendarDays, ChevronDown, Check } from 'lucide-react';

import { lhref, type Lang } from '@/lib/i18n';
import type { PricingConfig } from '@/lib/pricing';
import { DemoCtaLink } from '@/components/DemoCtaLink';
import { BOOK_DEMO_LABEL, bookDemoHref, isExternalHref } from '@/lib/cta';
import { CurrencyFlag } from './CurrencyFlag';

type Props = { config:PricingConfig; lang:Lang; variant?:'full'|'compact'; children?:ReactNode };
// Currencies shown everywhere. EGP (Egypt price) is added first only for visitors detected in Egypt.
const currencies = ['USD','SAR','AED','QAR','KWD','BHD','OMR','EUR'];
// Default display currency by verified country; anything else (or unknown) starts in USD.
const COUNTRY_CURRENCY: Record<string,string> = { EG:'EGP', SA:'SAR', AE:'AED', QA:'QAR', KW:'KWD', BH:'BHD', OM:'OMR',
  AT:'EUR', BE:'EUR', HR:'EUR', CY:'EUR', EE:'EUR', FI:'EUR', FR:'EUR', DE:'EUR', GR:'EUR', IE:'EUR', IT:'EUR', LV:'EUR', LT:'EUR', LU:'EUR', MT:'EUR', NL:'EUR', PT:'EUR', SK:'EUR', SI:'EUR', ES:'EUR' };
const QUICK = [5,10,25,50,100];

/** Currency picker with flags. Keyboard: arrows, Home/End, Enter/Space, Escape. */
function CurrencyPicker({ value, onChange, ar, options }:{ value:string; onChange:(c:string)=>void; ar:boolean; options:string[] }) {
  const [open,setOpen] = useState(false);
  const [active,setActive] = useState(Math.max(0,options.indexOf(value)));
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e:MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    list.current?.focus();
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  const pick = (c:string) => { onChange(c); setOpen(false); box.current?.querySelector('button')?.focus(); };
  const onKey = (e:KeyboardEvent) => {
    if (e.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a=>Math.min(options.length-1,a+1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a=>Math.max(0,a-1)); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(options.length-1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(options[active]); }
    else if (e.key === 'Tab') setOpen(false);
  };
  return <div ref={box} className="relative">
    <button type="button" id="pricing-currency" aria-haspopup="listbox" aria-expanded={open} aria-label={(ar?'العملة: ':'Currency: ')+value}
      onClick={()=>{ setActive(Math.max(0,options.indexOf(value))); setOpen(o=>!o); }}
      onKeyDown={e=>{ if (e.key==='ArrowDown'||e.key==='ArrowUp') { e.preventDefault(); setActive(Math.max(0,options.indexOf(value))); setOpen(true); } }}
      className="flex h-14 min-w-44 items-center gap-3 rounded-xl border border-border bg-card px-4 text-base font-semibold text-foreground shadow-sm transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
      <CurrencyFlag code={value} /><span dir="ltr" className="flex-1 text-start">{value}</span><ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open?'rotate-180':''}`} aria-hidden="true" />
    </button>
    {open && <ul ref={list} role="listbox" tabIndex={-1} aria-label={ar?'العملة':'Currency'} aria-activedescendant={'cur-'+options[active]} onKeyDown={onKey}
      className="absolute z-30 mt-2 max-h-80 w-full min-w-44 overflow-auto rounded-xl border border-border bg-card p-1.5 shadow-card focus:outline-none">
      {options.map((c,i)=><li key={c} id={'cur-'+c} role="option" aria-selected={c===value} onMouseEnter={()=>setActive(i)} onClick={()=>pick(c)}
        className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold ${i===active?'bg-primary/10 text-primary':'text-foreground'}`}>
        <CurrencyFlag code={c} className="h-5 w-5" /><span dir="ltr" className="flex-1 text-start">{c}</span>{c===value && <Check className="h-4 w-4 text-primary" aria-hidden="true" />}
      </li>)}
    </ul>}
  </div>;
}

export function LivePricingCalculator({ lang, variant='full', children }:Props) {
  const ar = lang === 'ar';
  const compact = variant === 'compact';
  const [market,setMarket] = useState<'egypt'|'international'>('international');
  const [currency,setCurrency] = useState('USD');
  const [detected,setDetected] = useState<'egypt'|'international'|'unknown'|'loading'>('loading');
  const [vehicles,setVehicles] = useState(10);
  // Display period only: billing is annual; monthly/quarterly are the annual quote ÷ 12 or ÷ 4 (no separate prices).
  const [period,setPeriod] = useState<'monthly'|'quarterly'|'annual'>('annual');
  const [price,setPrice] = useState<{currency:string; vehicles:number; pricePerVehicleAnnual:number; annualTotal:number; rateStatus:string; updatedAt:string|null}|null>(null);
  const [loaded,setLoaded] = useState(false);

  useEffect(() => {
    let savedCurrency = '';
    try {
      const saved = JSON.parse(localStorage.getItem('axpense-annual-pricing') || '{}');
      if (typeof saved.currency === 'string') savedCurrency = saved.currency;
      if (Number.isInteger(saved.vehicles) && saved.vehicles > 0 && saved.vehicles <= 1000000) setVehicles(saved.vehicles);
    } catch { /* storage unavailable */ }
    // Default = the visitor's own currency (EGP in Egypt, SAR in Saudi Arabia…, else USD); a currency the
    // visitor picked before wins if it is offered here. EGP is never offered outside Egypt.
    const apply = (m:'egypt'|'international'|'unknown', country:string|null) => {
      const egypt = m === 'egypt';
      const offered = egypt ? ['EGP', ...currencies] : currencies;
      const local = country ? COUNTRY_CURRENCY[country] : undefined;
      const fallback = egypt ? 'EGP' : local && offered.includes(local) ? local : 'USD';
      setMarket(egypt ? 'egypt' : 'international');
      setCurrency(offered.includes(savedCurrency) ? savedCurrency : fallback);
      setDetected(m);
    };
    fetch('/api/market').then(r=>r.json()).then(data=>{
      const m = data.market === 'egypt' || data.market === 'international' ? data.market : 'unknown';
      apply(m, typeof data.country === 'string' ? data.country : null);
    }).catch(()=>apply('unknown', null));
  }, []);
  const options = market === 'egypt' ? ['EGP', ...currencies] : currencies;
  function choose(m:'egypt'|'international', c:string, n:number) {
    setMarket(m); setCurrency(c); setVehicles(n);
    try { localStorage.setItem('axpense-annual-pricing',JSON.stringify({currency:c,vehicles:n})); } catch { /* storage unavailable */ }
  }
  const code = currency === 'EGP' && market !== 'egypt' ? 'USD' : currency;
  useEffect(() => {
    if (detected === 'loading') return;
    const controller = new AbortController(); setLoaded(false); setPrice(null);
    const params = new URLSearchParams({currency:code,vehicles:String(vehicles)});
    fetch('/api/price-quote?'+params, {signal:controller.signal}).then(r=>{ if (!r.ok) throw new Error('unavailable'); return r.json(); }).then(data=>setPrice(data)).catch(()=>{ if (!controller.signal.aborted) setPrice(null); }).finally(()=>{ if (!controller.signal.aborted) setLoaded(true); });
    return ()=>controller.abort();
  }, [code,vehicles,detected]);
  const unit=price && price.currency===code && price.vehicles===vehicles ? price.pricePerVehicleAnnual : null;
  const decimals=['KWD','BHD','OMR'].includes(code)?3:code==='EGP'?0:2;
  // "6,000 EGP", "550 USD", "2,062.50 SAR": Latin digits and the ISO code in both languages.
  const format=(value:number)=>value.toLocaleString('en-US',{minimumFractionDigits:Number.isInteger(value)?0:decimals,maximumFractionDigits:decimals})+' '+code;
  // Equivalents keep at least 2 decimals (700 EGP ÷ 12 = 58.33), rounded half away from zero.
  const eqDecimals=Math.max(decimals,2);
  const divisor=period==='monthly'?12:period==='quarterly'?4:1;
  const per=(annual:number)=>{ const k=10**eqDecimals; const v=annual/divisor; return Math.sign(v)*Math.round(Math.abs(v)*k+1e-9)/k; };
  const formatEq=(value:number)=>value.toLocaleString('en-US',{minimumFractionDigits:Number.isInteger(value)?0:eqDecimals,maximumFractionDigits:eqDecimals})+' '+code;
  const PERIODS=[{key:'monthly',en:'Monthly',ar:'شهري',suffixEn:'/ month',suffixAr:'/ شهريًا',unitEn:'per vehicle / month',unitAr:'لكل مركبة / شهريًا'},{key:'quarterly',en:'Quarterly',ar:'ربع سنوي',suffixEn:'/ quarter',suffixAr:'/ ربع سنويًا',unitEn:'per vehicle / quarter',unitAr:'لكل مركبة / ربع سنويًا'},{key:'annual',en:'Annual',ar:'سنوي',suffixEn:'/ year',suffixAr:'/ سنويًا',unitEn:'per vehicle / year',unitAr:'لكل مركبة / سنويًا'}] as const;
  const P=PERIODS.find(x=>x.key===period)!;
  const query='?vehicles='+vehicles+'&currency='+code+'&billing=annual';
  const contactHref=lhref(lang,'/')+query+'#contact-us';
  const setCount=(n:number)=>choose(market,currency,Math.max(1,Math.min(1000000,n)));
  const vLabel=(n:number)=>ar?(n===1?'مركبة واحدة':n===2?'مركبتان':`${n} ${n>=3&&n<=10?'مركبات':'مركبة'}`):`${n} ${n===1?'vehicle':'vehicles'}`;
  const rateNote = unit!==null && price?.updatedAt ? (price.rateStatus==='stale'?(ar?'آخر سعر صرف محفوظ':'Last saved rate'):(ar?'سعر الصرف':'Rate'))+': '+new Date(price.updatedAt).toLocaleDateString(ar?'ar-EG-u-nu-latn':'en-US',{day:'numeric',month:'short',year:'numeric'}) : null;

  return <div className="flex flex-col gap-10">
    <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
      <div role="radiogroup" aria-label={ar?'عرض السعر':'Show price per'} className="flex h-14 items-center rounded-xl border border-border bg-card p-1 shadow-sm">
        {PERIODS.map(x=><button key={x.key} type="button" role="radio" aria-checked={period===x.key} onClick={()=>setPeriod(x.key)} className={`flex h-full items-center rounded-lg px-4 text-sm font-semibold transition-colors sm:px-6 sm:text-base ${period===x.key?'bg-gradient-to-r from-[hsl(var(--primary-button))] to-[hsl(var(--primary-strong))] text-primary-foreground shadow-sm':'text-foreground hover:bg-muted/60'}`}>{x[lang]}</button>)}
      </div>
      <span aria-hidden="true" className="hidden h-8 w-px bg-foreground/20 sm:block" />
      <CurrencyPicker value={code} onChange={c=>choose(market,c,vehicles)} ar={ar} options={options} />
    </div>
    {/* Space reserved before detection finishes so the cards don't jump when the note appears. */}
    <p className="-mt-6 min-h-5 text-center text-sm text-muted-foreground">{detected === 'unknown' ? (ar?'تعذّر تحديد الموقع؛ تُعرض الأسعار الدولية.':'Location unavailable; international pricing is shown.') : null}</p>

    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-7">
      <div className="flex flex-col rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">
        <div className="flex items-start gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><CarFront className="h-7 w-7" aria-hidden="true" /></span>
          <div><label htmlFor="pricing-vehicles" className={`text-xl font-extrabold tracking-tight text-foreground sm:leading-tight ${compact ? '' : 'sm:text-2xl'}`}>{ar?'كم مركبة تدير؟':'How many vehicles do you manage?'}</label><p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">{ar?'اختر عدد مركبات أسطولك لمعرفة السعر.':'Select the number of vehicles in your fleet to see your price.'}</p></div>
        </div>
        <div className="mx-auto mt-10 flex w-full max-w-md items-center justify-center gap-3 sm:gap-5">
          <button type="button" aria-label={ar?'إنقاص مركبة':'Remove one vehicle'} disabled={vehicles<=1} onClick={()=>setCount(vehicles-1)} className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/60 text-foreground transition-colors hover:border-primary/40 disabled:opacity-40 sm:h-16 sm:w-16"><Minus className="h-5 w-5" /></button>
          <input id="pricing-vehicles" type="number" inputMode="numeric" min="1" max="1000000" value={vehicles} onChange={e=>setCount(Math.floor(Number(e.target.value)||1))} className="h-24 w-full min-w-0 max-w-60 rounded-2xl border border-border bg-card text-center text-5xl font-extrabold text-foreground shadow-sm [appearance:textfield] focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 sm:h-28 sm:text-6xl [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
          <button type="button" aria-label={ar?'إضافة مركبة':'Add one vehicle'} onClick={()=>setCount(vehicles+1)} className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/60 text-foreground transition-colors hover:border-primary/40 sm:h-16 sm:w-16"><Plus className="h-5 w-5" /></button>
        </div>
        <p className="mt-4 text-center text-sm text-muted-foreground">{ar?'السعر لكل مركبة، والدفع سنوي':'Priced per vehicle, billed annually'}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2 border-t border-border pt-6 sm:gap-3">
          <span className="w-full text-center text-sm text-muted-foreground sm:me-1 sm:w-auto sm:text-base">{ar?'اختيار سريع:':'Quick select:'}</span>
          {QUICK.map(n=><button key={n} type="button" onClick={()=>setCount(n)} aria-pressed={vehicles===n} className={`h-11 min-w-12 rounded-xl border px-3 text-sm font-semibold sm:min-w-14 sm:px-4 transition-colors ${vehicles===n?'border-primary/30 bg-primary/15 text-primary':'border-border bg-card text-foreground hover:border-primary/40'}`}>{n}</button>)}
        </div>
      </div>

      <div className="relative flex flex-col rounded-2xl border-2 border-primary bg-card p-6 shadow-glow sm:p-8" aria-live="polite">
        <div className="flex items-start gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Layers className="h-7 w-7" aria-hidden="true" /></span>
          <div><h2 className={`text-xl font-extrabold tracking-tight text-foreground sm:leading-tight ${compact ? '' : 'sm:text-2xl'}`}>{ar?'خطتك في أكسبنس':'Your Axpense plan'}</h2><p className="mt-1 text-muted-foreground sm:text-lg">{vLabel(vehicles)}</p></div>
        </div>
        {unit===null
          ? (!loaded
            ? <div role="status" className="animate-pulse"><span className="sr-only">{ar?'جارٍ تحميل السعر…':'Loading price…'}</span>
                <div aria-hidden="true" className="mt-7 h-12 w-56 rounded-lg bg-muted sm:h-[3.75rem] sm:w-72" /><div aria-hidden="true" className="mt-3 h-6 w-48 rounded bg-muted" /><div aria-hidden="true" className="mt-6 h-[4.5rem] rounded-xl bg-muted/70" />
              </div>
            : <p className="mt-8 min-h-24 text-muted-foreground">{ar?'السعر غير متاح حاليًا.':'Price is currently unavailable.'}</p>)
          : <>
            <p className="mt-7 flex flex-wrap items-baseline gap-x-3 gap-y-1"><bdi dir="ltr" className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">{divisor===1?format(price!.annualTotal):formatEq(per(price!.annualTotal))}</bdi><span className="text-xl text-muted-foreground sm:text-2xl">{ar?P.suffixAr:P.suffixEn}</span></p>
            <p className="mt-2 text-foreground/80 sm:text-lg"><bdi dir="ltr" className="font-semibold text-foreground">{divisor===1?format(unit):formatEq(per(unit))}</bdi> {ar?P.unitAr:P.unitEn}</p>
            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
              <CalendarDays className="h-7 w-7 shrink-0 text-primary" aria-hidden="true" />
              <div className="min-w-0 flex-1"><p className="font-bold text-foreground">{ar?'الفوترة سنوية':'Billed annually'}{divisor!==1 && <span className="font-normal text-muted-foreground">{ar?' · السعر الشهري والربع سنوي للمقارنة فقط':' · monthly and quarterly amounts are for comparison only'}</span>}</p><p className="mt-0.5 text-sm text-muted-foreground"><span className="whitespace-nowrap">{vLabel(vehicles)} × <bdi dir="ltr">{format(unit)}</bdi></span> <span className="whitespace-nowrap">= <bdi dir="ltr">{format(price!.annualTotal)}</bdi></span></p></div>
              <span className={`rounded-lg px-3 py-1.5 text-xs font-semibold sm:text-sm ${price?.rateStatus==='stale'?'bg-amber-100 text-amber-800':'bg-primary/10 text-primary'}`}>{rateNote ?? (ar?'سعر ثابت':'Fixed price')}</span>
            </div>
          </>}
        <div className="mt-auto flex flex-col gap-3 pt-7 sm:flex-row sm:gap-4">
          <DemoCtaLink href={isExternalHref(bookDemoHref(lang)) ? bookDemoHref(lang) : contactHref} className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[hsl(var(--primary-button))] to-[hsl(var(--primary-strong))] px-6 text-base font-bold text-primary-foreground shadow-sm transition-all hover:brightness-95 sm:text-lg">{BOOK_DEMO_LABEL[lang]}</DemoCtaLink>
          <Link href={contactHref} className="inline-flex h-14 w-full items-center justify-center rounded-xl border-2 border-primary bg-card px-6 text-base font-bold text-primary transition-colors hover:bg-primary/5 sm:text-lg">{ar?'تواصل معنا':'Contact Us'}</Link>
        </div>
      </div>
    </div>{variant==='full' ? children : <p className="-mt-2 text-center"><Link href={lhref(lang,'/pricing')} className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-card px-6 text-sm font-semibold text-primary shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/5">{ar?'اطّلع على كل الأسعار':'See full pricing'}</Link></p>}
  </div>;
}
