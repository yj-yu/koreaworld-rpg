// V34 car-share stalls in regional KTX station lots (scripts/extract-osm-station-lots.mjs -> data/osm-station-lots.json, OSM ODbL;
//   scripts/bake-share-cars.mjs -> public/data/share-veh; runtime src/traffic/index.js refreshParked; livery scripts/patches/share-car-livery.mjs).
//   1. data: kind bytes 0x80 | 0 (compact sedan) or 0x80 | 4 (light car) only; 20+ stations have a row of 3 to 6 share cars side by side
//      (one heading, 2.5 m apart), every car body (4.7 x 1.85 m, 9 points) inside an OSM parking lot of its station, within 400 m + lot size,
//      not in a building, clear of carriageways, outside Seoul chunks; parked-tiles.json lists the tiles
//   2. livery: traffic-meta shareLivery is generic (white body, colour stripe) and veh[3] paints pattern 6 as a door-height stripe
//   3. runtime at a station lot: the share cars sit in the sedan and light car parked slots at the baked places with the packed livery
//      (pattern 6), by day and at night; ordinary parked cars keep plain colours; away from the lot every parked slot has its plain colour back
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager, setFleetSpecs } from '../src/traffic/index.js';
import { inPoly, segD, cellOf } from '../scripts/lib/korea-cells.mjs';

