// 야시장: 부산 부평깡통(매일), 전주 남부시장(금,토), KST 요일과 추정 시각, 큰길이 아닌 골목에 불 켠 노점(InstancedMesh 4개),
// 실제 청크(오프라인 빌드)로 고른 길과 노점 좌표, 알림 한 번, dispose, 실제 window.__game 모양(게터)과 0.5 s 폴, 영어 화면
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import * as THREE from 'three';

const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz], toLL = (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx];
const { NIGHT_MARKETS, createNightMarkets, PROP_R, DROP_R, TOAST_R } = await import('../public/journey/night-market.js');
const { CITY_DATA } = await import('../public/journey/city-data.js');
const { createMarketCore } = await import('../public/journey/market-core.js');
const { MARKET_DATA } = await import('../public/journey/market-data.js');
const nm = createNightMarkets(toXZ), mc = createMarketCore(MARKET_DATA, toXZ);
const at = (y, mo, d, h) => Date.UTC(y, mo - 1, d, 0) + (h - 9) * 36e5;

// 1. 데이터와 요일 규칙
assert.equal(NIGHT_MARKETS.length, 3);
for (const m of nm.markets) assert.ok(CITY_DATA.cities.some(c => c.id === m.city), m.city);
const bp = nm.markets.find(m => m.id === 'busan-bupyeong'), jn = nm.markets.find(m => m.id === 'jeonju-nambu');
assert.equal(bp.dows, null, 'Busan: every day'); assert.deepEqual(jn.dows, [5, 6], 'Jeonju: Friday and Saturday');
// 2026-12-11 금, 12-12 토, 12-13 일, 12-10 목
assert.ok(nm.open(jn, at(2026, 12, 11, 18)) && nm.open(jn, at(2026, 12, 12, 22.9)));
assert.ok(!nm.open(jn, at(2026, 12, 10, 18)) && !nm.open(jn, at(2026, 12, 13, 18)), 'not Thursday or Sunday');
assert.ok(!nm.open(jn, at(2026, 12, 11, 16.9)) && !nm.open(jn, at(2026, 12, 11, 23)), 'hours 17 to 23');
for (let d = 7; d <= 13; d++) assert.ok(nm.open(bp, at(2026, 12, d, 20)), 'Busan open every evening');
assert.ok(!nm.open(bp, at(2026, 12, 11, 19.4)) && !nm.open(bp, at(2026, 12, 11, 23.6)), 'hours 19:30 to 23:30');
assert.ok(nm.open(jn, Date.UTC(2026, 11, 11, 8, 30)), 'KST: 17:30 Friday is 08:30 UTC');
assert.equal(nm.when(bp), '매일 19:30~23:30'); assert.equal(nm.when(jn), '금,토요일 17:00~23:00');
assert.equal(nm.nearOpen(jn.x + TOAST_R - 10, jn.z, at(2026, 12, 11, 18)), jn);
assert.equal(nm.nearOpen(jn.x + TOAST_R + 10, jn.z, at(2026, 12, 11, 18)), null);

// 대구 서문: 금, 토는 23:30까지, 일요일은 22:30까지, 1월부터 3월 하순까지 쉼 (2026-03-27 금)
const sm = nm.markets.find(m => m.id === 'daegu-seomun');
assert.ok(nm.open(sm, at(2026, 3, 27, 19)) && !nm.open(sm, at(2026, 3, 22, 20)), 'opens on 27 March');
assert.ok(nm.open(sm, at(2026, 12, 12, 23.4)) && nm.open(sm, at(2026, 12, 13, 22.4)) && !nm.open(sm, at(2026, 12, 13, 22.6)), 'an hour less on Sunday');
assert.ok(!nm.open(sm, at(2027, 1, 2, 20)) && !nm.open(sm, at(2026, 12, 10, 20)), 'closed in January and on Thursdays'); assert.equal(nm.when(sm), '금,토,일요일 19:00~23:30, 일 22:30까지');

