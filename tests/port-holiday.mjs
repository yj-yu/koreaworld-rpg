// 항만 명절 쉼(public/traffic-ext/harbour-yards.js yardShare, freight.js 'port'): 설, 추석 당일은 부두 장비와 컨테이너 트럭이 쉬고
// 연휴 앞뒤 날은 그대로; 평년 날씨(climOn)의 태풍 바람(14 m/s 이상)에도 하역이 멈춘다. 요일을 고정한 점검은 명절을 보지 않는다.
// Run: node tests/port-holiday.mjs
import assert from 'node:assert/strict';
import { yardShare } from '../public/traffic-ext/harbour-yards.js';
import { createFreight, PORT_LL } from '../public/traffic-ext/freight.js';

const O = { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 };
const F = createFreight({ assetUrl: p => new URL('../public/' + p, import.meta.url).href, origin: O, region: () => null });
const [la, lo] = PORT_LL[0], px = (lo - O.lon) * O.kx, pz = (O.lat - la) * O.kz;
const realNow = Date.now, at = s => { Date.now = () => Date.parse(s + 'T10:00:00+09:00'); globalThis.__game = {}; };
at('2027-02-05'); assert.equal(yardShare('day'), 1); assert.equal(F.on('port', px, pz, 10), true, 'ordinary day');
at('2027-02-06'); assert.equal(yardShare('day'), 1, 'eve of Seollal works'); assert.equal(F.on('port', px, pz, 10), true);
at('2027-02-07'); assert.equal(yardShare('day'), 0, 'Seollal day rests'); assert.equal(F.on('port', px, pz, 10), false);
at('2027-02-08'); assert.equal(yardShare('day'), 1, 'day after works');
at('2027-09-15'); assert.equal(yardShare('night'), 0, 'Chuseok 2027 rests'); assert.equal(F.on('port', px, pz, 10), false);
globalThis.__game = { weekday: 0 }; assert.equal(yardShare('day'), 1, 'fixed weekday ignores holidays'); assert.equal(F.on('port', px, pz, 10), true);
Date.now = realNow;
globalThis.__game = { weekday: 3 };
assert.equal(yardShare('day', { climOn: true, liveData: { windSpeedMs: 16 } }), 0, 'typhoon wind in climate weather');
assert.equal(yardShare('day', { climOn: true, liveData: { windSpeedMs: 6 } }), 1);
assert.equal(yardShare('day', { liveOn: true, liveData: { windSpeedMs: 15 } }), 0);
console.log('port holiday OK');
