// 광역전철 출퇴근 증편(public/props-ext/trains.js metroK): 평일 7~9시, 18~20시에는 광역전철역 있는 선로(metro run)의 열차가 METRO_PEAK배,
//   나머지 시각과 쉬는 날은 METRO_OFF배(동해선 출퇴근 15분, 평시 25분 간격). 하루 평균은 그대로(약 1).
//   1) 단위: metroK 시각, 요일별 값, 운행 19시간 평균. 2) 동해선 기장 1시간: 평일 8시가 12시보다 광역 선로 열차가 많이 나온다.
//   3) KTX 주말 증편 ktxK(경주역 주중 94회, 주말 111회).
// Run: node tests/metro-rush-trains.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

const { metroK, METRO_PEAK, METRO_OFF, isMetroRun, PASSENGER_HOURS, ktxK, KTX_WE, rateNow, rateOf } = await import('../public/props-ext/trains.js');
// KTX 주말 증편(금요일, 토, 일, 공휴일은 lifeWeekday 5/6/0): 고속선 1.18, 회랑 기존선 KTX 몫만, 그 밖 선로는 그대로
assert.equal(ktxK({ hs: 1, ktx: 1 }, 3), 1); assert.equal(ktxK({ hs: 1, ktx: 1 }, 5), KTX_WE); assert.equal(ktxK({ hs: 1, ktx: 1 }, 0), KTX_WE);
assert.ok(Math.abs(ktxK({ ktx: 1 }, 6) - 1.099) < 1e-9); assert.equal(ktxK({}, 6), 1);
assert.ok(Math.abs(KTX_WE - 111 / 94) < 0.01, 'Gyeongju 94 weekday, 111 weekend');
assert.equal(rateNow({ hs: 1, ktx: 1 }, { mk: METRO_PEAK, wd: 6 }), rateOf({ hs: 1, ktx: 1 }) * KTX_WE);
assert.equal(rateNow({ stops: [{ k: 0 }] }, { mk: METRO_PEAK, wd: 3 }), rateOf({ stops: [{ k: 0 }] }) * METRO_PEAK);
assert.equal(metroK(8, 3), METRO_PEAK); assert.equal(metroK(18.5, 1), METRO_PEAK);
assert.equal(metroK(12, 3), METRO_OFF); assert.equal(metroK(9, 3), METRO_OFF); assert.equal(metroK(8, 0), METRO_OFF); assert.equal(metroK(8, 6), METRO_OFF);
assert.equal(metroK(NaN, 3), 1, 'no clock: unchanged');
assert.ok(Math.abs(METRO_PEAK / METRO_OFF - 25 / 15) < 0.03, 'rush 15 min vs 25 min');
let s = 0, n = 0; for (let h = PASSENGER_HOURS[0]; h < 24; h += 0.25) { s += metroK(h, 3); n++; } s /= n;
assert.ok(Math.abs(s - 1) < 0.03, `weekday mean ${s}`);
assert.equal(isMetroRun({ stops: [{ k: 0 }] }), true); assert.equal(isMetroRun({ ktx: 1, stops: [{ k: 0 }] }), false); assert.equal(isMetroRun({ stops: [{ k: 1 }] }), false);

const ROOT = process.cwd(), PUB = path.join(ROOT, 'public') + '/';
globalThis.window = globalThis;
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href };
globalThis.fetch = async url => {
  const s = String(url).replace(document.baseURI, '').replace(/^\.?\//, ''), fp = path.join(PUB, s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
let rafOn = true;
globalThis.requestAnimationFrame = cb => (rafOn ? setTimeout(() => cb(performance.now()), 0) : 0);
globalThis.cancelAnimationFrame = id => clearTimeout(id);
const { createRailways } = await import('../public/props-ext/railways.js');
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const lat = 35.2438, lon = 129.216, px = (lon - O.lon) * O.kx, pz = (O.lat - lat) * O.kz;
globalThis.__game = { env: { tod: 'noon' }, weekday: 3, hour: 12 };
const rw = createRailways({ THREE }, new THREE.Scene(), (x, z) => 40 + 0.004 * x);
for (let k = 0; k < 400 && !rw.trains?.runs?.length; k++) { rw.update(px, pz); await sleep(10); }
const sig = () => (rw.trains?.runs || []).map(r => r.L.toFixed(1) + ':' + r.stops?.length).join();
for (let k = 0, same = 0, last = ''; k < 600 && same < 30; k++) { rw.update(px, pz); await sleep(10); const s = sig(); same = s === last ? same + 1 : 0; last = s; }
const TR = rw.trains; rafOn = false; await sleep(30);
assert.ok(TR.runs.some(isMetroRun), 'Gijang has a metro run');
const run = h => {
  globalThis.__game.hour = h; TR.reset(); let m = 0; const seen = new Set();
  for (let f = 0; f < 36000; f++) { TR.tick(0.1); for (const t of TR.trains) if (!seen.has(t)) { seen.add(t); if (isMetroRun(t.r)) m++; } }
  return m;
};
const rush = run(8), noon = run(12);
console.log({ rush, noon });
assert.ok(rush > noon * 1.2, `rush ${rush} vs noon ${noon}`);
console.log(`[PASS] metro rush trains: weekday 8h ${rush} vs 12h ${noon} trains on commuter runs in an hour at Gijang`);
process.exit(0);
