import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/max';
export { getCountries, getCountryCallingCode };
export type { CountryCode };
export function asciiPhone(value: string) { return value.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, c => String(c.charCodeAt(0) - (c.charCodeAt(0) <= 0x669 ? 0x660 : 0x6f0))); }
export function normalizePhone(value: string, region: string): string | null {
  const input=asciiPhone(value).trim();
  if (!/^\+?[0-9\s()\-]+$/.test(input) || !getCountries().includes(region as CountryCode)) return null;
  try { const p=parsePhoneNumberFromString(input, region as CountryCode); return p && p.isValid() && p.country === region ? p.number : null; } catch { return null; }
}
