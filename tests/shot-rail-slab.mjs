// [BLDG-A] V83 gpu-a shots-1214-y Mokpo ms3 34.7915,126.3872: every view was a "covered car park", a low grey ceiling over parking
// bays and a grey wall. The spot is inside a drawn rail platform (public/korea rw tile, railways.js draws it 1.6 m over its track,
// double sided, with concrete sides down to the ground): the eye stood 8 cm under its top. No collider covers it, so neither the V69 rules
// nor the V77 deck and view rules saw it. railways.js now records its drawn platforms (slabAt), sign-extras.js passes them as
// scene.userData.railNear.slab, and public/app-ext/shot.js shotSlab moves the eye out (V83 step).
//  1. the real railways build at Mokpo station (terrain: korea-stream macroHeightAt, the regional ground): slabAt over ms3 is a platform top
//     more than SHOT_SLAB m over the ground; shotSlab (source) is true there for the four shot headings
//  2. the V83 move-out (source block, other rules stubbed clear) puts the eye within 60 m where shotSlab is false for that heading, not
//     inside any platform outline
//  3. a covered platform (cov 1 in the tile) gives its roof; shotSlab is true at its middle; a platform side within SHOT_VIEW m ahead
//     with its top over the eye is caught by the view part, and the same spot facing away is not
//  4. sign-extras.js passes slab; railways.js's recorded slabs add no geometry (the drawn mesh vertex count is the same with slabAt read)
//  5. gpu-a shots-1214-z Suncheon station sc3 34.9455,127.5042 (90 degrees: a full grey wall, 0 degrees: a slab under a low platform roof):
//     the spot is on the ballast bed (the V75 rail rule moves it off) and a covered platform 3 m over the ground stands within 8 m east;
//     shotSlab is true facing it (90 degrees) and, wherever it is true, the V83 move-out finds a spot where it is false
// Run: node tests/shot-rail-slab.mjs
import { createShotChecks, createShotSearch, SHOT_SLAB, SHOT_VIEW } from '../public/app-ext/shot.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { createKoreaStreamer } from '../src/korea-stream.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const PUB = path.resolve('public') + '/';
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
globalThis.document = { baseURI: 'file://' + PUB };
globalThis.fetch = async url => {
  const s = String(url).replace('file://' + PUB, '').replace(/^\.?\//, ''), i = s.indexOf('korea/');
  const fp = s.endsWith('korea-overview.bin') ? 'public/data/korea-overview.bin' : s.endsWith('korea-atlas.json') ? 'public/data/korea-atlas.json' : path.join('public', i >= 0 ? s.slice(i) : s);
  if (!fs.existsSync(fp)) return { ok: false, status: 404 };
  const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b) };
};
globalThis.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 0);
globalThis.cancelAnimationFrame = id => clearTimeout(id);
globalThis.window = globalThis;
globalThis.__game = { env: { tod: 'noon' } };
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const heightAt = (x, z) => kr.macroHeightAt(x, z);
const { createRailways } = await import('../public/props-ext/railways.js');
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const [X, Z] = toXZ(34.7915, 126.3872), scene = new THREE.Scene(), rw = createRailways({ THREE }, scene, heightAt);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const vtx = () => scene.getObjectByName('railways')?.geometry.attributes.position.count || 0;
for (let k = 0, same = 0, last = -1; k < 1500 && same < 30; k++) { rw.update(X, Z); await sleep(5); const s = vtx(); same = s && s === last ? same + 1 : 0; last = s; }
assert.ok(vtx() > 0, 'railways drawn at Mokpo');

