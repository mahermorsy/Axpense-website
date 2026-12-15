import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { visitorMarket } from '../lib/market';
const key='signing-test-key-for-local-testing-only-123456';
process.env.AXPENSE_GEO_SIGNING_KEY=key;
function headers(code:string, seconds=Math.floor(Date.now()/1000)) {
  const payload=code+'.'+seconds;
  const mac=createHmac('sha256',key).update(payload).digest('hex');
  return new Headers({'x-axpense-geo':payload+'.'+mac});
}
assert.equal(visitorMarket(headers('EG')),'egypt');
assert.equal(visitorMarket(headers('SA')),'international');
assert.equal(visitorMarket(headers('ZZ')),'unknown');
assert.equal(visitorMarket(headers('EG',Math.floor(Date.now()/1000)-31)),'unknown');
assert.equal(visitorMarket(new Headers({'cf-ipcountry':'EG'})),'unknown');
const bad=headers('EG'); bad.set('x-axpense-geo',bad.get('x-axpense-geo')!.replace('EG.','SA.'));
assert.equal(visitorMarket(bad),'unknown');
console.log('Signed market checks: 6 passed');
