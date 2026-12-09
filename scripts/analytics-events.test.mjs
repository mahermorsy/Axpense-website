import test from 'node:test';
import assert from 'node:assert/strict';
import { leadCompletionEvent, contactLinkEvent } from '../lib/analytics-events.ts';

test('successful form intent maps to a single completion event', () => {
  assert.equal(leadCompletionEvent('demo'), 'demo_request');
  assert.equal(leadCompletionEvent('contact'), 'contact_submit');
  assert.equal(leadCompletionEvent('general'), null);
});

test('contact interactions classify without returning phone or email values', () => {
  assert.equal(contactLinkEvent('mailto:person@example.test'), 'email_click');
  assert.equal(contactLinkEvent('tel:+201234567890'), 'phone_click');
  assert.equal(contactLinkEvent('https://wa.me/201234567890?text=private'), 'whatsapp_click');
  assert.equal(contactLinkEvent('https://evil.test/?next=wa.me'), null);
  assert.equal(contactLinkEvent('/contact?email=person@example.test'), null);
});
