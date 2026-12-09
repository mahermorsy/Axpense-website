export type LeadIntent = 'demo' | 'contact' | 'general';

/** Only fixed event names are returned; submitted form contents never enter analytics. */
export function leadCompletionEvent(intent: LeadIntent): 'demo_request' | 'contact_submit' | null {
  return intent === 'demo' ? 'demo_request' : intent === 'contact' ? 'contact_submit' : null;
}

/** Do not transmit addresses, phone numbers, query strings, or arbitrary URLs. */
export function contactLinkEvent(href: string): 'email_click' | 'phone_click' | 'whatsapp_click' | null {
  if (/^mailto:/i.test(href)) return 'email_click';
  if (/^tel:/i.test(href)) return 'phone_click';
  try {
    const url = new URL(href, 'https://axpense.net');
    if (url.hostname === 'wa.me' || url.hostname === 'whatsapp.com' || url.hostname.endsWith('.whatsapp.com')) return 'whatsapp_click';
  } catch { /* Ignore malformed URLs. */ }
  return null;
}
