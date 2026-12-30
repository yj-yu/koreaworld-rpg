// 구간단속(traffic-ext/section-cam.js): 평균 속도, 시작과 끝 순간 가운데 무거운 하나, 방향과 높이, 날씨 제한, 실제 길 위의 자리
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SECTIONS, SEC_MSG, createSectionCam, gateAt, sectionLimit, worst } from '../public/traffic-ext/section-cam.js';
import { createSchoolCam } from '../public/traffic-ext/school-cam.js';
import { wetSpeed } from '../public/traffic-ext/regional.js';
import { readPacks } from '../scripts/lib/regional-packs.mjs';
import { decodeChunk } from '../src/chunk-decode.js';
const url = p => new URL('../' + p, import.meta.url), src = p => readFileSync(url(p), 'utf8');

assert.deepEqual(worst(100, 'car', 105, 100, 111), [0, 0, false], '허용 폭 안');
assert.deepEqual(worst(100, 'car', 100, 100, 112), [40000, 112, true], '평균');
assert.deepEqual(worst(100, 'car', 145, 125, 115), [100000, 145, false], '끝이 가장 무거움');
assert.deepEqual(worst(100, 'car', 100, 130, 0), [70000, 130, false]);
const wx = { lim: 100, wx: 1 };
assert.deepEqual([wetSpeed('clear'), wetSpeed('rain'), wetSpeed('snow', { snowDepthM: .03 }), wetSpeed('clear', { visM: 150 })].map(k => sectionLimit(wx, k)), [100, 80, 50, 100]);
assert.equal(sectionLimit({ lim: 100 }, .5), 100, '가변 제한이 없는 구간');

// 동쪽으로 뻗은 2 km 구간을 달린다. speeds: x에 따른 시속
const G = globalThis.__game = { st: { car: { vid: 'sedan', pos: { y: 20 } } }, fleet: { currentSpec: { kind: 'car' } } };
let won; G.ensureQuests = async () => ({ stats: () => ({ won }), addWon: d => { won += d; } });
const S = { n: '인천대교', lim: 100, km: 2, a: [0, 0, Math.PI / 2], b: [2000, 0, Math.PI / 2] }, toasts = [];
async function run(speed, { dt = 1 / 60, from = -200, to = 2200, z = 5, deck = 20, c = 0, side = false, back = false } = {}) {
  won = 1e6; toasts.length = 0; const C = createSectionCam(createSchoolCam().pay, [S]);
  const ctx = { drive: () => true, toast: m => toasts.push(m), edgesNear: () => [{ c, w: 11, pts: side ? [0, -900, 0, 900, 2000, 900, 2000, -900] : [-500, 0, 2500, 0] }], yAt: () => deck };
  for (let x = from; x < to; x += speed(x) / 3.6 * dt) C.update(dt, back ? 2000 - x : x, z, 12, ctx);
  await new Promise(r => setTimeout(r)); return { ...C.stats, paid: 1e6 - won };
}
for (const dt of [1 / 60, 1 / 20, .2]) {
  const r = await run(() => 125, { dt }); assert.deepEqual([r.in, r.out, r.shots, r.won, r.paid], [1, 1, 1, 70000, 56000]);
  assert.match(toasts[0], /인천대교 구간단속 시작: 2 km, 제한 100 km\/h/); assert.match(toasts[1], /시속 125 km\(제한 100\), 과태료 70,000원/);
}
{ // 두 카메라 앞에서만 줄여도 평균에 걸린다
  const r = await run(x => Math.min(Math.abs(x), Math.abs(x - 2000)) < 100 ? 95 : 130); assert.equal(r.won, 70000); assert.match(toasts[1], /평균 시속 12\d km/);
}
{ const r = await run(x => x > 900 && x < 1100 ? 40 : 105); assert.equal(r.won, 0); assert.match(toasts[1], /구간단속 끝: 평균 시속 9\d km/); } // 지키면 평균만 알림
{ const r = await run(x => x < 100 ? 130 : 80); assert.equal(r.won, 70000, '시작 순간'); assert.match(toasts[1], /카메라: 시속 130 km/); }
{ const r = await run(() => 130, { from: 1000 }); assert.deepEqual([r.in, r.shots], [0, 1], '중간에 들어오면 끝 순간만'); }
{ const r = await run(() => 90, { from: 1000 }); assert.deepEqual([r.shots, toasts.length], [0, 0]); }
{ const r = await run(() => 130, { to: 1500 }); assert.deepEqual([r.in, r.shots], [1, 0], '중간에 나가면 없음'); }
for (const [o, why] of [[{ z: 30 }, '옆길'], [{ deck: 8 }, '고가 위아래의 다른 길'], [{ c: 3 }, '일반 도로'], [{ side: true }, '가로지르는 길'], [{ back: true }, '맞은편']]) { const r = await run(() => 130, o); assert.deepEqual([r.in, r.out], [0, 0], why); }
for (const car of [{ vid: 'ambulance' }, { vid: 'sedan', ai: {} }]) { G.st.car = car; assert.equal((await run(() => 130)).in, 0); } G.st.car = { vid: 'sedan' };

