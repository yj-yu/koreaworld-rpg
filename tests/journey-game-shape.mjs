// 여정 모듈을 실제 window.__game 모양으로 끝까지: traffic, weather 는 함수가 아닌 게터(main.js Object.defineProperty), 0.5 s 폴 콜백을 그대로 돌림.
// 예전 테스트는 G.traffic 을 함수로 꾸며 checkView 가 매번 던지던 것(전망 안내 안 뜸, 교통 패스 승차 못 봄)을 놓쳤음.
// 확인: 교통 패스(부산 버스 300 m), 정상 전망(두류공원 둘러보기), 검사 하나가 던져도 나머지 검사는 돌고 경고는 한 번
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const O = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const el = () => { const cls = new Set(); return { classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle() {}, contains: c => cls.has(c) }, setAttribute() {}, style: {}, innerHTML: '', dataset: {} }; };
globalThis.document = { createElement: el, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {};
let poll = null; globalThis.setInterval = (fn, ms) => { if (ms === 500) poll = fn; return { unref() {} }; };
const warns = []; const cw = console.warn; console.warn = (...a) => warns.push(a.join(' '));

// main.js 의 G 처럼: 보통 속성 + 게터
const st = { mode: 'walk', onGround: true, camYaw: 0, pos: { x: 0, z: 0 } };
const trafficMgr = { riding: null };
let weatherThrows = false;
const G = { st, env: { tod: 'noon' }, heightAt: () => 10 };
Object.defineProperty(G, 'traffic', { get: () => trafficMgr });
Object.defineProperty(G, 'weather', { get: () => { if (weatherThrows) throw Error('weather getter'); return {}; } });
Object.defineProperty(G, 'npc', { get: () => undefined });
const toasts = [];
const { createCityDiscovery, STORE_KEY } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G });
assert.equal(typeof poll, 'function', 'the 0.5 s poll is installed when G.st.pos exists');
const tick = (x, z) => { st.pos.x = x; st.pos.z = z; poll(); };

// 1. 교통 패스: 게터 traffic.riding 으로 부산 버스 300 m
const bs = cd.core.cities.find(c => c.id === '부산').regions[0];
tick(bs.x, bs.z);
trafficMgr.riding = { lineNo: '1001', lineName: 'x' };
for (let i = 0; i <= 40; i++) tick(bs.x + i * 10, bs.z);
assert.ok(toasts.some(t => t.startsWith('🚌 교통 패스 도장: 부산')), 'transit pass sees the ride through the getter: ' + toasts.join(' | '));
assert.equal(JSON.parse(mem.get(STORE_KEY)).pass['부산'][1], '1001');
trafficMgr.riding = null;
assert.deepEqual(warns, [], 'no check threw: ' + warns.join(' | '));

// 2. 정상 전망: 두류공원에서 걸어서 둘러보기, 버스 타는 중이면 안 됨
const dr = cd.view.views.find(v => v.name === '두류공원');
G.heightAt = (x, z) => 120 * Math.max(0, 1 - Math.hypot(x - dr.x, z - dr.z) / 600);
trafficMgr.riding = { lineNo: '1' }; tick(dr.x, dr.z); assert.ok(!toasts.some(t => t.startsWith('🏔️ 두류공원')), 'not while riding');
trafficMgr.riding = null; tick(dr.x, dr.z);
assert.ok(toasts.some(t => t.startsWith('🏔️ 두류공원: 높은 곳이에요')), 'view hint shows with the getter-shaped G');
for (let i = 0; i < 20; i++) { st.camYaw += 0.3; tick(dr.x, dr.z); }
assert.ok(toasts.some(t => t.startsWith('🏔️ 전망 도장: 두류공원')), 'view stamp');
assert.equal(st.camYaw.toFixed(6), (0.3 * 20).toFixed(6), 'camera only turned by the player');
assert.deepEqual(warns, []);

// 3. 검사 하나가 던져도(여기서는 weather 게터) 나머지는 계속, 경고는 그 검사 이름으로 한 번
weatherThrows = true;
const ic = cd.core.cities.find(c => c.id === '인천').regions[0];
tick(ic.x, ic.z); trafficMgr.riding = { lineNo: '7', lineName: 'y' };
for (let i = 0; i <= 40; i++) tick(ic.x + i * 10, ic.z);
assert.ok(toasts.some(t => t.startsWith('🚌 교통 패스 도장: 인천')), 'later checks still run after checkSeason throws');
assert.equal(warns.length, 1); assert.ok(warns[0].includes('[journey] checkSeason failed'));
console.warn = cw;
console.log('[PASS] journey game shape: getter-shaped window.__game (traffic, weather), real 0.5 s poll: transit pass ride, view hint and stamp, one throwing check is isolated and warned once');
