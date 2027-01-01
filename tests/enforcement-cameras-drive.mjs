// Driving past real enforcement cameras: posted limit and fine, direction, decks, loading, and the estimated cameras standing aside.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeCameras, encodeCameras } from '../public/traffic-ext/enforcement/codec.js';
import { ahead, fixedFine, onItsRoad, passes, signalNear } from '../public/traffic-ext/enforcement/core.js';
import { FIXED_MSG, createFixedCam } from '../public/traffic-ext/enforcement/fixed-cam.js';
import { createCameraPacks } from '../public/traffic-ext/enforcement/packs.js';
import { camOn, createSchoolCam } from '../public/traffic-ext/school-cam.js';
import { createSpeedCam } from '../public/traffic-ext/speed-cam.js';
import { createRedLightCam } from '../public/traffic-ext/red-light-cam.js';

const spec = o => ({ x: 1000, z: 1000, yaw: Math.PI / 2, limit: 60, speed: true, signal: false, zone: 0, fast: false, deck: false, half: 7, ...o });
const make = (...list) => decodeCameras('0_0', encodeCameras(0, 0, list.map(spec)).buffer), [cam] = make({});

assert.equal(passes(cam, 990, 1003, 1010, 1003), .5); assert.equal(passes(cam, 1010, 997, 990, 997), .5, 'both directions');
assert.equal(passes(cam, 980, 1000, 990, 1000), -1); assert.equal(passes(cam, 990, 1012, 1010, 1012), -1, 'beside the road'); assert.equal(passes(cam, 1000, 990, 1000, 1010), -1, 'the crossing road');
assert.equal([[990, 1000], [1000, 1010], [1010, 1000], [1000, 990]].filter(([a, b]) => passes(cam, a, 1000, b, 1000) >= 0).length, 2, 'a step that ends on the line counts once each way');

assert.deepEqual([71, 72, 81, 101, 121].map(v => fixedFine(cam, v, 'car', 12)), [0, 40000, 70000, 100000, 130000]); assert.equal(fixedFine(cam, 72, 'moto', 12), 30000);
{ const [child, old, sig, blind] = make({ limit: 30, zone: 2 }, { limit: 50, zone: 1 }, { signal: true, limit: 50 }, { speed: false, signal: true, limit: 0 });
  assert.deepEqual([[41, 10], [45, 10], [60, 10], [45, 7], [45, 20]].map(([v, h]) => fixedFine(child, v, 'car', h)), [0, 70000, 100000, 40000, 40000]);
  assert.equal(fixedFine(old, 65, 'car', 12), 70000, 'over its own limit of 50, not 30'); assert.equal(fixedFine(sig, 65, 'car', 12), 40000); assert.equal(fixedFine(blind, 150, 'car', 12), 0, 'no posted limit'); }

const road = (c, z = 1000) => ({ c, w: 14, pts: [0, z, 3000, z] }), [fast, deck] = make({ fast: true }, { fast: true, deck: true });
assert.ok(onItsRoad(cam, [road(2)], 1000, 1003, 0, 0)); assert.ok(!onItsRoad(cam, [road(0)], 1000, 1003, 9, 9), 'on the expressway'); assert.ok(!onItsRoad(cam, [{ ...road(2), dead: true }], 1000, 1003, 0, 0));
assert.ok(!onItsRoad(cam, [road(2), road(0)], 1000, 1003, 9, 9), 'up on the deck above the camera'); assert.ok(onItsRoad(cam, [road(2), road(0)], 1000, 1003, 0, 9), 'under it');
assert.ok(onItsRoad(fast, [road(0)], 1000, 1003, 0, 0)); assert.ok(onItsRoad(deck, [road(0), road(2)], 1000, 1003, 9, 9)); assert.ok(!onItsRoad(deck, [road(0), road(2)], 1000, 1003, 0, 9), 'the street under a camera on a deck');
assert.equal(ahead([cam], 900, 1000, 1, 0), cam); assert.equal(ahead([cam], 1100, 1000, 1, 0), null, 'behind'); assert.equal(ahead([cam], 800, 1000, 1, 0), null, 'too far');
{ const [s] = make({ signal: true }), L = [1030, 1000, 0, 0, 0, 0, 0, 12]; assert.ok(signalNear([s], L, 1, 0)); assert.ok(!signalNear([s], L, 0, 1)); assert.ok(!signalNear([cam], L, 1, 0), 'a speed camera reads no signal'); }

