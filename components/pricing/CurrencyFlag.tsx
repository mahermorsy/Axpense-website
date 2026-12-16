import { useId } from 'react';

// Simplified round flags for the currency picker (emoji flags don't render on Windows).
const FLAGS: Record<string, React.ReactNode> = {
  EGP: <><rect width="24" height="8" fill="#CE1126" /><rect y="8" width="24" height="8" fill="#fff" /><rect y="16" width="24" height="8" fill="#111" /><circle cx="12" cy="12" r="2.2" fill="#C09300" /></>,
  USD: <><rect width="24" height="24" fill="#fff" />{[0, 2, 4, 6, 8, 10, 12].map((i) => <rect key={i} y={i * 3.43} width="24" height="1.72" fill="#B22234" />)}<rect width="11" height="12" fill="#3C3B6E" /></>,
  SAR: <><rect width="24" height="24" fill="#006C35" /><rect x="6" y="11" width="12" height="1.6" rx=".8" fill="#fff" /><rect x="7" y="14.5" width="10" height="1" fill="#fff" /></>,
  AED: <><rect width="24" height="8" fill="#00732F" /><rect y="8" width="24" height="8" fill="#fff" /><rect y="16" width="24" height="8" fill="#111" /><rect width="7" height="24" fill="#FF0000" /></>,
  QAR: <><rect width="24" height="24" fill="#8A1538" /><path d="M0 0h8l3 1.33-3 1.33 3 1.33-3 1.34 3 1.33-3 1.33 3 1.34-3 1.33 3 1.33-3 1.34 3 1.33-3 1.33 3 1.33-3 1.34 3 1.33-3 1.33 3 1.34L8 24H0z" fill="#fff" /></>,
  KWD: <><rect width="24" height="8" fill="#007A3D" /><rect y="8" width="24" height="8" fill="#fff" /><rect y="16" width="24" height="8" fill="#CE1126" /><path d="M0 0l7 8v8l-7 8z" fill="#111" /></>,
  BHD: <><rect width="24" height="24" fill="#CE1126" /><path d="M0 0h8l3 2.4-3 2.4 3 2.4-3 2.4 3 2.4-3 2.4 3 2.4-3 2.4 3 2.4L8 24H0z" fill="#fff" /></>,
  OMR: <><rect width="24" height="8" fill="#fff" /><rect y="8" width="24" height="8" fill="#DB161B" /><rect y="16" width="24" height="8" fill="#008000" /><rect width="8" height="24" fill="#DB161B" /></>,
  EUR: <><rect width="24" height="24" fill="#003399" />{Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return <circle key={i} cx={12 + 6.5 * Math.sin(a)} cy={12 - 6.5 * Math.cos(a)} r="1" fill="#FFCC00" />; })}</>,
};

export function CurrencyFlag({ code, className = 'h-6 w-6' }: { code: string; className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden="true">
      <clipPath id={id}><circle cx="12" cy="12" r="12" /></clipPath>
      <g clipPath={`url(#${id})`}>{FLAGS[code] ?? <rect width="24" height="24" fill="#cbd5e1" />}</g>
      <circle cx="12" cy="12" r="11.5" fill="none" stroke="rgb(0 0 0 / .12)" />
    </svg>
  );
}
