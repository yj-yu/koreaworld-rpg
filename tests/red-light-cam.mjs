// 신호위반 단속 카메라(traffic-ext/red-light-cam.js): 적색 직진, 황색, 선만 넘고 섬, 우회전, 좌회전 화살표, 보호구역 과태료, 면제 차량
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RCAM, RCAM_MSG, createRedLightCam, redCamOn, redFine } from '../public/traffic-ext/red-light-cam.js';
import { SCAM, createSchoolCam } from '../public/traffic-ext/school-cam.js';
import { signalPhaseState } from '../src/traffic/signals.js';

assert.deepEqual([redFine('car', false, 12), redFine('bus', false, 12), redFine('moto', false, 12)], [70000, 80000, 50000]);
assert.deepEqual([redFine('car', true, 12), redFine('bus', true, 8), redFine('moto', true, 19.9)], [130000, 140000, 90000]);
assert.equal(redFine('car', true, 20), 70000); assert.equal(redFine(undefined, false, 3), 70000);
{ let n = 0, z = 0; const N = 100000; for (let i = 0; i < N; i++) { const L = [i * 37.3 % 30000, i * 11.7 - 900]; n += redCamOn(L); z += redCamOn(L, true); } assert.ok(Math.abs(n / N - RCAM.share) < .01 && Math.abs(z / N - SCAM.share) < .01, n / N + ' ' + z / N); }

// 동쪽(축 0)으로 달려 (x0, 0) 신호로: 정지선은 중심 18 m 앞. 1초부터 축 0은 녹색 10.5, 화살표 14.5(적색 위) ~ 17, 황색 19.5, 그 뒤 적색
const light = on => { for (let x = 0; ; x += 3) { const L = [x, 0, 1, 0, 0, null, 5, 20]; if (redCamOn(L) === on) return L; } };
const cam = light(true), none = light(false);
let won, zone = false;
const toasts = [], G = globalThis.__game = { ensureQuests: async () => ({ stats: () => ({ won }), addWon: d => { won += d; } }), st: { car: { vid: 'sedan' } }, fleet: { currentSpec: { kind: 'car' } } };
/** path(s): 신호 중심 기준 s m 달린 자리 [x, z]. 정지선을 주기의 at초에 지난다 */
async function run(L, at, { path = s => [s, 0], v = 10, dt = .05, end = 60, stop = Infinity, wait = Infinity, flash = false, h = 12 } = {}) {
  won = 1e6; toasts.length = 0;
  let now = 0; const C = createRedLightCam(createSchoolCam().pay), line = L[0] - 18;
  const ctx = { drive: () => true, toast: m => toasts.push(m), edgesNear: () => [{ pts: [-1e5, 0, 1e6, 0], w: 20, sz: zone }], flash: () => flash, sig: (q, ax, ahead = 0) => signalPhaseState(q, now + ahead, ax, {}).veh,
    stopLines: P => { for (let i = 0; i < P.length; i++) { const al = P[i][1] - line; if (Math.abs(al) <= 1.5 && Math.sin(P[i][3]) > .8) return [[P[i][0] - al, L, 0]]; } return []; } };
  for (let s = -60, held = 0; s < end; s += v * dt) { if (wait < Infinity && s > stop && held < wait) { held += dt; s -= v * dt; } now = at + held + (s + 18) / v; const [x, z] = path(Math.min(s, stop)); C.update(dt, L[0] + x, z, h, ctx); if (held >= wait) stop = Infinity; }
  await new Promise(r => setTimeout(r)); return { ...C.stats, paid: 1e6 - won };
}
const turn = side => s => { const r = 9, a = Math.max(0, Math.min(Math.PI / 2, (s + 8) / r)); return s < -8 ? [s, 0] : [-8 + r * Math.sin(a), side * (r * (1 - Math.cos(a)) + Math.max(0, s + 8 - r * Math.PI / 2))]; };
for (const v of [2, 5, 10, 17, 30]) for (const dt of [1 / 60, 1 / 20]) { // 속도와 프레임 간격이 달라도 한 번
  const r = await run(cam, 25, { v, dt }); assert.deepEqual([r.ran, r.shots, r.paid], [1, 1, 56000], v + ' m/s'); }
assert.equal(toasts[0], '📸 신호위반 단속 카메라: 과태료 70,000원, 바로 내서 20 % 감경된 56,000원을 냈어요');
assert.deepEqual([(await run(none, 25)).ran, (await run(none, 25)).shots], [1, 0], '카메라 없는 교차로');
for (const [at, why] of [[5, '녹색'], [12, '녹색과 화살표'], [18, '황색'], [19.7, '적색 직후']]) assert.equal((await run(cam, at)).ran, 0, why);
assert.equal((await run(cam, 25, { stop: -12 })).ran, 0, '선만 넘고 섬');
assert.equal((await run(cam, 25, { stop: -12, wait: 20 })).ran, 0, '선을 넘어 섰다가 녹색에 떠남');
assert.equal((await run(cam, 25, { stop: -12, wait: 5 })).ran, 1, '선을 넘어 섰다가 적색에 떠남');
assert.equal((await run(cam, 25, { path: turn(1) })).ran, 0, '적색 우회전');
assert.equal((await run(cam, 16, { path: turn(-1) })).ran, 0, '화살표 좌회전');
assert.equal((await run(cam, 25, { path: turn(-1) })).ran, 1, '적색 좌회전');
assert.equal((await run(cam, 16)).ran, 1, '좌회전 화살표에 직진');
assert.equal((await run(cam, 25, { path: s => [-s, 0] })).red, 0, '맞은편으로 나감');
assert.equal((await run(cam, 25, { flash: true })).ran, 0, '야간 점멸');
zone = true; { const r = await run(cam, 25), q = redCamOn(cam, true); assert.equal(r.paid, q ? 104000 : 0); if (q) assert.match(toasts[0], /어린이보호구역/); } zone = false;
for (const [k, val] of [['ai', true], ['vid', 'ambulance']]) { const c = G.st.car; G.st.car = { vid: 'sedan', [k]: val }; assert.equal((await run(cam, 25)).ran, 0, k); G.st.car = c; }
G.fleet.currentSpec.kind = 'moto'; assert.equal((await run(cam, 25)).paid, 40000);

const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); for (const m of Object.values(RCAM_MSG)) assert.ok(en[m], m);
console.log('[PASS] red-light-cam');