// as sign-extras.js
const SE = fs.readFileSync('public/props-ext/sign-extras.js', 'utf8');
assert.ok(/slab: \(x, z\) => rw\?\.slabAt\?\.\(x, z\) \|\| null/.test(SE), 'sign-extras passes slab');
scene.userData.railNear = { slab: (x, z) => rw?.slabAt?.(x, z) || null };
assert.ok(SHOT_SLAB > 0 && SHOT_VIEW >= 2, 'platform clearances');
const { round: Mr, PI } = Math;
const { shotSlab } = createShotChecks({ scene, heightAt });
const EYE = 1.7, H4 = [0, 90, 180, 270].map(d => d * PI / 180);

// 1)
const g = heightAt(X, Z), o = rw.slabAt(X, Z);
console.log(`[info] ms3: ground ${g.toFixed(2)} m, eye ${(g + EYE).toFixed(2)} m, platform top ${o?.[0].toFixed(2)} m, roof ${o?.[1]}`);
assert.ok(o && o[0] > g + SHOT_SLAB, 'ms3 is inside a drawn platform, its top over the ground');
for (const h of H4) assert.ok(shotSlab(X, Z, EYE, h), 'shotSlab at ms3');
console.log('[PASS] 1. ms3 stands in a drawn platform and shotSlab sees it');

// 2) the V83 ring search (other rules clear)
const moveOut = (x, z, h) => {
  const ph = { h, p: 2 * PI / 180 }, eye = EYE, fov = 60, no = () => false, yes = () => true;
  return createShotSearch({
    shotSlab, shotNear: no, shotDeck: no, shotView: no, shotRail: no, shotStruct: no,
    shotFront: no, shotTrunk: no, shotLot: no, shotBlocked: no, shotClear: yes,
  }, eye, ph, fov).slab(x, z, []);
};
for (const h of H4) {
  const f = moveOut(X, Z, h);
  assert.ok(f, `a spot found for heading ${Mr(h * 180 / PI)}`);
  const d = Math.hypot(f.x - X, f.z - Z), q = rw.slabAt(f.x, f.z);
  assert.ok(d <= 60 && !shotSlab(f.x, f.z, EYE, h) && !(q && q[0] > heightAt(f.x, f.z) + SHOT_SLAB), 'out of the platform');
  console.log(`[info] heading ${Mr(h * 180 / PI)}: moved ${d.toFixed(1)} m`);
}
console.log('[PASS] 2. the V83 move-out leaves the platform');

// 3) a covered platform from the tile, and the view part
const tile = JSON.parse(fs.readFileSync(`public/korea/rw_${Math.floor(X / 16000)}_${Math.floor(Z / 16000)}.json`, 'utf8'));
const mid = a => { const f = a[0].map(v => v / 10), n = f.length / 2; let x = 0, z = 0; for (let i = 0; i < n; i++) { x += f[i * 2]; z += f[i * 2 + 1]; } return [x / n, z / n]; };
const cp = tile.p.find(a => a[3] && rw.slabAt(...mid(a))?.[1] > 0);
assert.ok(cp, 'a covered Mokpo platform drawn');
const [cx, cz] = mid(cp);
const co = rw.slabAt(cx, cz);
assert.ok(co && co[1] > co[0] + 3, `the roof over the covered platform (${co?.[1]?.toFixed(1)})`);
for (const h of H4) assert.ok(shotSlab(cx, cz, EYE, h), 'shotSlab under the roof');
// view: the ms3 platform from outside, its nearest edge point, the eye 2 m out facing it and facing away
const P0 = tile.p.find(a => { const g0 = a[0].map(v => v / 10); let c = false; for (let i = 0, j = g0.length - 2; i < g0.length; j = i, i += 2) if ((g0[i + 1] > Z) !== (g0[j + 1] > Z) && X < (g0[j] - g0[i]) * (Z - g0[i + 1]) / (g0[j + 1] - g0[i + 1]) + g0[i]) c = !c; return c; })[0].map(v => v / 10);
let best = null;
for (let i = 0; i < P0.length; i += 2) {
  const j = (i + 2) % P0.length, ax = P0[i], az = P0[i + 1], dx = P0[j] - ax, dz = P0[j + 1] - az, L = Math.hypot(dx, dz);
  if (L < 8) continue;
  for (const t of [.3, .5, .7]) {
    const ex = ax + dx * t, ez = az + dz * t;
    for (const sgn of [1, -1]) {
      const nx = -dz / L * sgn, nz = dx / L * sgn, sx = ex + nx * 2, sz = ez + nz * 2;
      if (rw.slabAt(sx, sz) || rw.slabAt(sx + nx * 6, sz + nz * 6)) continue;
      const top = rw.slabAt(ex - nx * .5, ez - nz * .5)?.[0];
      if (top > heightAt(sx, sz) + EYE + .1) { best = { sx, sz, h: Math.atan2(-nx, nz), back: Math.atan2(nx, -nz) }; break; }
    }
    if (best) break;
  }
  if (best) break;
}
if (best) {
  assert.ok(shotSlab(best.sx, best.sz, EYE, best.h), 'facing a platform side over the eye 2 m away');
  assert.ok(!shotSlab(best.sx, best.sz, EYE, best.back), 'not when facing away');
  console.log('[info] view part checked at a platform side higher than the eye');
} else console.log('[info] no platform side over the eye at Mokpo; view part checked by ms3 only');
console.log('[PASS] 3. covered platform roof and platform sides');