const G = globalThis.__game = { st: { car: { vid: 'sedan', pos: { y: 0 } } }, fleet: { currentSpec: { kind: 'car' } } };
let won; G.ensureQuests = async () => ({ stats: () => ({ won }), addWon: d => { won += d; } });
const packsOf = (cams, known = true) => ({ near: () => cams, known: () => known, signalAt: (L, u, v) => signalNear(cams, L, u, v) }), toasts = [];
async function drive(cams, kmh, { dt = 1 / 60, z = 1003, walk = false } = {}) {
  won = 1e6; toasts.length = 0; const C = createFixedCam(createSchoolCam().pay, packsOf(cams)), ctx = { drive: () => !walk, toast: m => toasts.push(m), edgesNear: () => [road(2)], yAt: () => 0 };
  for (let x = 700; x < 1200; x += kmh / 3.6 * dt) C.update(dt, x, z, 12, ctx);
  await new Promise(r => setTimeout(r)); return [C.stats.told, C.stats.shots, 1e6 - won];
}
for (const dt of [1 / 60, 1 / 20, .2]) assert.deepEqual(await drive([cam], 85, { dt }), [1, 1, 56000], `once at any frame rate (${dt})`);
assert.match(toasts[0], /앞에 과속 단속 카메라가 있어요 \(제한 60 km\/h\)/); assert.match(toasts[1], /시속 85 km\(제한 60\), 과태료 70,000원/);
assert.deepEqual(await drive([cam], 60), [1, 0, 0]); assert.deepEqual(await drive([cam], 85, { walk: true }), [0, 0, 0]); assert.deepEqual(await drive([], 150), [0, 0, 0]);
for (const car of [{ vid: 'ambulance' }, { vid: 'sedan', ai: {} }]) { const own = G.st.car; G.st.car = car; assert.deepEqual(await drive([cam], 120), [0, 0, 0]); G.st.car = own; }

{ // where the register speaks, the estimated speed cameras are silent, and a red light is fined only at a junction with a real camera
  let e; for (let i = 0; !e; i++) { const q = { pts: [i * 1000, 0, i * 1000 + 200, 0], w: 8, szR: true }; if (camOn(q)) e = q; }
  const ctx = { edgesNear: () => [e], drive: () => true, toast() {} }, school = real => { const C = createSchoolCam(real); for (let k = 0; k < 160; k++) C.update(.05, e.pts[0] + k, 0, 10, ctx); return C.stats.shots; };
  assert.deepEqual([school(), school(packsOf([], false)), school(packsOf([], true))], [1, 1, 0]);
  const junction = (real, ran) => {
    let shots = 0; for (let i = 0; i < 40; i++) {
      const L = [1030 + i * 400, 1000, 0, 0, 0, 0, 0, 12], C = createRedLightCam(() => { shots++; }, real), c = { drive: () => true, edgesNear: () => [], flash: () => false, sig: () => 1, stopLines: P => { const a = P[0][1], q = L[0] - 18; return a < q && P.at(-1)[1] >= q ? [[q - a, L, 0]] : []; } };
      for (let x = L[0] - 60; x < L[0] + 60; x += 1) C.update(.1, x, 1000, 12, c); ran.n += C.stats.ran;
    } return shots; };
  const ran = { n: 0 }, est = junction(undefined, ran); assert.equal(ran.n, 40); assert.ok(est > 0 && est < 40, 'a share of junctions');
  assert.equal(junction(packsOf(make({ signal: true })), ran), 1, 'only the junction with the camera');
  const S = createSpeedCam(() => assert.fail('estimated fine'), packsOf([])); for (let x = 0; x < 400; x += 2) S.update(.06, x, 0, 12, { drive: () => true, edgesNear: () => [{ pts: [-1e4, 0, 1e4, 0], w: 20, vl: 50 / 3.6 }], stopLines: () => assert.fail('no look'), flash: () => false });
}

{ // tiles: asked for once, few kept, a failure falls back to the estimates and is tried again later
  let clock = 0, down = false; const asked = [], tick = () => new Promise(r => setTimeout(r)), bin = encodeCameras(0, 0, [cam]);
  const P = createCameraPacks(async f => { asked.push(f); if (down) return { ok: false, status: 503 }; return { ok: true, json: async () => ({ tiles: ['0_0'], partial: ['9_9'] }), arrayBuffer: async () => bin.buffer }; }, () => clock);
  assert.equal(asked.length, 0, 'nothing before the first drive'); down = true; assert.deepEqual(P.near(1000, 1000), []); assert.ok(P.known(1000, 1000), 'on its way'); await tick();
  assert.ok(!P.known(1000, 1000), 'failed: the estimates serve'); assert.equal(asked.length, 1); down = false; clock = 31e3; P.near(1000, 1000); await tick(); P.near(1000, 1000); await tick();
  assert.equal(P.near(1000, 1000).length, 1); assert.deepEqual(asked, ['index.json', 'index.json', '0_0.bin']); assert.ok(P.known(1000, 1000)); assert.ok(P.known(-9e4, 0), 'no tile: no camera there'); assert.ok(!P.known(9.5 * 16000, 9.5 * 16000), 'an incomplete province');
  assert.ok(P.near(1000, 1000)[0].x === 1000 && !P.near(1500, 1000).length); for (let i = 0; i < 9; i++) P.near(i * 16000 + 8000, 8000); assert.ok(P.size <= 4);
}
const src = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), en = JSON.parse(src('public/i18n/en.json')); assert.ok(en[FIXED_MSG.near]);
assert.match(src('public/traffic-ext/roadworks.js'), /fixedCam\.update\(dt, x, z, h, ctx\)/); assert.match(src('src/traffic/index.js'), /createRoadworks\(\{ THREE, scene, assetUrl \}\)/);
console.log('[PASS] enforcement-cameras-drive');
