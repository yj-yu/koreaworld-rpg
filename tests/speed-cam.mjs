// 신호 교차로 과속 단속 카메라(traffic-ext/speed-cam.js): 과태료 표, 허용 폭, 녹색에도 한 번, 미리 알림, 보호구역과 좁은 길, 면제 차량
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VCAM_MSG, createSpeedCam, limitOf, speedFine } from '../public/traffic-ext/speed-cam.js';
import { redCamOn } from '../public/traffic-ext/red-light-cam.js';
import { createSchoolCam } from '../public/traffic-ext/school-cam.js';
const src = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

assert.equal(speedFine(61, 50, 'car'), 0, '허용 폭 안'); assert.equal(speedFine(62, 50, 'car'), 40000); assert.equal(speedFine(70, 50, 'bus'), 40000);
assert.equal(speedFine(71, 50, 'car'), 70000); assert.equal(speedFine(95, 50, 'moto'), 70000); assert.equal(speedFine(110, 50, undefined), 100000); assert.equal(speedFine(200, 50, 'bus'), 140000);
assert.equal(speedFine(90, 0, 'car'), 0, '제한을 모르는 길'); assert.equal(limitOf({ vl: 50 / 3.6, sz: true }), 0, '보호구역은 school-cam.js'); assert.equal(limitOf({}), 0);

// 동쪽으로 달려 (L[0], 0) 신호로, 정지선은 18 m 앞
const light = on => { for (let x = 0; ; x += 3) { const L = [x, 0, 1, 0, 0, null, 5, 20]; if (redCamOn(L) === on) return L; } };
const cam = light(true), none = light(false), G = globalThis.__game = { st: { car: { vid: 'sedan' } }, fleet: { currentSpec: { kind: 'car' } } };
let won; G.ensureQuests = async () => ({ stats: () => ({ won }), addWon: d => { won += d; } });
const toasts = [];
async function run(L, kmh, { dt = 1 / 60, lim = 50, sz = false, flash = false, back = false, drive = true } = {}) {
  won = 1e6; toasts.length = 0; const C = createSpeedCam(createSchoolCam().pay), line = L[0] - 18, k = back ? -1 : 1;
  const ctx = { drive: () => drive, toast: m => toasts.push(m), edgesNear: () => [{ pts: [-1e5, 0, 1e6, 0], w: 20, vl: lim / 3.6, sz }], flash: () => flash,
    stopLines: P => { for (const q of P) { const al = q[1] - line; if (Math.abs(al) <= 1.5 && Math.sin(q[3]) > .8) return [[q[0] - al, L, 0]]; } return []; } };
  for (let s = -300; s < 60; s += kmh / 3.6 * dt) C.update(dt, L[0] + s * k, 0, 12, ctx);
  await new Promise(r => setTimeout(r)); return { ...C.stats, paid: 1e6 - won };
}
for (const dt of [1 / 60, 1 / 20, .2]) for (const [kmh, w] of [[65, 40000], [80, 70000], [105, 100000], [160, 130000]]) { // 프레임 간격이 달라도 한 번
  const r = await run(cam, kmh, { dt }); assert.deepEqual([r.shots, r.won, r.told], [1, w, 1], kmh + ' km/h, ' + dt); assert.equal(r.paid, w * .8, '바로 내서 20 % 감경'); }
assert.match(toasts[0], /단속 카메라가 있어요 \(제한 50 km\/h\)/); assert.ok(toasts[1].startsWith('📸 과속 단속 카메라: 시속 160 km(제한 50), 과태료 130,000원'), toasts[1]);
for (const kmh of [30, 50, 60]) { const r = await run(cam, kmh); assert.deepEqual([r.shots, r.told], [0, 1], kmh + ' km/h: 알림만'); }
for (const [o, why] of [[{ lim: 30 }, '좁은 길'], [{ sz: true }, '보호구역'], [{ flash: true }, '야간 점멸'], [{ back: true }, '맞은편'], [{ drive: false }, '걷기']]) { const r = await run(cam, 90, o); assert.deepEqual([r.shots, r.told], [0, 0], why); }
assert.equal((await run(cam, 90, { lim: 80 })).shots, 0); assert.equal((await run(cam, 95, { lim: 80 })).won, 40000);
{ const r = await run(none, 90); assert.deepEqual([r.lines, r.shots, r.told], [1, 0, 0], '카메라 없는 교차로'); }
for (const car of [{ vid: 'ambulance' }, { vid: 'sedan', ai: {} }]) { G.st.car = car; assert.equal((await run(cam, 90)).shots, 0, car.vid); } G.st.car = { vid: 'sedan' };
G.fleet.currentSpec.kind = 'moto'; assert.equal((await run(cam, 90)).won, 50000); G.fleet.currentSpec.kind = 'heli'; assert.equal((await run(cam, 90)).told, 0);

const en = JSON.parse(src('public/i18n/en.json')); for (const k of Object.values(VCAM_MSG)) assert.ok(en[k], k);
assert.match(src('public/traffic-ext/roadworks.js'), /speedCam\.update\(dt, x, z, h, ctx\)/);
console.log('[PASS] speed-cam');