// 4)
const v0 = vtx(); for (let i = 0; i < 50; i++) rw.slabAt(X + i, Z);
assert.equal(vtx(), v0, 'reading slabs changes no geometry');
console.log('[PASS] 4. sign-extras passes slab, no geometry change');

// 5) Suncheon sc3: a second railways build there
{
  const [X2, Z2] = toXZ(34.9455, 127.5042), sc2 = new THREE.Scene(), rw2 = createRailways({ THREE }, sc2, heightAt);
  const v2 = () => sc2.getObjectByName('railways')?.geometry.attributes.position.count || 0;
  for (let k = 0, same = 0, last = -1; k < 1500 && same < 30; k++) { rw2.update(X2, Z2); await sleep(5); const s = v2(); same = s && s === last ? same + 1 : 0; last = s; }
  scene.userData.railNear = { slab: (x, z) => rw2.slabAt(x, z) || null };
  const g2 = heightAt(X2, Z2), o2 = rw2.slabAt(X2, Z2);
  let ahead = Infinity; for (let d = 0.5; d <= 10; d += 0.5) { const q = rw2.slabAt(X2 + d, Z2); if (q && q[1] > 0) { ahead = d; break; } }
  console.log(`[info] Suncheon sc3: ground ${g2.toFixed(2)} m, platform under the spot ${o2 ? o2[0].toFixed(2) : 'none'}; a covered platform ${ahead} m east`);
  assert.ok(rw2.trackNear(X2, Z2, 3), 'sc3 on the track bed (V75 shotRail)');
  assert.ok(ahead <= 8 && rw2.slabAt(X2 + ahead, Z2)[0] > g2 + EYE, 'a covered platform within 8 m east, its top over the eye (the grey wall at 90 degrees)');
  assert.ok(shotSlab(X2, Z2, EYE, PI / 2), 'shotSlab facing it');
  for (const h of H4) {
    if (!shotSlab(X2, Z2, EYE, h)) { console.log(`[info] sc3 heading ${Mr(h * 180 / PI)}: clear of platforms`); continue; }
    const f = moveOut(X2, Z2, h);
    assert.ok(f && Math.hypot(f.x - X2, f.z - Z2) <= 60 && !shotSlab(f.x, f.z, EYE, h), 'sc3 moved out');
    console.log(`[info] sc3 heading ${Mr(h * 180 / PI)}: moved ${Math.hypot(f.x - X2, f.z - Z2).toFixed(1)} m`);
  }
  console.log('[PASS] 5. Suncheon sc3 leaves the platforms');
}
console.log('=== SHOT RAIL SLAB TESTS PASSED ===');
process.exit(0);
