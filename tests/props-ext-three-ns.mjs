// [BLDG-A] gpu-a shots-1214-u section 0: no regional station hall was drawn in the game. public/props-ext modules get the THREE of
// src/three-ns.js (sign-extras deps from src/props/guide-signs.js), and station-halls.js called THREE.ShapeUtils, which three-ns.js
// does not export; update() had already moved its cell key, so it never tried again.
//  1. every THREE.X used in public/props-ext/*.js (comment lines left out) is exported by src/three-ns.js
//  2. station-halls triangulate(): every hall footprint in station-halls.json gives n - 2 triangles covering its area (the same area as
//     three's ShapeUtils), with the ring's winding; buildHalls with the three-ns THREE builds every hall
//  3. createStationHalls with the three-ns THREE: the hall mesh appears; a build that throws is tried again after RETRY_MS at the same
//     spot and then draws
// Run: node tests/props-ext-three-ns.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as FULL from 'three';
import * as NS from '../src/three-ns.js';

// 1)
{
  const dir = 'public/props-ext', miss = [];
  let n = 0;
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) {
    const s = fs.readFileSync(`${dir}/${f}`, 'utf8').replace(/^\s*\/\/.*$/gm, '');
    for (const m of s.matchAll(/\bTHREE\.([A-Za-z_]\w*)/g)) { n++; if (!(m[1] in NS)) miss.push(`${f}: THREE.${m[1]}`); }
  }
  console.log(`[info] ${n} THREE.X uses in ${dir}`);
  assert.deepEqual([...new Set(miss)], [], 'THREE.X used by props-ext modules but not exported by src/three-ns.js');
  console.log('[PASS] 1. every THREE.X in public/props-ext is in src/three-ns.js');
}
const SH = await import('../public/props-ext/station-halls.js');
const J = JSON.parse(fs.readFileSync('public/props-ext/station-halls.json', 'utf8'));
// 2)
{
  const area = F => { let s = 0; for (let i = 0, n = F.length / 2, j = n - 1; i < n; j = i++) s += F[2 * j] * F[2 * i + 1] - F[2 * i] * F[2 * j + 1]; return s / 2; };
  const triA = (F, [a, b, c]) => ((F[2 * b] - F[2 * a]) * (F[2 * c + 1] - F[2 * a + 1]) - (F[2 * b + 1] - F[2 * a + 1]) * (F[2 * c] - F[2 * a])) / 2;
  for (const r of J.s) {
    const F = r[3], n = F.length / 2, T = SH.triangulate(F), A = area(F);
    const shp = []; for (let i = 0; i < n; i++) shp.push(new FULL.Vector2(F[2 * i], F[2 * i + 1]));
    const ref = FULL.ShapeUtils.triangulateShape(shp, []).reduce((s, t) => s + triA(F, t), 0);
    assert.equal(T.length, n - 2, `${r[0]}: n - 2 triangles`);
    assert.ok(T.every(t => triA(F, t) * Math.sign(A) >= 0), `${r[0]}: ring winding`);
    const got = T.reduce((s, t) => s + triA(F, t), 0);
    assert.ok(Math.abs(got - A) < Math.abs(A) * 1e-6 + 0.01 && Math.abs(got - ref) < Math.abs(A) * 1e-6 + 0.01, `${r[0]}: area ${got.toFixed(1)} against ${A.toFixed(1)} (three ${ref.toFixed(1)})`);
    const b = SH.buildHalls(NS, [r], r[1], r[2], () => 40);
    assert.ok(b.I.length > 0 && b.P.every(Number.isFinite), `${r[0]}: built with the three-ns THREE`);
  }
  console.log(`[PASS] 2. ${J.s.length} footprints triangulated (areas as three's ShapeUtils) and built with the three-ns THREE`);
}
// 3)
{
  globalThis.window = globalThis;
  const ex = [], r = J.s.find(r => r[8] < SH.COV_MK) || J.s[0], pos = { x: r[1], z: r[2] };
  globalThis.__game = { st: { pos }, streamer: { collider: { extra: ex, addExtra(l) { ex.push(...l); } } } };
  const f0 = globalThis.fetch; globalThis.fetch = async u => ({ ok: true, json: async () => (String(u).includes('world-static') ? {} : J) });
  let now = 0; const p0 = globalThis.performance.now; globalThis.performance.now = () => now;
  let fail = 1; const warn = console.warn; console.warn = () => {};
  const scene = new NS.Scene(), sh = SH.createStationHalls({ THREE: NS }, scene, () => { if (fail) throw new Error('first build fails'); return 40; });
  const wait = async f => { for (let k = 0; k < 40 && !f(); k++) await new Promise(res => setTimeout(res, 100)); };
  await new Promise(res => setTimeout(res, 1200));
  assert.ok(!scene.getObjectByName('station-halls'), 'nothing while the build fails');
  fail = 0; await new Promise(res => setTimeout(res, 1200));
  assert.ok(!scene.getObjectByName('station-halls'), 'not before RETRY_MS');
  now += SH.RETRY_MS + 1; await wait(() => scene.getObjectByName('station-halls'));
  assert.ok(scene.getObjectByName('station-halls') && ex.length >= 1, 'drawn at the same spot once the build works');
  console.log(`[info] ${r[0]}: drawn after a failed build, ${ex.length} colliders`);
  sh.dispose(); console.warn = warn; globalThis.fetch = f0; globalThis.performance.now = p0;
  console.log('[PASS] 3. createStationHalls with the three-ns THREE draws, and retries a failed build');
}
console.log('=== PROPS-EXT THREE-NS TESTS PASSED ===');
process.exit(0);
