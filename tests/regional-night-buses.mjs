// V36 regional night buses (public/traffic-ext/regional.js nightBus, nightRoutes, nightLine, busDwell; src/traffic/index.js off rule,
//   spawn edge and route pick). Real Seomyeon (Busan) roads and stops, offline, the harness of tests/korea-regional-bus-stops.mjs (copied).
//   noon: more than NIGHT_BUS_N regional city buses run, on more than the night lines
//   23:30 and 03:00: after 2 minutes in game, the camera turning round every 10 s (buses change only out of sight), at most NIGHT_BUS_N run, all on the night lines (at most
//     NIGHT_BUS_ROUTES, numbered first), at least one, with N / 심야 line numbers; a stop call stands 5 to 7 s
//   05:30: the day service is back (more buses than at night, day line numbers)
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
  if (s.startsWith('bus/')) return { ok: false, status: 404 }; // 실제 노선 자료가 없는 곳의 추정 노선을 본다 (실제 노선은 tests/bus-service.mjs)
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
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.update(1 / 30, st.pos, null, null);
const seoulBusCol = T.agents.filter(a => a.isBus).map(a => a.im.getColorAt(a.slot, new THREE.Color()).getHex()), seoulLines = T.agents.filter(a => a.isBus).map(a => a.l0?.no);



const RX = await import('../public/traffic-ext/regional.js');
const frame = () => T.update(1 / 10, st.pos, null, null);
st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = 1;
for (const k of order) loaded.set(k, full.get(k)); cc++;
const bus = () => T.agents.filter(a => a.isBus && a.active && a.edge?.kr && !a.off);
// the camera turns round every 10 s: a bus is only swapped or sent off out of sight (src/traffic/index.js unseen), so every bus gets a turn
const run = async (h, s) => { globalThis.__game.hour = h; for (let k = 0; k < s * 10; k++) { if (k % 100 === 99) st.yaw += Math.PI; frame(); if (k % 50 === 0) await new Promise(r => setTimeout(r, 0)); } return bus(); };
const day = await run(12.5, 60), dayLines = new Set(day.map(a => a.krt));
const routes = RX.nightRoutes([]); assert.equal(routes.size, 0);
console.log(`[info] noon: ${day.length} regional city buses on ${dayLines.size} lines`);
assert.ok(day.length > RX.NIGHT_BUS_N && dayLines.size > RX.NIGHT_BUS_ROUTES, 'day service: more buses and lines than at night');
for (const h of [23.5, 3]) {
  const N = await run(h, 120), lines = new Set(N.map(a => a.krt));
  const all = T.agents.filter(a => a.isBus && a.active && a.edge?.kr);
  console.log(`[info] ${h}:00 ${N.length} night buses on lines ${[...new Set(N.map(a => a.lineNo))].join(', ')}; ${all.length} regional buses still out`);
  assert.ok(N.length >= 1 && N.length <= RX.NIGHT_BUS_N, `${h}: 1 to ${RX.NIGHT_BUS_N} night buses (${N.length})`);
  assert.ok(all.length <= RX.NIGHT_BUS_N, `${h}: day buses gone (${all.length} out)`);
  assert.ok(lines.size <= RX.NIGHT_BUS_ROUTES, `${h}: on at most ${RX.NIGHT_BUS_ROUTES} lines`);
  assert.ok(N.every(a => /^(N|심야 )/.test(a.lineNo) && a.lineName.startsWith('심야 ')), `${h}: night line numbers`);
  RX.nightBus(h); const dw = RX.busDwell({ slot: N[0].slot, hw: 0 }, N[0].edge);
  assert.ok(dw >= 5 && dw <= 7, `${h}: night dwell ${dw}`);
}
const R = await run(5.5, 120);
console.log(`[info] 05:30: ${R.length} buses, lines ${[...new Set(R.map(a => a.lineNo))].slice(0, 6).join(', ')}`);
assert.ok(R.length > RX.NIGHT_BUS_N && R.every(a => !/^(N|심야 )/.test(a.lineNo)), 'day service back at 05:30');
// the night lines: numbered routes first (most stops), then estimated chains; Seomyeon's planned routes are all estimated chains
const syn = [{ est: 2, no: '추정 1', n: 9, seq: [1] }, { est: 1, no: '102', n: 5, seq: [1, 2] }, { est: 1, no: '10', n: 7, seq: [1] }, { est: 2, no: '추정 4', n: 3, seq: [] }];
assert.deepEqual([...RX.nightRoutes(syn)].sort(), [0, 1, 2], 'numbered first, then the longest chain');
assert.deepEqual(RX.nightLine({ est: 1, no: '102', name: 'A ~ B' }), { no: 'N102', name: '심야 A ~ B' }); assert.equal(RX.nightLine(syn[0]).no, '심야 추정 1');
RX.nightBus(12); assert.ok(RX.busDwell({ slot: 1, hw: 0 }, { id: 5 }) >= 8, 'day dwell 8 to 14 s');
console.log(`[PASS] regional night buses: noon ${day.length} buses on ${dayLines.size} lines; 23:30 and 03:00 at most ${RX.NIGHT_BUS_N} buses on the night lines with N / 심야 numbers, 5 to 7 s stops; day service back at 05:30`);
process.exit(0);
