// V42 regional downtown tow trucks and parking enforcement cars (estimated; scripts/patches/parking-enforcement-agents.mjs, the 'tow'
//   finish in scripts/lib/fleet-bake/models.js, zone 'down' in public/traffic-ext/freight.js).
//   1) traffic-meta: kinds tow (truck_1t "tow", 2) and enforce (sedan_c, 2), zone down, enforce livery white with a blue side stripe
//      (pattern 6); the tow mesh is the baked tow shape (longer than the 1 t truck, a boom behind the deck, an amber class 9 roof beacon)
//   2) Busan Seomyeon (real roads and stops, the harness of tests/regional-night-buses.mjs, copied): at 11:00 tow trucks and enforcement
//      cars run on regional c2 to c4 roads within 300 m of a restaurant hub (at most 10 % of samples off: one in view keeps going until it
//      is out of sight, then starts again downtown); at 22:00 none; Seoul (no regional graph): none
//   3) zone rule: off outside 9 to 19 h, off in a county (군), off below DOWN_FOOD food signs in 800 m
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};

// Seomyeon, Busan (the browser shot that had 0 cars 5 s after arrival)
const LAT = 35.1578, LON = 129.0597, X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
  // streamer roadSegs shape: { c, w, o, pts: [[x, z], ...] }
  full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
}
const nRoads = [...full.values()].reduce((s, a) => s + a.filter(r => r.c <= 4).length, 0);
assert.ok(nRoads > 1000, `real Seomyeon near chunks carry city roads (${nRoads})`);
const order = [...full.keys()].sort((a, b) => { const d = k => { const [x, z] = k.split(',').map(Number); return (x - ctx) ** 2 + (z - ctz) ** 2; }; return d(a) - d(b); });

