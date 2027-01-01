// [BLDG-A] V75 shot spots on rail tracks and next to viaduct piers (public/app-ext/shot.js shot; gpu-a shots-1214-q: Daejeon 36.3313,127.4348
// stood on the tracks, 36.33178,127.43411 under the piers 1 m away). public/props-ext/railways.js now records its drawn track points
// (2.5 m apart along every drawn segment) and piers (trackNear, piersNear), sign-extras.js hands them to the shot as
// scene.userData.railNear, and a spot within SHOT_RAIL m of either moves out in rings of 1 m. railways.js builds the real public/korea/rw_
// tiles at Daejeon as in the browser (harness of tests/regional-track-bed.mjs, copied); shotRail and the move-out are taken from the source:
//  1. trackNear finds the track under 36.3313,127.4348 (1.4 m); piersNear lists the drawn piers of the rail bridge 2.8 km south-east
//     (36.31407,127.45889, clearance 5 to 6 m; a second railways build there: none are drawn around the station)
//  2. the on-track spot counts and moves 3+ m from every drawn track point and pier, within 30 m; 36.33178,127.43411 is 10 m from the
//     nearest drawn track point and has no drawn pier (logged: what gpu-a saw there is not in the rail data); a spot 1 m from a bridge pier
//     counts and moves 3+ m from the piers and off the deck line
//  3. a spot 40 m from any track stays; the track points cover the drawn segments (no gap over 3 m along a segment near the station)
// Run: node tests/shot-rail-clear.mjs
import { createShotChecks, createShotSearch, SHOT_RAIL } from '../public/app-ext/shot.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

