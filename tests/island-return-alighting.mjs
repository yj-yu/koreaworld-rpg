import assert from 'node:assert/strict';
import { alightingGuide } from '../public/journey/islands/alighting-guide.js';

const ferry = { from: 'island', to: 'mainland', land: false };
const bus = { from: 'mainland', to: 'terminal', land: true };
assert.deepEqual(alightingGuide(ferry, bus), {
  title: '연계버스 하차 안내',
  body: '하선 후 연계버스 정류장으로 이동하세요.',
  from: 'mainland',
  to: 'terminal',
});
assert.equal(alightingGuide(bus, { from: 'terminal', to: 'market', land: true }), null);
assert.equal(alightingGuide(null, bus), null);
assert.equal(alightingGuide(ferry, { from: 'mainland', to: 'island', land: false }), null);
console.log('island-return-alighting: ok');