const loaded = new Map();
let cc = 1;
const streamer = {
  get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) yield* loaded.get(tx + ',' + tz) || []; },
  roadSegsAround: () => [],
};
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
const trafficMeta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(trafficMeta);
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' } };
const st = { pos: new THREE.Vector3(0, 0, 0), mode: 'walk', yaw: 0, vy: 0, onGround: true };
// regional stops as public/props-ext/korea-stops.js hands them over (scene.userData.xs within 1.5 km, real public/korea/bs_*.json tiles)
const scene = new THREE.Scene(), xs = [];
for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) {
  const [gx, gz] = f.slice(3, -5).split('_').map(Number);
  if (Math.abs(gx * 16000 + 8000 - X) > 10000 || Math.abs(gz * 16000 + 8000 - Z) > 10000) continue;
  for (const s of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/korea', f), 'utf8'))) { const x = s[0] / 10, z = s[1] / 10; if (Math.hypot(x - X, z - Z) < 1500) xs.push({ name: s[4], x, z, tx: s[2] / 1000, tz: s[3] / 1000, ref: s[5], routes: s[6] }); }
}
assert.ok(xs.length > 30, `real Seomyeon bus stops (${xs.length})`);
const TMJ = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8'));
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.update(1 / 30, st.pos, null, null);
// 1) data and shape
const row = k => TMJ.agentSpec.find(r => r[0] === k);
assert.deepEqual(row('tow').slice(0, 4), ['tow', 'truck_1t', 'tow', 2]);
assert.deepEqual(row('enforce').slice(0, 4), ['enforce', 'sedan_c', 0xf2f4f7, 2]);
assert.equal(TMJ.freightSpec.tow.z, 'down'); assert.equal(TMJ.freightSpec.enforce.z, 'down');
assert.ok(TMJ.kindLivery.enforce.every(([b, s, p]) => b === 0xf4f6f8 && p === 6 && (s & 0xff) > (s >> 16) * 2), 'enforce: white body, blue side stripe');
const imOf = k => T.agents.find(a => a.kind === k).im, bb = im => { im.geometry.computeBoundingBox(); return im.geometry.boundingBox; };
const tb = bb(imOf('tow')), kb = bb(imOf('truck'));
const ext = b => b.max.z - b.min.z;
console.log(`[info] tow mesh ${ext(tb).toFixed(2)} m long, ${(tb.max.y).toFixed(2)} m high; 1 t truck ${ext(kb).toFixed(2)} m`);
assert.ok(ext(tb) > 6.8 && ext(tb) < 7.8 && ext(tb) > ext(kb) + 1.5, 'tow truck shape baked (about 7.3 m)');
// The rebuilt tow truck (scripts/lib/fleet-bake/trucks.js tow) ends its deck at z -3.18 and its boom tip and winch drums at -3.25 to -3.32.
{ const g = imOf('tow').geometry, p = g.attributes.position, c = g.attributes.color; let amber = 0, boom = 0;
  for (let i = 0; i < p.count; i++) { if (p.getY(i) > 1.5 && Math.abs(c.getX(i) - 0.62) < 0.03 && Math.abs(c.getY(i) - 0.3) < 0.03 && c.getZ(i) < 0.03) amber++; if (p.getZ(i) < -3.2 && p.getY(i) > 1.8) boom++; }
  assert.ok(amber >= 8 && boom >= 4, `amber beacon (${amber}) and boom (${boom}) vertices`); }
{ const C = imOf('enforce').instanceColor.array; for (let i = 0; i < 2; i++) assert.ok(C[i * 3] > 1.5 && Math.floor((C[i * 3 + 2] - 2) / 256) === 6, 'enforce slot packed livery pattern 6'); }
// Seoul: none
for (let k = 0; k < 50; k++) T.update(1 / 10, st.pos, null, null);
assert.equal(T.agents.filter(a => (a.kind === 'tow' || a.kind === 'enforce') && a.active).length, 0, 'none in Seoul');

// 2) Seomyeon
st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = 1;
for (const k of order) loaded.set(k, full.get(k)); cc++;
const run = async (h, s) => {
  globalThis.__game.hour = h; const seen = { tow: 0, enforce: 0 }, bad = []; let n = 0;
  for (let k = 0; k < s * 10; k++) {
    if (k % 100 === 99) st.yaw += Math.PI;
    T.update(1 / 10, st.pos, null, null); if (k % 50 === 0) await new Promise(r => setTimeout(r, 0));
    for (const a of T.agents) if ((a.kind === 'tow' || a.kind === 'enforce') && a.active && !a.off && a.edge) {
      seen[a.kind] = Math.max(seen[a.kind], T.agents.filter(b => b.kind === a.kind && b.active && !b.off).length);
      if (k % 20 === 0) n++;
      if (k % 20 === 0 && (!a.edge.kr || a.edge.c < 2 || a.edge.c > 4 || !T.freightZones.nearHub(a.edge.mx, a.edge.mz, 300))) bad.push(`${a.kind} c${a.edge.c} kr${!!a.edge.kr}`);
    }
  }
  return { seen, bad, n, live: T.agents.filter(a => (a.kind === 'tow' || a.kind === 'enforce') && a.active && !a.off).length };
};
const day = await run(11, 120);
console.log(`[info] Seomyeon 11:00, 2 min: up to ${day.seen.tow} tow trucks, ${day.seen.enforce} enforcement cars; food signs in 800 m ${T.freightZones.stats.mealFood}; off-zone samples ${day.bad.length} of ${day.n}`);
assert.ok(day.seen.tow >= 1 && day.seen.tow <= 2 && day.seen.enforce >= 1 && day.seen.enforce <= 2, 'a few of each by day');
assert.ok(day.bad.length <= day.n * 0.1, `mostly on downtown c2 to c4 regional roads (${day.bad.length} of ${day.n} samples off: ${[...new Set(day.bad)].join(', ')})`);
const night = await run(22, 60);
console.log(`[info] Seomyeon 22:00: ${night.live} still out`);
assert.equal(night.live, 0, 'none at night');

// 3) zone rule
const F = T.freightZones;
assert.equal(F.on('down', X, Z, 11), true); assert.equal(F.on('down', X, Z, 8.5), false); assert.equal(F.on('down', X, Z, 19.5), false);
const m0 = F.stats.mealFood; F.stats.mealFood = 100; assert.equal(F.on('down', X, Z, 11), false, 'below the downtown food count'); F.stats.mealFood = m0;
assert.ok(fs.readFileSync(path.join(ROOT, 'public/traffic-ext/freight.js'), 'utf8').includes("z === 'down' ? !rural && h >= 9 && h < 19"), 'county towns off');
console.log(`[PASS] regional parking enforcement: tow trucks (baked tow shape, amber beacon) and white blue-striped enforcement cars run by day on Seomyeon's downtown roads, none at night or in Seoul`);
process.exit(0);