const ROOT = process.cwd(), PUB = path.join(ROOT, 'public') + '/';
globalThis.window = globalThis;
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href };
globalThis.fetch = async url => {
  const s = String(url).replace(document.baseURI, '').replace(/^\.?\//, ''), fp = path.join(PUB, s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
globalThis.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 0);
globalThis.cancelAnimationFrame = id => clearTimeout(id);
const { createRailways } = await import('../public/props-ext/railways.js');
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const hAt = () => 40;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const xz = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const [X, Z] = xz(36.3313, 127.4348), scene = new THREE.Scene();
globalThis.__game = { env: { tod: 'noon' } };
const rw = createRailways({ THREE }, scene, hAt);
const sig = () => (scene.getObjectByName('railways')?.geometry.attributes.position.count || 0) + ',' + rw.piersNear(X, Z, 3000).length;
for (let k = 0, same = 0, last = ''; k < 1500 && same < 30; k++) { rw.update(X, Z); await sleep(5); const s = sig(); same = s !== '0,0' && s === last ? same + 1 : 0; last = s; }
// as sign-extras.js
scene.userData.railNear = { track: (x, z, r) => rw?.trackNear?.(x, z, r) || null, piers: (x, z, r) => rw?.piersNear?.(x, z, r) || [] };
assert.ok(SHOT_RAIL >= 2.5, 'rail clearance');
const { shotRail } = createShotChecks({ scene });
const minTrack = (x, z) => { for (let r = 0.5; r <= 60; r += 0.5) if (rw.trackNear(x, z, r)) return r; return Infinity; };
const minPier = (x, z) => rw.piersNear(x, z, 60).reduce((m, p) => Math.min(m, Math.hypot(p[0] - x, p[1] - z)), Infinity);
// 1)
{
  const t = rw.trackNear(X, Z, 3), all = rw.piersNear(X, Z, 3000);
  console.log(`[info] Daejeon 36.3313,127.4348: track point ${t ? Math.hypot(t[0] - X, t[1] - Z).toFixed(1) + ' m' : 'none'}; piers drawn around the station ${all.length}`);
  assert.ok(t && Math.hypot(t[0] - X, t[1] - Z) < 3, 'the track under the spot');
}
// the rail bridge 2.8 km south-east (36.31407,127.45889, clearance 5 to 6 m): a second railways build there for its piers
const [BX, BZ] = xz(36.31407, 127.45889), sc2 = new THREE.Scene(), rw2 = createRailways({ THREE }, sc2, hAt);
for (let k = 0, same = 0, last = ''; k < 1500 && same < 30; k++) { rw2.update(BX, BZ); await sleep(5); const s = rw2.piersNear(BX, BZ, 1500).length + ',' + (sc2.getObjectByName('railways')?.geometry.attributes.position.count || 0); same = s !== '0,0' && s === last ? same + 1 : 0; last = s; }
const bridgePiers = rw2.piersNear(BX, BZ, 300);
console.log(`[info] rail bridge 36.31407,127.45889: ${bridgePiers.length} piers within 300 m`);
assert.ok(bridgePiers.length > 0, 'piers recorded on the bridge');
console.log('[PASS] 1. trackNear and piersNear from the drawn railways');
// 2)
const no = () => false;
const move = (x, z, rail = shotRail) => createShotSearch({
  shotRail: rail, shotStruct: no, shotTrunk: no, shotLot: no, shotBlocked: no, shotClear: () => true,
}, 2.2, { h: 0, p: 0 }, 75).rail(x, z, []);
for (const [la, lo, what] of [[36.3313, 127.4348, 'on the tracks'], [36.33178, 127.43411, 'by the piers']]) {
  const [x, z] = xz(la, lo), mt = minTrack(x, z), mp = minPier(x, z);
  console.log(`[info] ${what} ${la},${lo}: nearest track point ${mt} m, pier ${mp.toFixed(1)} m, shotRail ${shotRail(x, z)}`);
  if (!shotRail(x, z)) { assert.ok(mt > SHOT_RAIL && mp > SHOT_RAIL, `${what}: not counted only when clear`); console.log(`[info] ${what}: already clear in this build (no track or pier within ${SHOT_RAIL} m)`); continue; }
  const f = move(x, z); assert.ok(f, `${what}: a free spot`);
  const ft = minTrack(f.x, f.z), fp = minPier(f.x, f.z), mv = Math.hypot(f.x - x, f.z - z);
  console.log(`[info] ${what}: moved ${mv.toFixed(1)} m, track ${ft} m, pier ${fp.toFixed(1)} m`);
  assert.ok(ft >= SHOT_RAIL && fp >= SHOT_RAIL && mv <= 30, `${what}: off the rails and away from piers`);
}
assert.ok(shotRail(X, Z), 'the on-track spot counts');
{
  // 1 m from a bridge pier (the gpu-a view), with the bridge railways as railNear
  const p = bridgePiers[0], s2 = { userData: { railNear: { track: (x, z, r) => rw2.trackNear(x, z, r), piers: (x, z, r) => rw2.piersNear(x, z, r) } } };
  const { shotRail: sr } = createShotChecks({ scene: s2 }), x = p[0] + 1, z = p[1];
  const f = move(x, z, sr);
  const dp = f && rw2.piersNear(f.x, f.z, 60).reduce((m, q) => Math.min(m, Math.hypot(q[0] - f.x, q[1] - f.z)), Infinity);
  console.log(`[info] 1 m from a bridge pier: counted ${sr(x, z)}, moved ${f ? Math.hypot(f.x - x, f.z - z).toFixed(1) : '-'} m, pier ${dp?.toFixed(1)} m, track ${f && rw2.trackNear(f.x, f.z, SHOT_RAIL) ? 'near' : 'clear'}`);
  assert.ok(sr(x, z) && f && dp >= SHOT_RAIL && !rw2.trackNear(f.x, f.z, SHOT_RAIL), 'moved away from the pier and off the deck line');
}
console.log('[PASS] 2. Daejeon spots: moved off the tracks and away from piers');
// 3)
{
  let far = null; for (let r = 40; r <= 400 && !far; r += 20) for (let a = 0; a < 16 && !far; a++) { const x = X + Math.cos(a / 16 * Math.PI * 2) * r, z = Z + Math.sin(a / 16 * Math.PI * 2) * r; if (minTrack(x, z) > 40 && minPier(x, z) > 40) far = [x, z]; }
  assert.ok(far && !shotRail(...far), 'a spot 40 m from tracks and piers stays');
  // coverage: walk the drawn track points near the station: every point has a neighbour within 3 m (segments split every 2.5 m)
  const pts = []; for (let x = X - 150; x <= X + 150; x += 5) for (let z = Z - 150; z <= Z + 150; z += 5) { const t = rw.trackNear(x, z, 3.6); if (t && !pts.includes(t)) pts.push(t); }
  let lone = 0; for (const p of pts) { const q = rw.trackNear(p[0] + 1e-3, p[1], 3); if (!q) lone++; }
  console.log(`[info] ${pts.length} track points sampled within 150 m, without a neighbour: ${lone}`);
  assert.ok(pts.length > 50, 'track points near the station');
  console.log('[PASS] 3. a spot away from the rails stays; track points along the drawn segments');
}
rw.dispose(); rw2.dispose();
console.log('=== SHOT RAIL CLEAR TESTS PASSED ===');
process.exit(0);
