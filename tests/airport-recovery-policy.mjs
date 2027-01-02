import assert from 'node:assert/strict';
import {
  airportKey,
  airportProfile,
  airportRecoverySummary,
  canBoardReplacement,
  isRegionalAirport,
  rankAirportAlternatives,
  recoveryViewModel,
} from '../public/traffic-ext/airport-recovery.js';

assert.equal(airportKey('청주 국제공항'), 'CJJ');
assert.equal(airportKey('Gimhae Airport'), 'PUS');
assert.equal(isRegionalAirport('김해공항'), true);
assert.equal(isRegionalAirport('인천국제공항'), false);
assert.equal(airportProfile('청주공항').names[0], '청주공항');

const rows = rankAirportAlternatives([
  { bus: 'late', target: '김해공항', min: 2, available: true },
  { bus: 'wrong', target: '서울', min: 1, available: true },
  { bus: 'blocked', target: '김해공항', min: 3, available: true, blockedUntil: 110 },
  { bus: 'good', target: '김해공항', min: 5, available: true },
  { bus: 'good', target: '김해공항', min: 1, available: true },
], { target: '김해공항', blocked: new Set(['late']), now: 100 });
assert.deepEqual(rows.map(row => row.bus), ['good']);

const status = {
  state: 'missed',
  target: '김해공항',
  retryAt: 130,
  transfer: { status: 'rebooked', target: '김해공항', rebookedAs: 'CJJ-NEXT' },
};
assert.deepEqual(recoveryViewModel(status, { now: 100, airport: '청주공항' }), {
  airport: 'CJJ',
  target: '김해공항',
  state: 'rebooked',
  actionable: true,
  waiting: false,
  retrySeconds: 30,
  replacement: 'CJJ-NEXT',
});
assert.equal(canBoardReplacement(status, 'CJJ-OLD'), false);
assert.equal(canBoardReplacement(status, 'CJJ-NEXT'), true);
assert.equal(airportRecoverySummary(status, { airport: '청주공항', now: 100 }), 'CJJ: replacement CJJ-NEXT');
console.log('regional airport recovery policy filters, ranks, and models replacement state');