const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const SL = JSON.parse(fs.readFileSync('data/osm-station-lots.json', 'utf8')), T = 6000, q = T / 4e4, cars = [];
for (const f of fs.readdirSync('public/data/share-veh')) {
  const m = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/), b = fs.readFileSync(path.join('public/data/share-veh', f)); assert.equal(b.readUInt32LE(0), 0x4b504c41); assert.equal(b.length, 8 + b.readUInt32LE(4) * 6);
  for (let i = 0; i < b.readUInt32LE(4); i++) { const o = 8 + i * 6; cars.push({ x: +m[1] * T + b.readUInt16LE(o) * q, z: +m[2] * T + b.readUInt16LE(o + 2) * q, yaw: b[o + 4] * Math.PI / 128, k: b[o + 5] }); }
}
const idx = JSON.parse(fs.readFileSync('public/data/parked-tiles.json', 'utf8'));
assert.deepEqual(idx['share-veh'].split(',').sort(), fs.readdirSync('public/data/share-veh').map(f => f.slice(2, -4)).sort(), 'parked-tiles.json lists the share-veh tiles');
assert.ok(cars.every(c => c.k === 0x80 || c.k === 0x84), 'share kinds only');
const inP = (x, z, L) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if ((L[i][1] > z) !== (L[j][1] > z) && x < (L[j][0] - L[i][0]) * (z - L[i][1]) / (L[j][1] - L[i][1]) + L[i][0]) c = !c; return c; };
const byStation = new Map();
for (const c of cars) {
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), P = [[c.x, c.z]]; for (const a of [2.35, 0, -2.35]) for (const w of [0.925, -0.925]) P.push([c.x + fx * a + fz * w, c.z + fz * a - fx * w]);
  P.push([c.x + fx * 2.35, c.z + fz * 2.35], [c.x - fx * 2.35, c.z - fz * 2.35]);
  const lot = SL.lots.find(l => P.every(([px, pz]) => inP(px, pz, l[4])));
  assert.ok(lot, `share car at ${c.x.toFixed(1)},${c.z.toFixed(1)} is not inside an OSM lot`);
  const [, sx, sz] = SL.stations[lot[1]], ext = Math.max(...lot[4].map(p => Math.hypot(p[0] - sx, p[1] - sz)));
  assert.ok(Math.hypot(c.x - sx, c.z - sz) <= Math.max(400, ext) + 1, 'near its station');
  assert.ok(!manifest.chunks[Math.floor(c.x / 500) + ',' + Math.floor(c.z / 500)], 'not in Seoul');
  const cell = cellOf(Math.floor(c.x / 500), Math.floor(c.z / 500));
  assert.ok(!cell.b.some(B => P.some(([px, pz]) => inPoly(px, pz, B))), 'not in a building');
  assert.ok(!cell.r.some(([hw, R, rc]) => rc <= 5 && P.some(([px, pz]) => { for (let i = 0; i + 3 < R.length; i += 2) if (segD(px, pz, R[i], R[i + 1], R[i + 2], R[i + 3]) < hw + 0.3) return true; return false; })), 'clear of carriageways');
  (byStation.get(lot[1]) || byStation.set(lot[1], []).get(lot[1])).push(c);
}
for (const [si, L] of byStation) {
  assert.ok(L.length >= 3 && L.length <= 6, `${SL.stations[si][0]}: ${L.length}`);
  assert.ok(L.every(c => Math.abs(Math.sin(c.yaw - L[0].yaw)) < 0.05), 'one heading');
  const s = L.map(c => (c.x - L[0].x) * Math.cos(L[0].yaw) - (c.z - L[0].z) * Math.sin(L[0].yaw)).sort((a, b) => a - b);
  for (let i = 1; i < s.length; i++) assert.ok(Math.abs(s[i] - s[i - 1] - 2.5) < 0.25, `${SL.stations[si][0]}: bays 2.5 m (${(s[i] - s[i - 1]).toFixed(2)})`);
}
assert.ok(byStation.size >= 20, `${byStation.size} stations`);
console.log(`[info] ${cars.length} share cars at ${byStation.size} of ${SL.stations.length} stations`);
// 2. livery
const TM = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8'));
assert.ok(TM.veh[3].includes('P<5.5?y<1.1:abs(y-.78)<.06') && TM.veh[3].includes('P>4.5&&P<5.5&&abs(y-1.15)'), 'pattern 6 stripe in veh[3]');
assert.ok(TM.shareLivery.length >= 1 && TM.shareLivery.every(([b]) => b === 0xf4f4f2), 'white bodies');
// 3. runtime
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
globalThis.fetch = async url => { const fp = path.join(ROOT, 'public', String(url).replace(/^\.?\//, '')); if (!String(url).includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b) }; } return { ok: false, status: 404 }; };
const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
setFleetSpecs(ws.fleetSpecs); setTrafficMeta(TM); await loadTrafficPack('models/traffic-pack.fmb');
const [si, row] = [...byStation].sort((a, b) => b[1].length - a[1].length)[0], cx = row.reduce((a, c) => a + c.x, 0) / row.length, cz = row.reduce((a, c) => a + c.z, 0) / row.length;
async function run(tod, away) {
  globalThis.__game = { env: { tod } };
  const scene = new THREE.Scene(), st = { pos: new THREE.Vector3(cx + 5, 0, cz), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  const Tm = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll: { hasRoad: () => false, roadAt: () => -1e9, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null }, st, streamer: { committedCount: 0, *roadWaysAround() {}, roadSegsAround: () => [] }, busLines: ws.busLines });
  Tm.onTeleport(st.pos);
  for (let f = 0; f < 50; f++) { Tm.update(0.1, st.pos, null, null); await new Promise(r => setTimeout(r, 5)); }
  const read = () => { const out = []; for (const nm of ['traffic-sedan', 'traffic-kcar_box']) { const im = scene.getObjectByName(nm), M = new THREE.Matrix4(), v = new THREE.Vector3(), c = new THREE.Color(); for (let i = im.pk0; i < im.count; i++) { im.getMatrixAt(i, M); v.setFromMatrixPosition(M); im.getColorAt(i, c); out.push({ nm, x: v.x, z: v.z, live: v.y > -9000, liv: c.r > 1.5, pat: Math.floor((c.b - 2) / 256) }); } } return out; };
  const A = read();
  let B = null; if (away) { st.pos.set(cx + 4000, 0, cz + 4000); Tm.onTeleport(st.pos); for (let f = 0; f < 50; f++) { Tm.update(0.1, st.pos, null, null); await new Promise(r => setTimeout(r, 5)); } B = read(); }
  Tm.dispose(); return [A, B];
}
for (const tod of ['noon', 'night']) {
  const [A, B] = await run(tod, tod === 'noon'), S = A.filter(s => s.live && s.liv);
  assert.equal(S.length, row.length, `${tod}: ${S.length} share cars drawn of ${row.length}`);
  assert.ok(S.every(s => s.pat === 6 && row.some(c => Math.hypot(c.x - s.x, c.z - s.z) < 0.05 && (c.k & 127) === (s.nm === 'traffic-sedan' ? 0 : 4))), `${tod}: share livery at the baked places`);
  assert.ok(A.filter(s => s.live && !s.liv).every(s => !row.some(c => Math.hypot(c.x - s.x, c.z - s.z) < 0.05)), 'ordinary cars plain');
  if (B) assert.equal(B.filter(s => s.liv).length, 0, 'plain colours back away from the lot');
  console.log(`[info] ${SL.stations[si][0]} ${tod}: ${S.length} share cars drawn with the livery, ${A.filter(s => s.live && !s.liv).length} other parked sedans and light cars plain${B ? `; 5.7 km away ${B.filter(s => s.live).length} parked, 0 with the livery` : ''}`);
}
console.log(`[PASS] share cars: ${cars.length} in OSM lots of ${byStation.size} regional KTX stations, rows of 3 to 6, clear of buildings and roads; generic stripe livery drawn day and night, plain colours restored`);
process.exit(0);
