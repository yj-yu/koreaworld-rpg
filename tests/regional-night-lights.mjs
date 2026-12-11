// V29 night lights audit for AI traffic kinds (src/traffic/index.js, public/data/traffic-meta.json veh shader, public/models/traffic-pack.fmb).
//   The vehicle shader picks lamp vertices by colour and body position (veh[1] k: 1 head, 2 tail, 8 beacon); the test runs the same test in JS
//   on every kind's drawn (low) mesh with that mesh's uZ cut, after checking the shader text is the one ported here.
//   1. every moving kind (count > 0, not bus geometry) has head lamps (k 1) at the front and tail lamps (k 2) at the back, at least 8 vertices
//      each on both sides of the centre line, and lamp vertices stay a small share of the mesh (no lit body panels)
//   2. regional emergency kinds (ambulance, firetruck) have roof beacons (k 8) on both sides, the firetruck uses the fire engine model (8.6 m)
//   3. kinds of 4.6 m and longer keep the old 2 m cut (uZ 0); GLB material keeps 0.6
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager, setFleetSpecs } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const ROOT = process.cwd(), ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const pub = p => path.join(ROOT, 'public', String(p).replace(/^\.?\//, ''));
globalThis.fetch = async url => { const fp = pub(url); if (!String(url).includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b) }; } return { ok: false, status: 404 }; };
const TM = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')), ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
// the shader classifier this test ports (veh[1]); a change there must be ported below
const K = 'float k=p.y>1.5&&abs(c.r-.62)<.03&&abs(c.g-.3)<.03&&c.b<.03?9.:p.y>1.5&&(abs(c.r-.6)<.03&&c.g<.03||abs(c.b-.55)<.03&&c.r<.05&&c.g>.04)?8.:c.g>.8&&c.r<.05?5.:p.z<-Z&&c.r>c.g*3.&&c.b>c.g*.6?2.:p.z>Z*1.1&&c.b>.62&&c.b>c.r*1.1?1.:';
assert.ok(TM.veh[1].includes(K), 'veh[1] lamp classifier is the ported one');
assert.ok(TM.veh[1].includes('#ifdef TGLB\n#define Z .6\n#else\n#define Z (uZ>0.?uZ:2.)\n#endif'), 'veh[1] Z cut per mesh (uZ), GLB 0.6');
assert.ok(TM.veh[0].includes('uniform float uZ;'), 'veh[0] declares uZ');
const A = Math.abs, cls = (px, py, pz, r, g, b, Z) => {
  if (b < -0.0005) b = -b - 0.001;
  return py > 1.5 && A(r - .62) < .03 && A(g - .3) < .03 && b < .03 ? 9 : py > 1.5 && (A(r - .6) < .03 && g < .03 || A(b - .55) < .03 && r < .05 && g > .04) ? 8 : g > .8 && r < .05 ? 5 : pz < -Z && r > g * 3 && b > g * .6 ? 2 : pz > Z * 1.1 && b > .62 && b > r * 1.1 ? 1 : 0;
};
setFleetSpecs(ws.fleetSpecs); setTrafficMeta(TM); await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'night' } };
const scene = new THREE.Scene(), st = { pos: new THREE.Vector3(0, 0, 0), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const strm = { committedCount: 0, *roadWaysAround() {}, roadSegsAround: () => [] };
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll: { hasRoad: () => false, roadAt: () => -1e9, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null }, st, streamer: strm, busLines: ws.busLines });
const meshes = new Map(); scene.traverse(o => { if (o.isInstancedMesh && /^traffic-.+-lo$/.test(o.name)) meshes.set(o.name.slice(8, -3), o); });
const rows = [];
for (const [k, model, fin, cnt, isBus] of TM.agentSpec) {
  const im = meshes.get(k); assert.ok(im, `mesh for ${k}`);
  const g = im.geometry, P = g.attributes.position, C = g.attributes.color, uZ = im.material.uZ, Z = uZ > 0 ? uZ : 2, n = [0, 0, 0], side = [[0, 0], [0, 0], [0, 0]];
  let zM = 0, lampZ = [[9, -9], [9, -9]];
  for (let i = 0; i < P.count; i++) zM = Math.max(zM, A(P.getZ(i)));
  if (zM >= 2.3) assert.equal(uZ, 0, `${k}: long vehicles keep the 2 m cut`); else assert.ok(Math.abs(uZ - (zM - 0.3)) < 1e-6, `${k}: uZ = half length - 0.3`);
  for (let i = 0; i < P.count; i++) {
    const c = cls(P.getX(i), P.getY(i), P.getZ(i), C.getX(i), C.getY(i), C.getZ(i), Z), j = c === 1 ? 0 : c === 2 ? 1 : c === 8 ? 2 : -1;
    if (j < 0) continue; n[j]++; side[j][P.getX(i) < 0 ? 0 : 1]++;
    if (j < 2) { lampZ[j][0] = Math.min(lampZ[j][0], P.getZ(i)); lampZ[j][1] = Math.max(lampZ[j][1], P.getZ(i)); }
  }
  rows.push(`${k} ${isBus ? "bus geometry" : model + ":" + fin} uZ ${uZ.toFixed(2)} head ${n[0]} tail ${n[1]} beacon ${n[2]}`);
  if (isBus || !cnt) continue;
  assert.ok(side[0][0] >= 4 && side[0][1] >= 4 && n[0] >= 8, `${k}: head lamps both sides (${n[0]})`);
  assert.ok(side[1][0] >= 4 && side[1][1] >= 4 && n[1] >= 8, `${k}: tail lamps both sides (${n[1]})`);
  assert.ok(lampZ[0][0] > zM * 0.6 && lampZ[1][1] < -zM * 0.6, `${k}: head lamps at the front, tail lamps at the back`);
  assert.ok(n[0] + n[1] < P.count * 0.1, `${k}: lamps ${n[0] + n[1]} of ${P.count} vertices (no lit body)`);
  if (k === 'ambulance' || k === 'firetruck') assert.ok(side[2][0] >= 8 && side[2][1] >= 8, `${k}: roof beacons both sides (${n[2]})`);
}
const fire = TM.agentSpec.find(r => r[0] === 'firetruck'), fs8 = ws.fleetSpecs.find(r => r[0] === 'firetruck');
assert.deepEqual([fire[1], fire[2]], ['firetruck', 'tr'], 'firetruck kind uses the fire engine model'); assert.equal(fs8[2], 8.6);
T.dispose();
for (const r of rows) console.log('[info]', r);
console.log(`[PASS] night lights: ${rows.length} traffic kinds audited; every moving kind has front head and rear tail lamps (small vehicles by length cut), ambulance and fire engine beacons light`);
process.exit(0);