// A player can switch seats at a bridge gate. The first position seen in
// the new vehicle is a baseline, never the endpoint of someone else's run.
for (const change of ['walk', 'auto', 'car', 'driver', 'model', 'brief']) {
  const C = createSectionCam(() => assert.fail('charged for a different trip'), [S]);
  let driving = true;
  const ctx = { drive: () => driving, edgesNear: () => [{ c: 0, w: 11, pts: [-500, 0, 2500, 0] }], yAt: () => 20 };
  G.st = { car: { vid: 'sedan', pos: { y: 20 } } };
  const step = (x, dt = .25) => C.update(dt, x, 0, 12, ctx);
  step(-5); step(5);
  assert.equal(C.stats.in, 1);
  for (let x = 10; x <= 1995; x += 5) step(x);
  if (change === 'car') G.st.car = { ...G.st.car };
  if (change === 'driver') G.st = { ...G.st };
  if (change === 'model') G.st.car.vid = 'taxi';
  if (change === 'auto') { G.st.car.ai = {}; step(1995); G.st.car.ai = null; }
  if (change === 'walk' || change === 'brief') {
    driving = false; step(1995, change === 'brief' ? .01 : .25); driving = true;
  }
  step(2005);
  assert.equal(C.stats.out, 0, change);
  assert.equal(C.run, null, change);
  // A real pass on the resumed trip must still register, without a cooldown.
  step(1997); step(2002);
  assert.equal(C.stats.out, 1, change);
}
G.st = { car: { vid: 'sedan', pos: { y: 20 } } };

// 자리: 문마다 게임의 고속도로 위에 있고, 그 길의 달리는 방향이 문의 방위와 같다
const atlas = JSON.parse(src('public/data/korea-atlas.json')), packs = readPacks(fileURLToPath(url('public/korea')), atlas.rTiles);
for (const s of SECTIONS) {
  const straight = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) / 1000; assert.ok(straight < s.km && straight > s.km * .8, s.n + ' 길이 ' + straight);
  for (const g of [s.a, s.b]) {
    const roads = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const tx = Math.floor(g[0] / 500) + i, tz = Math.floor(g[1] / 500) + j;
      if (s.n !== '내부순환로') { roads.push(...packs.get(tx + ',' + tz)?.roads || []); continue; }
      const b = readFileSync(url(`public/chunks/c_${tx}_${tz}.bin`)); roads.push(...decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)).roads);
    }
    const ux = Math.sin(g[2]), uz = Math.cos(g[2]);
    const ok = roads.some(({ c, pts: P }) => { if (c !== 0) return false;
      for (let i = 0; i + 3 < P.length; i += 2) { const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], l = Math.hypot(dx, dz); if (l < .1 || (dx * ux + dz * uz) / l < .9) continue;
        const k = Math.max(0, Math.min(1, ((g[0] - P[i]) * dx + (g[1] - P[i + 1]) * dz) / l / l)); if (Math.hypot(P[i] + dx * k - g[0], P[i + 1] + dz * k - g[1]) < 4) return true; }
      return false; });
    assert.ok(ok, s.n + ' ' + g);
    assert.ok(Math.abs(gateAt(g, g[0] - ux * 3, g[1] - uz * 3, g[0] + ux * 3, g[1] + uz * 3) - .5) < 1e-6);
    assert.equal(gateAt(g, g[0] + ux * 3, g[1] + uz * 3, g[0] - ux * 3, g[1] - uz * 3), -1);
  }
}
const en = JSON.parse(src('public/i18n/en.json')); for (const k of [...Object.values(SEC_MSG), ...SECTIONS.map(s => s.n)]) assert.ok(en[k], k);
assert.match(src('public/traffic-ext/roadworks.js'), /sectionCam\.update\(dt, x, z, h, ctx\)/);
console.log('[PASS] section-cam');
