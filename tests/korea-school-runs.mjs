// Regional school runs (public/traffic-ext/school-runs.js, hooked into src/traffic/index.js; school vans: scripts/patches/school-van-agents.mjs):
// on weekdays around 08:00 and 16:00 yellow school vans and parents' cars drive to the gates of the regional schools bldg-d placed
// (public/props/school-yards.js) and make a short kerb stop there with the hazard lights on.
//  1. pure parts: the hour windows by weekday, yards read from a school-yards style mesh, the van agent row;
//  2. real Cheongju school yards (bldg-d's placement on worker-built chunks, as tests/regional-school-yards.mjs) drawn as the mesh,
//     the real traffic manager on real tiles: gates on the school side, 10 min at 08:12 on a Wednesday: vans and cars stop at the
//     gate (front within 3 m, or queued up to 25 m behind a car standing there), drive on, no car runs into another;
//  3. at noon and on a Saturday morning no runs and no vans.
// Run: node tests/korea-school-runs.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { schoolTime, yardsFromMesh, yardDist, VAN_DWELL, CAR_DWELL } from '../public/traffic-ext/school-runs.js';

// 1) pure parts
{
  const cases = [[3, 7.4, 0], [3, 8.1, 1], [3, 8 + 40 / 60, 0.5], [3, 9, 0], [3, 12, 0], [3, 16.2, 1], [1, 15 + 40 / 60, 0.5], [5, 8, 1], [6, 8, 0], [0, 16, 0]];
  for (const [d, h, w] of cases) assert.ok(Math.abs(schoolTime(h, d) - w) < 1e-9, `day ${d} ${h}:00 -> ${w} (${schoolTime(h, d)})`);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 3), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  im.setMatrixAt(0, M.compose(new THREE.Vector3(10, 1, 20), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.5), new THREE.Vector3(60, 0.3, 34))); im.setColorAt(0, new THREE.Color(0.35, 0.2, 0.09));
  im.setMatrixAt(1, M.compose(new THREE.Vector3(0, 1, 0), Q.identity(), new THREE.Vector3(60, 0.3, 34))); im.setColorAt(1, new THREE.Color(0.8, 0.8, 0.8));
  im.setMatrixAt(2, M.compose(new THREE.Vector3(0, 1, 0), Q.identity(), new THREE.Vector3(5, 2, 0.1))); im.setColorAt(2, new THREE.Color(0.35, 0.2, 0.09));
  const Y = yardsFromMesh(im);
  assert.equal(Y.length, 1, 'only the dirt plate is a yard'); assert.ok(Math.abs(Y[0].Lx - 60) < 1e-4 && Math.abs(Y[0].D - 34) < 1e-4 && Math.abs(Y[0].ux - Math.cos(0.5)) < 1e-6 && Math.abs(Y[0].uz + Math.sin(0.5)) < 1e-6);
  assert.equal(yardDist(Y[0], 10, 20), 0); assert.ok(Math.abs(yardDist(Y[0], 10 + Math.cos(0.5) * 40, 20 - Math.sin(0.5) * 40) - 10) < 1e-6);
  const TM = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')), row = TM.agentSpec.find(r => r[0] === 'schoolvan');
  assert.ok(row && row[1] === 'suv_mid' && row[2] === 'school' && row[3] > 0 && !row[4] && row.length === 8 && row[6].every(c => (c >> 16) > 0xe0 && ((c >> 8) & 255) > 0xb0 && (c & 255) < 0x20) && TM.freightSpec.schoolvan.z === 'school', 'yellow school van row, zone school');
  console.log('[PASS] 1. weekday windows 07:30 to 08:50 and 15:30 to 16:50, yards from the mesh, yellow van row');
}

// 2) real Cheongju school yards
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
const raws = [];
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const [wx, wz] = toXZ(36.637, 127.489), TX = Math.floor(wx / CHUNK_SIZE), TZ = Math.floor(wz / CHUNK_SIZE);
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    assert.ok(!manifest.chunks[`${TX + dx},${TZ + dz}`]);
    raws.push({ tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw });
  }
} finally { globalThis.fetch = origFetch; }

let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = [];
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const r of raws) {
    last = null;
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } });
    assert.equal(last?.type, 'built');
    built.push({ ...r, coll: last.coll, roadSegs: last.roadSegs });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}
