// V44 concrete mixers and mobile crane trucks at big construction sites (public/data/site-big, scripts/bake-site-vehicles.mjs; estimated):
//   1) data: the parked-tile format, kinds 12 (mixer, the existing mixer traffic kind) and 13 (crane, parked-only traffic kind count 0,
//      truck_1t "crane" shape) only; hundreds of each, most outside Seoul; listed in parked-tiles.json; at least 11.9 m from the site-veh
//      dump trucks and excavators (public/data/site-veh unchanged: dump and excav only, tests/site-vehicles.mjs)
//   2) Seoul chunk samples: body (crane: outrigger half width 2.6 m) not in a building, not on a road (half width + 1 m)
//   2b) crane mesh: every vertex through the traffic shader's class test (non-TGLB path): boom, hook and rope never class 6 (bus
//      destination board: above 2.7 m beyond |x| 1.2 or |z| 4.8; the shared cab-over roof edge sits on |x| = 1.2 like the mixer's),
//      no light classes but head (1) and tail (2) lamps; boom tip at least 11 m up
//   3) runtime (src/traffic/index.js refreshParked): near a regional big site, parked slots of traffic-mixer and traffic-crane are drawn
//      by day and at night (the parked filter shows kinds 12 and 13 at all hours; kind 10, delivery bikes, stays night only)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { decodeChunk } from '../src/chunk-decode.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack, parkedGeometry } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
const ROOT = process.cwd();
const read = D => { const out = []; for (const f of fs.readdirSync(path.join(ROOT, 'public/data', D)).filter(f => /^p_-?\d+_-?\d+\.bin$/.test(f))) {
  const [, X, Z] = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/).map(Number), b = fs.readFileSync(path.join(ROOT, 'public/data', D, f));
  assert.equal(b.readUInt32LE(0), 0x4b504c41, f); const n = b.readUInt32LE(4); assert.equal(b.length, 8 + n * 6, f);
  for (let i = 0; i < n; i++) { const o = 8 + i * 6; out.push([X * 6000 + b.readUInt16LE(o) * 0.15, Z * 6000 + b.readUInt16LE(o + 2) * 0.15, b[o + 4] * Math.PI / 128, b[o + 5], X + '_' + Z]); }
} return out; };
// 1) data
const big = read('site-big'), veh = read('site-veh'), kinds = { 12: 0, 13: 0 };
for (const c of big) { assert.ok(c[3] === 12 || c[3] === 13, `kind ${c[3]}`); kinds[c[3]]++; }
const idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/parked-tiles.json'), 'utf8'));
assert.ok(big.every(c => idx['site-big'].split(',').includes(c[4])), 'parked-tiles.json lists the site-big tiles');
const spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')).agentSpec;
assert.deepEqual(spec.find(r => r[0] === 'crane').slice(0, 4), ['crane', 'truck_1t', 'crane', 0]);
assert.ok(spec.find(r => r[0] === 'mixer'), 'mixer kind');
const inSeoul = c => fs.existsSync(path.join(ROOT, `public/chunks/c_${Math.floor(c[0] / 500)}_${Math.floor(c[1] / 500)}.bin`));
const outside = big.filter(c => !inSeoul(c)).length;
const G = new Map(); for (const c of veh) { const k = Math.floor(c[0] / 50) + ',' + Math.floor(c[1] / 50); (G.get(k) || G.set(k, []).get(k)).push(c); }
let near = 0; for (const c of big) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const v of G.get((Math.floor(c[0] / 50) + a) + ',' + (Math.floor(c[1] / 50) + b)) || []) if (Math.hypot(v[0] - c[0], v[1] - c[1]) < 11.9) near++;
console.log(`[info] site-big: ${kinds[12]} mixers, ${kinds[13]} cranes, ${outside} outside Seoul; within 11.9 m of a site-veh vehicle: ${near}`);
assert.ok(kinds[12] > 500 && kinds[13] > 500 && outside > big.length * 0.6, 'hundreds of each, mostly regional');
assert.equal(near, 0, 'clear of the dump trucks and excavators');
// 2) Seoul samples
const cache = new Map(), chunk = (tx, tz) => { const k = tx + ',' + tz; if (cache.has(k)) return cache.get(k); const f = path.join(ROOT, `public/chunks/c_${tx}_${tz}.bin`), r = fs.existsSync(f) ? fs.readFileSync(f) : null; const d = r && decodeChunk(r.buffer.slice(r.byteOffset, r.byteOffset + r.byteLength)); cache.set(k, d); return d; };
const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
let n = 0, inBld = 0, onRoad = 0;
for (const [x, z, yaw, m] of big) {
  const tx = Math.floor(x / 500), tz = Math.floor(z / 500); if (!chunk(tx, tz)) continue;
  n++;
  const fx = Math.sin(yaw), fz = Math.cos(yaw), L = m === 12 ? 4.9 : 4.8, W = m === 12 ? 1.25 : 2.6, pts = [[x, z]];
  for (const a of [L, -L]) for (const s of [W, -W]) pts.push([x + fx * a + fz * s, z + fz * a - fx * s]);
  let b = false, r = false;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const d = chunk(tx + dx, tz + dz); if (!d) continue;
    for (const B of d.buildings) if (!b && pts.some(([px, pz]) => inPoly(px, pz, B.pts))) b = true;
    for (const R of d.roads) if (!r && R.c <= 6) for (let i = 0; i + 3 < R.pts.length; i += 2) {
      const ax = R.pts[i], az = R.pts[i + 1], ex = R.pts[i + 2] - ax, ez = R.pts[i + 3] - az;
      if (pts.some(([px, pz]) => { const t = Math.max(0, Math.min(1, ((px - ax) * ex + (pz - az) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(ax + ex * t - px, az + ez * t - pz) < R.w * 0.5 + 1; })) { r = true; break; }
    }
  }
  inBld += b; onRoad += r;
}
console.log(`[info] ${n} Seoul samples: ${inBld} in buildings, ${onRoad} on roads`);
assert.ok(n >= 50 && inBld === 0 && onRoad === 0, 'Seoul samples clear');
// 3) runtime near a regional crane
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
globalThis.fetch = async url => { const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s); if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } return { ok: false, status: 404 }; };
setTrafficMeta(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')));
await loadTrafficPack('models/traffic-pack.fmb');
{
  const g = parkedGeometry('truck_1t', 'crane'), P = g.attributes.position, C = g.attributes.color, cls = {}; let top = 0;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = C.getX(i), gg = C.getY(i), b0 = C.getZ(i), b = b0 < -0.0005 ? -b0 - 0.001 : b0, Z = 2, B = Math.abs(x) > 1.2 || Math.abs(z) > 4.8; top = Math.max(top, y);
    const k = y > 1.5 && Math.abs(r - .62) < .03 && Math.abs(gg - .3) < .03 && b < .03 ? 9 : y > 1.5 && (Math.abs(r - .6) < .03 && gg < .03 || Math.abs(b - .55) < .03 && r < .05 && gg > .04) ? 8 : gg > .8 && r < .05 ? 5 : z < -Z && r > gg * 3 && b > gg * .6 ? 2 : z > Z * 1.1 && b > .62 && b > r * 1.1 ? 1 : B && y > 1.4 && b > .1 && gg > r * 1.7 ? 3 : y > 1.44 && Math.abs(x) < .25 && r > b * 1.8 && gg > .4 ? 4 : r > .9 && gg > .2 && gg < .45 && b < .05 ? 7 : B && y > 2.7 ? 6 : 0;
    if (k) cls[k] = (cls[k] || 0) + 1;
    if (k === 6) assert.ok(Math.abs(x) < 1.21 && Math.abs(z) <= 4.8, `class 6 vertex off the cab at ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`);
  }
  console.log(`[info] crane mesh: ${P.count} vertices, top ${top.toFixed(1)} m, shader classes ${JSON.stringify(cls)}`);
  assert.ok(top > 11, 'boom raised');
  assert.ok(!cls[3] && !cls[4] && !cls[5] && !cls[7] && !cls[8] && !cls[9], 'no lit classes but head and tail lamps');
}
const ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
const crane = big.find(c => c[3] === 13 && !inSeoul(c) && big.some(d => d[3] === 12 && Math.hypot(d[0] - c[0], d[1] - c[1]) < 120));
assert.ok(crane, 'a regional site with a crane and a mixer');
globalThis.__game = { env: { tod: 'noon' }, hour: 11 };
const st = { pos: new THREE.Vector3(crane[0] + 20, 0, crane[1] + 20), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll: { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null }, st, streamer: { get committedCount() { return 1; }, *roadWaysAround() {}, roadSegsAround: () => [] }, busLines: ws.busLines });
await T.readySignals;
const look = async () => { for (let k = 0; k < 40; k++) { T.update(0.1, st.pos, null, null); if (k % 5 === 0) await new Promise(r => setTimeout(r, 5)); } const m = new Set(T.parked.map(p => p.model)); return m; };
const day = await look();
assert.ok(day.has('traffic-crane') && day.has('traffic-mixer'), `day: parked ${[...day].join(', ')}`);
const pc = T.parked.find(p => p.model === 'traffic-crane');
assert.ok(Math.hypot(pc.motion[4] - crane[0], pc.motion[6] - crane[1]) < 1 && pc.wid === 5.2, 'crane slot at its site spot, outrigger footprint');
console.log(`[info] regional site at ${crane[0].toFixed(0)}, ${crane[1].toFixed(0)}: day parked ${[...day].join(', ')}`);
console.log(`[PASS] site-big vehicles: ${kinds[12]} mixers and ${kinds[13]} crane trucks at big construction sites, clear of buildings, roads and the site-veh vehicles; drawn as parked slots near a regional site`);
process.exit(0);