// 2. 길 고르기: 큰길(c 2) 말고 골목, 짧은 마디 제외, 가운데 당김
const art = { c: 2, w: 17, ax: -50, az: 3, bx: 50, bz: 3 }, alley = { c: 4, w: 3.4, ax: 0, az: 40, bx: 30, bz: 40 };
let r = nm.pickRoad([art, alley], 0, 0); assert.equal(r.c, 4); assert.ok(Math.abs(r.x - 9.2) < 1e-9);
assert.equal(nm.pickRoad([art], 0, 0), null, 'arterials only: no stalls');
assert.equal(nm.pickRoad([{ ...alley, bx: 8 }], 0, 0), null);

// 3. 실제 청크: 부산 5.8 m 길, 전주 3.4 m 골목 (gpu-a 에 준 좌표)
const { CHUNK_SIZE, decodeChunk } = await import('../src/chunk-format.js');
const { createKoreaStreamer } = await import('../src/korea-stream.js');
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const real = {};
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
  await kr.readyP;
  for (const m of nm.markets) {
    const segs = [], tx = Math.floor(m.x / CHUNK_SIZE), tz = Math.floor(m.z / CHUNK_SIZE);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const b = await kr.buildChunk(tx + dx, tz + dz); if (!b) continue;
      for (const rd of decodeChunk(b.raw).roads) for (let i = 0; i + 3 < rd.pts.length; i += 2) segs.push({ c: rd.c, w: rd.w, ax: rd.pts[i], az: rd.pts[i + 1], bx: rd.pts[i + 2], bz: rd.pts[i + 3] });
    }
    real[m.id] = segs;
  }
} finally { globalThis.fetch = origFetch; }
const expect = { 'busan-bupyeong': [3, 35.101396, 129.026185], 'jeonju-nambu': [4, 35.811881, 127.146501], 'daegu-seomun': [3, 35.869246, 128.581264] };
for (const m of nm.markets) {
  const p = nm.pickRoad(real[m.id], m.x, m.z), [la, lo] = toLL(p.x, p.z), [c, ela, elo] = expect[m.id];
  assert.equal(p.c, c, m.id); assert.ok(p.d < 80, m.id + ' near the spot');
  assert.ok(Math.abs(la - ela) < 2e-5 && Math.abs(lo - elo) < 2e-5, `${m.id} row centre ${la.toFixed(6)},${lo.toFixed(6)}`);
  for (const [x, z] of mc.layoutFit(p)) assert.ok(Math.abs((x - p.x) * -p.dz + (z - p.z) * p.dx) + 1.4 <= Math.max(p.w / 2, 1.4) + 1e-6, 'inside the road');
}