const sp = await import('../src/street-props.js');
const rp = await import('../src/rooftop-props.js');
const { make } = await import('../public/props/school-yards.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, rnd: rp.rnd, insideWithMargin: rp.insideWithMargin, lin: rp.lin };
const SY = make(L);
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
const blds = built.flatMap(c => c.coll.filter(b => sp.isBldg(b)).flatMap(b => cc.quads(b)));
const bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
const rd = sp.run(sp.roadIndex(built.flatMap(c => c.roadSegs), 9, undefined, 0.3));
const Hs = (x, z) => 0.004 * (x - wx) - 0.003 * (z - wz); // 완만한 경사(운동장 80m에 0.4m 안팎, 청크 지반 기준 0 근처: 워커 건물 top은 지반 0 기준)
const ctxOf = (coll, H = Hs) => ({ coll, H, rd, bAt });
let Y = [], items = [], perChunk = [];
for (const c of built) { const out = SY.place(ctxOf(c.coll)); perChunk.push(out); items.push(...out); Y.push(...SY.placeSteps.yards); }
// draw them as the school-yards mesh does (the dirt plates are what school-runs.js reads)
const plates = items.filter(it => it.t === 0 && it.s[2] >= 28 && it.s[0] >= 50);
assert.ok(Y.length >= 3 && plates.length === Y.length, `school yards ${Y.length}`);
const yardMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), plates.length);
yardMesh.name = 'school-yards';
{ const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0); plates.forEach((it, i) => { yardMesh.setMatrixAt(i, M4.compose(new THREE.Vector3(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), new THREE.Vector3(...it.s))); yardMesh.setColorAt(i, new THREE.Color(...it.col)); }); }
assert.equal(yardsFromMesh(yardMesh).length, Y.length, 'every plate read back as a yard');
const { createTrafficManager } = await import('../src/traffic/index.js');
await import('../scripts/lib/world-static.mjs');
await import('../scripts/lib/han-river.mjs');
const ROOT = process.cwd();
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, '').replace(/^file:\/\/.*?\/public\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
// the traffic around the Cheongju schools: the player by the first gate (set below)
const X = wx, Z = wz;
const kr2 = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr2.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const d = decodeChunk((await kr2.buildChunk(ctx + dx, ctz + dz)).raw);
  full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
}
const loaded = new Map();
let ccN = 1;
const streamer = {
  get committedCount() { return ccN; },
  *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) { const a = loaded.get(tx + ',' + tz); if (a) yield* a; } },
  roadSegsAround: () => [],
};
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
setTrafficMeta(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')));
const ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'morning' }, hour: 8.2, weekday: 3 };
const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true, camYaw: 0 };
const scene = new THREE.Scene();
scene.add(yardMesh);
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
const tick = async (n, dt = 1 / 30) => { for (let k = 0; k < n; k++) { T.update(dt, st.pos, null, null); if (k % 30 === 29) await new Promise(r => setTimeout(r, 1)); } };
T.onTeleport(st.pos);
for (const k of full.keys()) loaded.set(k, full.get(k)); ccN++;
await tick(30);

