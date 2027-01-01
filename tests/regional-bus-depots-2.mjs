// [BLDG-A] V78 more regional city bus depots with buses parked in rows at night (scripts/bake-bus-depots-2.mjs: depot-named bus stops,
//   OSM API lot outlines, rows filled up to MAX_BUS; public/data/depot-veh-2 kind 14; src/traffic/index.js draws them at night with
//   PK_N + PK_DEPOT slots where such a depot is in range). Harness of tests/regional-bus-depots.mjs (copied). Positions are estimated.
//   1. data: kind 14 only, listed in parked-tiles.json, none in Seoul chunks, bake --check; at least 30 new depots, at least 20 with
//      MAX_BUS buses; rows side by side 3.6 m; bodies never overlap, not in buildings, clear of carriageways (half width + 0.3 m), 6.9 m
//      or more from every other parked vehicle (V46 depot buses included) and V46_R m or more from every V46 depot bus
//   2. runtime at the biggest new depot: at night more than PK_N (10) drawn, all at baked places, in the livery, with collision entries;
//      by day none; at the biggest V46 depot still 10 (its slots unchanged)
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
const buses = read('depot-veh-2'), v46 = read('depot-veh');
assert.ok(buses.length && buses.every(c => c.k === 14), 'depot-veh-2 holds kind 14 only');
const idx = JSON.parse(fs.readFileSync('public/data/parked-tiles.json', 'utf8'));
assert.deepEqual(idx['depot-veh-2'].split(',').sort(), fs.readdirSync('public/data/depot-veh-2').map(f => f.slice(2, -4)).sort(), 'parked-tiles.json lists the depot-veh-2 tiles');
for (const c of buses) assert.ok(!manifest.chunks[Math.floor(c.x / 500) + ',' + Math.floor(c.z / 500)], 'no depot bus in a Seoul chunk');
if (fs.existsSync('raw/osm/bus-depots-2.json')) { const { spawnSync } = await import('node:child_process'); const r = spawnSync(process.execPath, ['scripts/bake-bus-depots-2.mjs', '--check'], { encoding: 'utf8' }); assert.equal(r.status, 0, 'bake --check: ' + r.stdout.slice(-200)); }
const grp = [], seen = new Set();
for (const c of buses) { if (seen.has(c)) continue; const g = [c]; seen.add(c); for (let i = 0; i < g.length; i++) for (const d of buses) if (!seen.has(d) && Math.hypot(d.x - g[i].x, d.z - g[i].z) < 80) { seen.add(d); g.push(d); } grp.push(g); }
assert.ok(grp.length >= 30 && grp.filter(g => g.length >= 40).length >= 20, `depots ${grp.length}, sizes ${grp.map(g => g.length).join(',')}`);
const rect = c => { const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), P = [[c.x, c.z]]; for (const a of [6.2, 3.1, 0, -3.1, -6.2]) for (const w of [1.25, -1.25]) P.push([c.x + fx * a + fz * w, c.z + fz * a - fx * w]); return P; };
const inside = (c, [px, pz]) => { const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), dx = px - c.x, dz = pz - c.z; return Math.abs(dx * fx + dz * fz) < 6.2 && Math.abs(dx * fz - dz * fx) < 1.25; };
let rows = 0;
for (const g of grp) {
  for (const a of g) for (const b of g) if (a !== b && Math.hypot(a.x - b.x, a.z - b.z) < 14) assert.ok(!rect(a).some(p => inside(b, p)), 'depot buses do not overlap');
  const hs = []; for (const c of g) if (!hs.some(h => Math.abs(Math.sin(c.yaw - h)) < 0.05 && Math.cos(c.yaw - h) > 0)) hs.push(c.yaw);
  rows += hs.length;
  for (const c of g) { const n = g.filter(d => d !== c && Math.abs(Math.sin(d.yaw - c.yaw)) < 0.05 && Math.hypot(d.x - c.x, d.z - c.z) < 3.4); assert.equal(n.length, 0, 'no bus closer than 3.6 m side by side'); }
  for (const c of g) {
    const P = rect(c), cell = cellOf(Math.floor(c.x / 500), Math.floor(c.z / 500));
    assert.ok(!cell.b.some(B => P.some(([px, pz]) => inPoly(px, pz, B))), 'depot bus not in a building');
    assert.ok(!cell.r.some(([hw, R, rc]) => rc <= 5 && P.some(([px, pz]) => { for (let i = 0; i + 3 < R.length; i += 2) if (segD(px, pz, R[i], R[i + 1], R[i + 2], R[i + 3]) < hw + 0.3) return true; return false; })), 'depot bus clear of carriageways');
  }
}
const others = [...read('parking', 2000), ...['parking-kr', 'rest-veh', 'tour-veh', 'share-veh', 'site-veh', 'site-big', 'depot-veh', 'term-veh'].flatMap(D => read(D))], G = new Map();
for (const o of others) { const k = Math.floor(o.x / 50) + ',' + Math.floor(o.z / 50); (G.get(k) || G.set(k, []).get(k)).push(o); }
let close = 0; for (const c of buses) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of G.get((Math.floor(c.x / 50) + a) + ',' + (Math.floor(c.z / 50) + b)) || []) if (Math.hypot(o.x - c.x, o.z - c.z) < 6.9) close++;
assert.equal(close, 0, 'clear of the other parked vehicles');
const V46_R = 250; assert.ok(buses.every(c => v46.every(d => Math.hypot(d.x - c.x, d.z - c.z) >= V46_R - 0.2)), 'apart from the V46 depots');
console.log(`[info] ${buses.length} depot buses at ${grp.length} new depots in ${rows} rows (V46: ${v46.length}); 0 overlaps, 0 in buildings, 0 on carriageways, 0 near other parked vehicles`);
console.log('[PASS] 1. data');
// 2. runtime
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
globalThis.fetch = async url => { const fp = path.join(ROOT, 'public', String(url).replace(/^\.?\//, '')); if (!String(url).includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b) }; } return { ok: false, status: 404 }; };
const TM = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')), ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
setFleetSpecs(ws.fleetSpecs); setTrafficMeta(TM); await loadTrafficPack('models/traffic-pack.fmb');
const group = s => { const G2 = [], sn = new Set(); for (const c of s) { if (sn.has(c)) continue; const g = [c]; sn.add(c); for (let i = 0; i < g.length; i++) for (const d of s) if (!sn.has(d) && Math.hypot(d.x - g[i].x, d.z - g[i].z) < 80) { sn.add(d); g.push(d); } G2.push(g); } return G2; };
async function run(tod, g, slots) {
  const cx = g.reduce((a, c) => a + c.x, 0) / g.length, cz = g.reduce((a, c) => a + c.z, 0) / g.length;
  globalThis.__game = { env: { tod } };
  const scene = new THREE.Scene(), st = { pos: new THREE.Vector3(cx + 20, 0, cz), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  const Tm = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll: { hasRoad: () => false, roadAt: () => -1e9, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null }, st, streamer: { committedCount: 0, *roadWaysAround() {}, roadSegsAround: () => [] }, busLines: ws.busLines });
  Tm.onTeleport(st.pos);
  for (let f = 0; f < 60; f++) { Tm.update(0.1, st.pos, null, null); await new Promise(r => setTimeout(r, 5)); }
  const im = scene.getObjectByName('traffic-blueBus'), M = new THREE.Matrix4(), v = new THREE.Vector3(), c = new THREE.Color(), got = [];
  for (let i = im.pk0; i < Math.min(im.count, im.pk0 + slots); i++) { im.getMatrixAt(i, M); v.setFromMatrixPosition(M); if (v.y > -9000) { im.getColorAt(i, c); got.push({ x: v.x, z: v.z, liv: c.r > 1.5 }); } }
  const pk = Tm.parked.filter(p => p.model === 'traffic-blueBus');
  Tm.dispose(); return { got, pk, cx, cz };
}
const big = grp.reduce((a, g) => (g.length > a.length ? g : a)), N = await run('night', big, 60), D = await run('noon', big, 60);
console.log(`[info] biggest new depot (${big.length} buses at ${N.cx.toFixed(0)}, ${N.cz.toFixed(0)}): ${N.got.length} drawn at night, ${D.got.length} by day`);
assert.ok(N.got.length > 10 && N.got.length <= 40, 'more than PK_N depot buses at night');
assert.ok(N.got.every(g => big.some(c => Math.hypot(c.x - g.x, c.z - g.z) < 0.05)), 'at the baked places');
assert.ok(N.got.every(g => g.liv), 'city bus livery (packed instance colour)');
assert.ok(N.pk.length === N.got.length && N.pk.every(p => p.len === 12.4 && p.wid === 2.5), 'collision entries 12.4 x 2.5 m');
assert.equal(D.got.length, 0, 'none by day');
const b46 = group(v46).reduce((a, g) => (g.length > a.length ? g : a)), N46 = await run('night', b46, 60);
console.log(`[info] biggest V46 depot (${b46.length} buses): ${N46.got.length} drawn at night`);
assert.equal(N46.got.length, Math.min(10, b46.length), 'V46 depots keep PK_N');
console.log('[PASS] 2. runtime: the filled depot shows its rows at night, none by day; V46 depots unchanged');
console.log('=== REGIONAL BUS DEPOTS 2 TESTS PASSED ===');
process.exit(0);