// 4. 화면: 실제 window.__game 모양(게터), 0.5 s 폴
const el = () => { const cls = new Set(); return { classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle() {}, contains: c => cls.has(c) }, setAttribute() {}, style: {}, innerHTML: '', dataset: {} }; };
globalThis.document = { createElement: el, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {};
let poll = null; globalThis.setInterval = (fn, ms) => { if (ms === 500) poll = fn; return { unref() {} }; };
const warns = []; const cw = console.warn; console.warn = (...a) => warns.push(a.join(' '));
const scene = new THREE.Scene(), toasts = [];
let segsNow = real['jeonju-nambu'];
const G = { st: { mode: 'walk', onGround: true, camYaw: 0, pos: { x: 0, z: 0 } }, env: { tod: 'night' }, THREE, scene, heightAt: () => 40,
  streamer: { roadSegsAround: () => segsNow, nearestRoad: () => null } };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
Object.defineProperty(G, 'weather', { get: () => ({}) });
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G });
const fri = at(2026, 12, 11, 19), thu = at(2026, 12, 10, 19);
cd.checkNight(jn.x + 1000, jn.z, thu); assert.equal(toasts.length, 0, 'Thursday: nothing');
cd.checkNight(jn.x + 1000, jn.z, fri);
assert.deepEqual(toasts.filter(t => t.startsWith('🏮')), ['🏮 남부시장 야시장 열렸어요 (금,토요일 17:00~23:00, 추정)']);
assert.equal(cd.nightStalls, null, 'no stalls beyond 700 m');
cd.checkNight(jn.x + PROP_R - 50, jn.z, fri); cd.checkNight(jn.x, jn.z, fri);
assert.equal(toasts.filter(t => t.startsWith('🏮')).length, 1, 'toast once a night');
const g = scene.getObjectByName('journey-night-market');
assert.ok(g && cd.nightStalls.m.id === jn.id);
assert.deepEqual(g.children.map(o => o.count), [5, 5, 10, 5], '4 instanced meshes on a lane: roofs, tables, poles, lamps');
assert.ok(g.children[3].material.emissiveIntensity > 1, 'lit lamps');
const [cla, clo] = toLL(...cd.nightStalls.at[2]); assert.ok(Math.abs(cla - 35.811881) < 2e-5 && Math.abs(clo - 127.146501) < 2e-5);
let disposed = 0; g.children.forEach(o => o.geometry.addEventListener('dispose', () => disposed++));
cd.checkNight(jn.x, jn.z, at(2026, 12, 11, 23.2)); assert.equal(cd.nightStalls, null, 'closed at 23:00'); assert.equal(disposed, 4);
cd.checkNight(jn.x, jn.z, fri); assert.ok(cd.nightStalls); cd.checkNight(jn.x + DROP_R + 50, jn.z, fri); assert.equal(cd.nightStalls, null, 'dropped beyond 1 km');
// 큰길뿐이면 노점 없이 알림만
segsNow = [art].map(s => ({ ...s, ax: bp.x - 50, az: bp.z + 3, bx: bp.x + 50, bz: bp.z + 3 }));
cd.checkNight(bp.x, bp.z, at(2026, 12, 14, 20)); assert.equal(cd.nightStalls, null);
assert.ok(toasts.includes('🏮 부평깡통시장 야시장 열렸어요 (매일 19:30~23:30, 추정)'), 'Busan on a Monday');
// 폴 경로(게터 G)로 부산 노점
segsNow = real['busan-bupyeong']; G.st.pos.x = bp.x; G.st.pos.z = bp.z;
const RD = Date.now; Date.now = () => at(2026, 12, 14, 20.5);
try { poll(); } finally { Date.now = RD; }
assert.ok(cd.nightStalls && cd.nightStalls.m.id === bp.id && cd.nightStalls.at.length === 5, 'poll builds the Busan stalls (one row on the 5.8 m street)');
assert.deepEqual(warns, [], 'no poll check threw: ' + warns.join(' | '));
console.warn = cw;
assert.ok(fs.readFileSync(path.join(ROOT, 'public/journey/city-discovery.js'), 'utf8').includes('checkMarket(p.x, p.z); checkNight(p.x, p.z); checkView(p.x, p.z);'));

// 5. 영어 화면
const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/en.json'), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/i18n/i18n.js'), 'utf8'), ctx);
await win.__i18n.enable();
assert.equal(win.__i18n.tr('🏮 부평깡통시장 야시장 열렸어요 (매일 19:30~23:30, 추정)'), '🏮 Bupyeong Kkangtong night market is open (daily 19:30 to 23:30, estimated)');
assert.equal(win.__i18n.tr('🏮 남부시장 야시장 열렸어요 (금,토요일 17:00~23:00, 추정)'), '🏮 Nambu market night market is open (Fri and Sat 17:00 to 23:00, estimated)');
console.log('[PASS] night market: Busan Bupyeong Kkangtong (daily) and Jeonju Nambu (Fri, Sat), KST weekday and estimated hours, lit stalls on a side street (4 draw calls), real roads, toast once, dispose, getter-shaped G poll, English');
