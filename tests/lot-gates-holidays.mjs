// 역, 시장, 주유소 주차장 드나듦의 명절 배율(traffic-ext/lot-gates.js lotDay): 명절 앞 사흘 시장 장보기, 주유소; 당일 시장 쉼; 연휴 KTX 역 붐빔
// Run: node tests/lot-gates-holidays.mjs
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const W = fileURLToPath(new URL('..', import.meta.url));
const { lotDay, LOT_EVE, LOT_DAY, LOT_HOL } = await import('../public/traffic-ext/lot-gates.js');
const at = s => Date.parse(s + '+09:00');
// 2027 설날 2월 7일(일), 연휴 2월 6~9일(대체공휴일 9일)
assert.equal(lotDay('market', at('2027-02-04T12:00')), LOT_EVE.market, 'eve: market shopping');
assert.equal(lotDay('fuel', at('2027-02-04T12:01')), LOT_EVE.fuel);
assert.equal(lotDay('market', at('2027-02-07T12:00')), LOT_DAY.market * (LOT_HOL.market ?? 1), 'Seollal: markets shut');
assert.equal(lotDay('station', at('2027-02-07T12:01')), LOT_HOL.station, 'holiday: station lots busy');
assert.equal(lotDay('market', at('2027-03-10T12:00')), 1); assert.equal(lotDay('station', at('2027-03-10T12:01')), 1);
globalThis.__game = { weekday: 3 }; assert.equal(lotDay('market', at('2027-02-07T12:02')), 1, 'fixed weekday: no holiday'); delete globalThis.__game;
const src = fs.readFileSync(W + 'public/traffic-ext/lot-gates.js', 'utf8');
assert.match(src, /sh0 = Mmax\(SHARE_MIN, shareAt\(lot\.kind, hour\) \* ld\)/); assert.match(src, /shD = dawnAt\(hour\) \* \(lot\.kind === 'market' \? Mmin\(1, ld\) : 1\)/);
console.log('lot-gates holidays OK');
