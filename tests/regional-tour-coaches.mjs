// V32 tour coaches parked at big regional sights (scripts/bake-tour-coaches.mjs, public/data/tour-veh kind 11 'coach'; src/traffic/index.js
//   refreshParked, day only; traffic-coach mesh with the generic two-tone coach liveries). Lot positions are estimated.
//   1. data: Bulguksa, Haeundae, Jeonju Hanok Village, Andong Hahoe: 4+ coaches within 350 m of the estimated lot point, side by side
//      (one heading, 3.8 m apart), not in a building and clear of carriageways (half width + 0.3 m); none in Seoul chunks; taxis and
//      delivery bikes of rest-veh unchanged in number (622, 169: 166 until the food places moved with the bus stops of PR 1510)
//   2. runtime at Bulguksa: by day the coach parked slots are drawn at the baked places (12.4 x 2.5 m collision entries, livery-packed
//      instance colours), at night none
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager, setFleetSpecs } from '../src/traffic/index.js';
import { inPoly, segD, cellOf } from '../scripts/lib/korea-cells.mjs';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const xz = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const T = 6000, q = T / 4e4, read = D => { const rows = []; for (const f of fs.readdirSync(path.join('public/data', D))) {
  const m = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/); if (!m) continue; const b = fs.readFileSync(path.join('public/data', D, f)); assert.equal(b.readUInt32LE(0), 0x4b504c41); assert.equal(b.length, 8 + b.readUInt32LE(4) * 6);
  for (let i = 0, n = b.readUInt32LE(4); i < n; i++) { const o = 8 + i * 6; rows.push({ x: +m[1] * T + b.readUInt16LE(o) * q, z: +m[2] * T + b.readUInt16LE(o + 2) * q, yaw: b[o + 4] * Math.PI / 128, k: b[o + 5] }); }
} return rows; };
const rest = read('rest-veh'), coaches = read('tour-veh');
assert.equal(rest.filter(r => r.k === 9).length, 633, 'rank taxis unchanged'); assert.equal(rest.filter(r => r.k === 10).length, 181, 'delivery bikes unchanged');
assert.ok(coaches.every(c => c.k === 11), 'tour-veh holds coaches (kind 11) only');
const idx = JSON.parse(fs.readFileSync('public/data/parked-tiles.json', 'utf8'));
assert.deepEqual(idx['tour-veh'].split(',').sort(), fs.readdirSync('public/data/tour-veh').map(f => f.slice(2, -4)).sort(), 'parked-tiles.json lists the tour-veh tiles');
for (const c of coaches) assert.ok(!manifest.chunks[Math.floor(c.x / 500) + ',' + Math.floor(c.z / 500)], 'no coach in a Seoul chunk');
// site points: centres of the OSM parking lots the bake uses (V33b; V32 used rough points beside them)
const SITES = [['Bulguksa', 35.78646, 129.32880], ['Haeundae', 35.15810, 129.15535], ['Jeonju Hanok Village', 35.81890, 127.15381], ['Andong Hahoe', 36.54127, 128.51973]];
for (const [n, la, lo] of SITES) {
  const [x, z] = xz(la, lo), L = coaches.filter(c => Math.hypot(c.x - x, c.z - z) < 350);
  assert.ok(L.length >= 4, `${n}: ${L.length} coaches`);
  assert.ok(L.every(c => Math.abs(Math.sin(c.yaw - L[0].yaw)) < 0.05), `${n}: one heading`);
  const s = L.map(c => (c.x - L[0].x) * Math.cos(L[0].yaw) - (c.z - L[0].z) * Math.sin(L[0].yaw)).sort((a, b) => a - b);
  for (let i = 1; i < s.length; i++) assert.ok(Math.abs(s[i] - s[i - 1] - 3.8) < 0.3, `${n}: side by side 3.8 m (${(s[i] - s[i - 1]).toFixed(2)})`);
  for (const c of L) {
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), P = [[c.x, c.z]]; for (const a of [6.2, 0, -6.2]) for (const w of [1.25, -1.25]) P.push([c.x + fx * a + fz * w, c.z + fz * a - fx * w]);
    const cell = cellOf(Math.floor(c.x / 500), Math.floor(c.z / 500));
    assert.ok(!cell.b.some(B => P.some(([px, pz]) => inPoly(px, pz, B))), `${n}: coach not in a building`);
    assert.ok(!cell.r.some(([hw, R, rc]) => rc <= 5 && P.some(([px, pz]) => { for (let i = 0; i + 3 < R.length; i += 2) if (segD(px, pz, R[i], R[i + 1], R[i + 2], R[i + 3]) < hw + 0.3) return true; return false; })), `${n}: coach clear of carriageways`);
  }
  console.log(`[info] ${n}: ${L.length} coaches side by side`);
}
// 2. runtime
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
globalThis.fetch = async url => { const fp = path.join(ROOT, 'public', String(url).replace(/^\.?\//, '')); if (!String(url).includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b) }; } return { ok: false, status: 404 }; };
const TM = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')), ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
setFleetSpecs(ws.fleetSpecs); setTrafficMeta(TM); await loadTrafficPack('models/traffic-pack.fmb');
const [bx, bz] = xz(35.78646, 129.32880), near = coaches.filter(c => Math.hypot(c.x - bx, c.z - bz) < 350), cx = near.reduce((a, c) => a + c.x, 0) / near.length, cz = near.reduce((a, c) => a + c.z, 0) / near.length;
async function run(tod) {
  globalThis.__game = { env: { tod } };
  const scene = new THREE.Scene(), st = { pos: new THREE.Vector3(cx + 30, 0, cz), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  const Tm = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll: { hasRoad: () => false, roadAt: () => -1e9, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null }, st, streamer: { committedCount: 0, *roadWaysAround() {}, roadSegsAround: () => [] }, busLines: ws.busLines });
  Tm.onTeleport(st.pos);
  for (let f = 0; f < 60; f++) { Tm.update(0.1, st.pos, null, null); await new Promise(r => setTimeout(r, 5)); }
  const im = scene.getObjectByName('traffic-coach'), M = new THREE.Matrix4(), v = new THREE.Vector3(), c = new THREE.Color(), got = [];
  for (let i = im.pk0; i < im.pk0 + 10; i++) { im.getMatrixAt(i, M); v.setFromMatrixPosition(M); if (v.y > -9000) { im.getColorAt(i, c); got.push({ x: v.x, z: v.z, liv: c.r > 1.5 }); } }
  Tm.dispose(); return got;
}
const D = await run('noon'), N = await run('night');
console.log(`[info] Bulguksa runtime: ${D.length} coaches drawn by day, ${N.length} at night`);
assert.ok(D.length >= 4 && D.length === Math.min(10, near.length), 'coaches drawn by day');
assert.ok(D.every(g => near.some(c => Math.hypot(c.x - g.x, c.z - g.z) < 0.05)), 'at the baked places');
assert.ok(D.every(g => g.liv), 'generic two-tone livery (packed instance colour)');
assert.equal(N.length, 0, 'none at night');
console.log(`[PASS] tour coaches: ${coaches.length} coaches in the lots of Bulguksa, Haeundae, Jeonju Hanok Village and Andong Hahoe, side by side, clear of buildings and roads; drawn by day with generic liveries, gone at night`);
process.exit(0);
