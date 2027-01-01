// V46 city buses parked in rows at regional bus depots at night (scripts/bake-bus-depots.mjs from raw/osm/bus-depots-korea.json, OSM areas
//   named as bus depots; public/data/depot-veh kind 14 'blueBus' = the city bus mesh; src/traffic/index.js refreshParked, night only, painted
//   in the regional city's bus livery). Positions are estimated.
//   1. data: kind 14 only, listed in parked-tiles.json, none in Seoul chunks; at least 25 depots (buses within 80 m of each other) of 4 or more;
//      each row side by side (one heading, 3.6 m apart); bodies (12.4 x 2.5 m) never overlap each other, not in a building, clear of
//      carriageways (half width + 0.3 m) and at least 6.9 m from every other parked vehicle
//   2. runtime at the biggest depot: at night the nearest 10 are drawn at the baked places with livery-packed instance colours (12.4 x 2.5 m
//      collision entries), by day none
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

const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const read = (D, T = 6000) => { const q = T / 4e4, rows = []; for (const f of fs.readdirSync(path.join('public/data', D))) {
  const m = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/); if (!m) continue; const b = fs.readFileSync(path.join('public/data', D, f)); assert.equal(b.readUInt32LE(0), 0x4b504c41); assert.equal(b.length, 8 + b.readUInt32LE(4) * 6);
  for (let i = 0, n = b.readUInt32LE(4); i < n; i++) { const o = 8 + i * 6; rows.push({ x: +m[1] * T + b.readUInt16LE(o) * q, z: +m[2] * T + b.readUInt16LE(o + 2) * q, yaw: b[o + 4] * Math.PI / 128, k: b[o + 5] }); }
} return rows; };
// 1. data
const buses = read('depot-veh');
assert.ok(buses.every(c => c.k === 14), 'depot-veh holds kind 14 only');
const idx = JSON.parse(fs.readFileSync('public/data/parked-tiles.json', 'utf8'));
assert.deepEqual(idx['depot-veh'].split(',').sort(), fs.readdirSync('public/data/depot-veh').map(f => f.slice(2, -4)).sort(), 'parked-tiles.json lists the depot-veh tiles');
for (const c of buses) assert.ok(!manifest.chunks[Math.floor(c.x / 500) + ',' + Math.floor(c.z / 500)], 'no depot bus in a Seoul chunk');
// depots: groups of buses within 80 m of each other
const grp = [], seen = new Set();
for (const c of buses) { if (seen.has(c)) continue; const g = [c]; seen.add(c); for (let i = 0; i < g.length; i++) for (const d of buses) if (!seen.has(d) && Math.hypot(d.x - g[i].x, d.z - g[i].z) < 80) { seen.add(d); g.push(d); } grp.push(g); }
assert.ok(grp.length >= 25 && grp.every(g => g.length >= 4), `depots ${grp.length}, sizes ${grp.map(g => g.length).join(',')}`);
const rect = c => { const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), P = [[c.x, c.z]]; for (const a of [6.2, 3.1, 0, -3.1, -6.2]) for (const w of [1.25, -1.25]) P.push([c.x + fx * a + fz * w, c.z + fz * a - fx * w]); return P; };
const inside = (c, [px, pz]) => { const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), dx = px - c.x, dz = pz - c.z; return Math.abs(dx * fx + dz * fz) < 6.2 && Math.abs(dx * fz - dz * fx) < 1.25; };
let rows = 0;
for (const g of grp) {
  for (const a of g) for (const b of g) if (a !== b) assert.ok(!rect(a).some(p => inside(b, p)), 'depot buses do not overlap');
  // rows: same heading; neighbours in a row 3.6 m apart side by side
  const hs = []; for (const c of g) if (!hs.some(h => Math.abs(Math.sin(c.yaw - h)) < 0.05 && Math.cos(c.yaw - h) > 0)) hs.push(c.yaw);
  rows += hs.length;
  for (const c of g) { const n = g.filter(d => d !== c && Math.abs(Math.sin(d.yaw - c.yaw)) < 0.05 && Math.hypot(d.x - c.x, d.z - c.z) < 4); assert.ok(n.every(d => Math.abs(Math.hypot(d.x - c.x, d.z - c.z) - 3.6) < 0.3), 'side by side 3.6 m'); }
  for (const c of g) {
    const P = rect(c), cell = cellOf(Math.floor(c.x / 500), Math.floor(c.z / 500));
    assert.ok(!cell.b.some(B => P.some(([px, pz]) => inPoly(px, pz, B))), 'depot bus not in a building');
    assert.ok(!cell.r.some(([hw, R, rc]) => rc <= 5 && P.some(([px, pz]) => { for (let i = 0; i + 3 < R.length; i += 2) if (segD(px, pz, R[i], R[i + 1], R[i + 2], R[i + 3]) < hw + 0.3) return true; return false; })), 'depot bus clear of carriageways');
  }
}
const others = [...read('parking', 2000), ...['parking-kr', 'rest-veh', 'tour-veh', 'share-veh', 'site-veh', 'site-big'].flatMap(D => read(D))], G = new Map();
for (const o of others) { const k = Math.floor(o.x / 50) + ',' + Math.floor(o.z / 50); (G.get(k) || G.set(k, []).get(k)).push(o); }
let close = 0; for (const c of buses) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of G.get((Math.floor(c.x / 50) + a) + ',' + (Math.floor(c.z / 50) + b)) || []) if (Math.hypot(o.x - c.x, o.z - c.z) < 6.9) close++;
assert.equal(close, 0, 'clear of the other parked vehicles');
console.log(`[info] ${buses.length} depot buses at ${grp.length} depots in ${rows} rows; 0 overlaps, 0 in buildings, 0 on carriageways, 0 near other parked vehicles`);
// 2. runtime at the biggest depot
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
globalThis.fetch = async url => { const fp = path.join(ROOT, 'public', String(url).replace(/^\.?\//, '')); if (!String(url).includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b) }; } return { ok: false, status: 404 }; };
const TM = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')), ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
setFleetSpecs(ws.fleetSpecs); setTrafficMeta(TM); await loadTrafficPack('models/traffic-pack.fmb');
const big = grp.reduce((a, g) => (g.length > a.length ? g : a)), cx = big.reduce((a, c) => a + c.x, 0) / big.length, cz = big.reduce((a, c) => a + c.z, 0) / big.length;
async function run(tod) {
  globalThis.__game = { env: { tod } };
  const scene = new THREE.Scene(), st = { pos: new THREE.Vector3(cx + 20, 0, cz), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  const Tm = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll: { hasRoad: () => false, roadAt: () => -1e9, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null }, st, streamer: { committedCount: 0, *roadWaysAround() {}, roadSegsAround: () => [] }, busLines: ws.busLines });
  Tm.onTeleport(st.pos);
  for (let f = 0; f < 60; f++) { Tm.update(0.1, st.pos, null, null); await new Promise(r => setTimeout(r, 5)); }
  const im = scene.getObjectByName('traffic-blueBus'), M = new THREE.Matrix4(), v = new THREE.Vector3(), c = new THREE.Color(), got = [];
  for (let i = im.pk0; i < im.pk0 + 10; i++) { im.getMatrixAt(i, M); v.setFromMatrixPosition(M); if (v.y > -9000) { im.getColorAt(i, c); got.push({ x: v.x, z: v.z, liv: c.r > 1.5 }); } }
  const pk = Tm.parked.filter(p => p.model === 'traffic-blueBus');
  Tm.dispose(); return { got, pk };
}
const N = await run('night'), D = await run('noon');
console.log(`[info] biggest depot (${big.length} buses at ${cx.toFixed(0)}, ${cz.toFixed(0)}): ${N.got.length} drawn at night, ${D.got.length} by day`);
assert.equal(N.got.length, Math.min(10, big.length), 'nearest depot buses drawn at night');
assert.ok(N.got.every(g => big.some(c => Math.hypot(c.x - g.x, c.z - g.z) < 0.05)), 'at the baked places');
assert.ok(N.got.every(g => g.liv), 'city bus livery (packed instance colour)');
assert.ok(N.pk.length === N.got.length && N.pk.every(p => p.len === 12.4 && p.wid === 2.5), 'collision entries 12.4 x 2.5 m');
assert.equal(D.got.length, 0, 'none by day');
console.log(`[PASS] bus depots: ${buses.length} city buses in rows at ${grp.length} regional depots (OSM), clear of buildings, roads and parked cars; drawn at night in the bus livery, gone by day`);
process.exit(0);
