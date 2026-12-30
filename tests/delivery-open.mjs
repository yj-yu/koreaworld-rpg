// 휴대폰 배달 앱은 지금 문 연 가게만 보인다 (가게 분류와 영업시간은 city-interact.json, lib/shop-hours.js isOpenAt)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isOpenAt } from '../public/lib/shop-hours.js';
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
const kindOf = n => J.shop.find(([, re]) => re && new RegExp(re, 'i').test(n))?.[0] || 'food';
globalThis.__game = { weekday: 3 };
const t = Date.UTC(2026, 11, 16, 3);
assert.equal(isOpenAt(kindOf('행복식당'), 3, J, t, '행복식당@1,2'), false, '새벽 3시 보통 식당은 닫힘');
assert.equal(isOpenAt(kindOf('24시 전주콩나물해장국'), 3, J, t, '24시 전주콩나물해장국@1,2'), true, '24시 가게는 열림');
assert.equal(isOpenAt(kindOf('OO치킨'), 1, J, t, 'OO치킨@1,2'), true, '치킨집 새벽 1시');
assert.equal(isOpenAt(kindOf('행복식당'), 12, J, t, '행복식당@1,2'), true);
const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
assert.match(ph, /near\(S, 12, 1500, x => x\.c === 0 && openNow\(x\)\)/);
globalThis.document = { baseURI: 'https://offline.invalid/' };
const { nearestRows } = await import('../public/phone/phone.js');
delete globalThis.document;
const shops = Array.from({length: 26}, (_, x) => ({ x, z:0, c:0, name:x < 13 ? '행복식당' : '24시 전주콩나물해장국' }));
shops.unshift({ x:0, z:0, c:4, name:'24시 전주콩나물해장국' });
const visible = nearestRows(shops, {x:0,z:0}, 12, 1500,
  s => s.c === 0 && isOpenAt(kindOf(s.name), 3, J, t, s.name+'@1,2'));
assert.deepEqual(visible.map(([d]) => d), Array.from({length:12}, (_,i) => i+13),
  'closed or non-food shops do not take any of the twelve places');
assert.match(ph, /SH\.isOpenAt\(k, gameHour\(\) \?\? 12, CIJ, Date\.now\(\)/);
// 비, 눈 오는 날 배달: 기상 할증(DELIV_WX.tip)이 배달팁에 붙고 도착이 늦다(slow)
{ const E = await import('../public/lib/kr-life-economy.js');
  assert.equal(E.calcDeliveryTip(800, E.REGIONS.seoul, 'rain') - E.calcDeliveryTip(800, E.REGIONS.seoul), E.DELIV_WX.rain.tip);
  assert.ok(E.DELIV_WX.snow.tip > E.DELIV_WX.rain.tip && E.DELIV_WX.snow.slow > E.DELIV_WX.rain.slow);
  assert.equal(E.calcDeliveryTip(800, E.REGIONS.seoul, 'clear'), E.calcDeliveryTip(800, E.REGIONS.seoul));
  assert.match(ph, /ECO\.calcDeliveryTip\(d, r, wm\)/); assert.match(ph, /\* \(dw\?\.slow \|\| 1\) \* 1e3/);
  const PJ = JSON.parse(fs.readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8')); assert.ok(PJ.t?.foodWx || PJ.foodWx, 'foodWx text'); }
console.log('delivery-open ok');
