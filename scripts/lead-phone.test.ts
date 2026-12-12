import assert from 'node:assert/strict';
import { normalizePhone } from '../lib/phone';
for (const [raw,region,expected] of [
  ['٠١٠٠١٢٣٤٥٦٧','EG','+201001234567'],['۰۱۰۰۱۲۳۴۵۶۷','EG','+201001234567'],
  ['0551234567','SA','+966551234567'],['+971 50 123 4567','AE','+971501234567'],
  ['','EG',null],['12345','EG',null],['+966551234567','EG',null],['+966551234567','AE',null],['+971501234567','SA',null]
] as const) assert.equal(normalizePhone(raw,region),expected,`${raw} ${region}`);
console.log('Phone normalization: 9 cases passed');