const SR = () => T.schoolRuns;
for (let k = 0; k < 20 && !SR(); k++) await tick(30);
await tick(90);
const G = [...SR().gates.values()];
console.log(`[info] ${SR().stats.yards} yards, ${G.length} gates: ${G.map(g => `c${g.e.c} ${yardDist(g.y, g.x, g.z).toFixed(0)} m from the yard`).join(', ')}`);
assert.ok(G.length >= 2, 'gates found for the schools');
for (const g of G) assert.ok(yardDist(g.y, g.x, g.z) < 60, 'gate by its yard');
// the player by the first gate, looking along its road
const g0 = G[0]; st.pos.set(g0.x + 25, 0, g0.z + 25);
const stops = [], over = [], runs = new Map();
// A truck used to commit to the stopped parent's lane during its
// turn. Its visible body was still following the first lane and then
// jumped 3.67 m sideways as soon as the curve ended.
const bends = new Map();
let exits = 0, largest = 0;
let maxVans = 0;
for (let k = 0; k < 600 * 30; k++) {
  T.update(1 / 30, st.pos, null, null);
  if (k % 30 === 29) await new Promise(r => setTimeout(r, 1));
  const A = T.agents.filter(a => a.active);
  // Include the approach before a driver pulls up at a gate.
  const gateRoads = new Set(A.filter(a=>a.sch || runs.has(a)).map(a=>a.edge));
  maxVans = Math.max(maxVans, A.filter(a => a.kind === 'schoolvan').length);
  for (const a of A) {
    const b = bends.get(a);
    if (b && b.spawn === a.spawnN && b.edge === a.edge) {
      const m = a.motion, extra = Math.hypot(m[4]-b.x,m[6]-b.z) - m[1]/30;
      if (!a.cv) {
        exits++;
        largest = Math.max(largest,extra);
        assert.ok(extra < .6, 'turn exit jump '+a.kind+' '+extra+' m');
      }
    }
    if (a.cv?.[7] && gateRoads.has(a.edge)) bends.set(a,{
      edge:a.edge, spawn:a.spawnN, x:a.motion[4], z:a.motion[6]
    });
    else if (b) bends.delete(a);
    // Slots repeat across vehicle types. Track the actual agent and its current spawn.
    let run = runs.get(a);
    if (run && run.spawn !== a.spawnN) { runs.delete(a); run = null; }
    if (a.sch && !run) {
      run = { g: a.sch.g, spawn: a.spawnN, stopped: false };
      runs.set(a, run);
    }
    if (!run) continue;
    // a kerb stop that a school run made: where it stands against its gate
    if (a.motion[2] > 0 && !run.stopped) {
      run.stopped = true;
      const g = run.g, gs = g.e === a.edge ? g.s - a.motion[0] - a.len / 2 : NaN;
      // queued: another vehicle just ahead on the gate road (bumper gap under 4 m), standing or just pulling away
      const q = A.some(b => b !== a && b.edge === a.edge && b.motion[0] > a.motion[0] && b.motion[0] - a.motion[0] - (a.len + b.len) / 2 < 4);
      stops.push({ kind: a.kind, d: gs, dwell: a.motion[2], q });
    }
    // Watch until the car leaves the gate road. A passing car cut back into a departing
    // SUV at the next red light, after its stop timer ended, blocking the vans behind it.
    if (!a.sch && (!run.stopped || a.edge !== run.g.e)) runs.delete(a);
  }
  // overlaps that involve a school run car (on the same edge, along and across)
  const R = A.filter(a => runs.has(a));
  for (const a of R) for (const b of A) if (b !== a && b.edge === a.edge && Math.abs(a.motion[0] - b.motion[0]) < (a.len + b.len) / 2 - 0.5 && Math.abs(a.lo - b.lo) < (a.wid + b.wid) / 2 - 0.3) over.push([k, a.kind, b.kind, a.motion[0] | 0, b.motion[0] | 0]);
}
assert.ok(exits>0,'no turn exits observed on the gate roads');
console.log('[info] curve exits on gate roads', exits, 'max excess travel (m)', largest.toFixed(2));
const s1 = { ...SR().stats };
const vs = stops.filter(s => s.kind === 'schoolvan'), cs = stops.filter(s => s.kind !== 'schoolvan');
console.log(`[info] 10 min, Wednesday 08:12: ${JSON.stringify(s1)}; most vans running ${maxVans}; stops ${vs.length} vans (dwell ${vs.map(s => s.dwell.toFixed(0)).join(',')} s), ${cs.length} cars (${[...new Set(cs.map(s => s.kind))].join(',')}); front to gate ${stops.map(s => s.d.toFixed(1)).join(',')} m; overlaps ${over.length}`);
assert.ok(vs.length >= 2 && cs.length >= 5, 'vans and parents\' cars stop at the gates');
assert.equal(vs.length, s1.vanStops, 'each van stop observed once');
assert.equal(cs.length, s1.carStops, 'each parent stop observed once, including matching slots of different models');
// Every stop is at the gate or in the queue behind it (a car standing just ahead). How many reach the front swings
// with traffic order (14 to 17 of 31 for the same code), so the share at the front is a loose floor only.
const atGate = stops.filter(s => Math.abs(s.d) <= 3).length, queued = stops.filter(s => Math.abs(s.d) > 3 && s.q).length;
assert.ok(stops.every(s => s.d >= -3 && s.d <= 25 && (Math.abs(s.d) <= 3 || s.q)) && atGate >= stops.length / 3, `front at the gate, or queued close behind a car standing there (${atGate} of ${stops.length} at the gate, ${queued} queued)`);
assert.ok(vs.every(s => s.dwell <= VAN_DWELL[1] + 0.1) && cs.every(s => s.dwell <= CAR_DWELL[1] + 0.1), 'short stops');
assert.equal(over.length, 0, `no school run car runs into another ${JSON.stringify(over.slice(0, 3))}`);
console.log(`[PASS] 2. Cheongju, 10 min at 08:12 on a Wednesday: ${vs.length} van stops, ${cs.length} parents' car stops at ${G.length} gates, ${atGate} with the front at the gate, ${queued} queued behind, no overlaps`);

// 3) noon and Saturday: none
for (const [h, wd, what] of [[12, 3, 'noon'], [8.2, 6, 'Saturday']]) {
  globalThis.__game.hour = h; globalThis.__game.weekday = wd;
  const n0 = SR().stats.vans + SR().stats.cars;
  await tick(30 * 240); // 4 min: vans leave the school zones at 30 km/h (src/traffic schoolZone), so give them longer to drive off
  assert.equal(SR().stats.vans + SR().stats.cars, n0, `no runs at ${what}`); assert.equal(SR().on(), false);
  assert.equal(T.agents.filter(a => a.active && a.kind === 'schoolvan' && Math.hypot(a.motion[4] - st.pos.x, a.motion[6] - st.pos.z) < 250).length, 0, `no school vans near at ${what}`);
}
console.log('[PASS] 3. no runs and no vans at noon or on a Saturday morning');
T.dispose?.();
delete globalThis.__game.weekday;
console.log('=== KOREA SCHOOL RUNS TESTS PASSED ===');
