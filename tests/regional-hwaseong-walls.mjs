// [BLDG-B] Suwon Hwaseong wall walk and Haenggung-dong evenings (lead request 2026-12-13: walkers on the wall top by day and evening,
// 37.2870,127.0110 to 37.2880,127.0200; the cafe streets of Haenggung-dong in the evening)
//   node tests/regional-hwaseong-walls.mjs          (parent: runs the checks, spawns itself for the crowd runs)
//   node tests/regional-hwaseong-walls.mjs LAT LON  (child: the citizens around a point, RES line with wall and wallOff)
//  1. public/props-ext/wall-walks.json (scripts/bake-wall-walks.mjs, ESTIMATED): reproduced; the walkway lines of the kr-hwaseong-wall
//     GLBs, 4 km and more, 600 m and more in the lead's stretch; heights on the walkway (the north wall by Janganmun at the GLB's
//     walkway, landmarkDemY + 5.02 m, under the parapet top of the collision boxes), no step over MAX_SLOPE inside a line
//  2. public/npc/regional-crowd.js: WALL_WALKS, wallLines, promChains on a wall line (WALL_D lanes, wy at every point), attrW 1 on the
//     wall and 0 far away; VISIT_SITES_MORE 'Haenggung-dong' (floorAt); npc.js loads the file, walks the chains (WALL_K) and keeps the
//     walkers at the walkway height (wallY in groundAt)
//  3. the crowd (child runs of this file: the citizen harness of tests/regional-beach-nights.mjs, copied, with the wall counts): on the wall top by Janganmun and by Hwahongmun 5+ walkers at 14 h and at
//     20 h, every one at the walkway height (wallOff 0), none at 23 h; Haenggung-dong 16+ people at 14 and 20 h (8 and 12 before), quiet
//     at 23 h
import { CITIZEN_MS, AMBIENT_MS, farCrowdSampler, settleFarCrowd } from './helpers/crowd-budget.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider, segProj, mkEl, ldJ, svJ, n3, getSh, assetUrl } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack, createTrafficManager } from '../src/traffic/index.js';
import { loadGlbGeometries } from '../src/glb-lite.js';
import { wanted, lifeText } from '../src/traffic/street-life.js';
import { FleetSpecs } from '../src/fleet/specs.js';
import * as Dist from '../src/districts.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

if (!process.argv[2]) {
  const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin;
  const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
  const RC = await import('../public/npc/regional-crowd.js');
  const { MAX_SLOPE } = await import('../scripts/bake-wall-walks.mjs');
  const inBox = (x, z) => { const la = O.lat - z / O.kz, lo = O.lon + x / O.kx; return la >= 37.2865 && la <= 37.2895 && lo >= 127.0105 && lo <= 127.0205; };

  // 1
  execFileSync(process.execPath, ['scripts/bake-wall-walks.mjs', '--check'], { stdio: 'pipe' });
  const WW = JSON.parse(fs.readFileSync('public/props-ext/wall-walks.json', 'utf8'));
  assert.equal(WW.est, 1, 'estimated');
  const HW = WW.walls.find(w => w.id === 'hwaseong'); assert.ok(HW, 'hwaseong lines');
  let total = 0, inLead = 0, nLead = 0;
  for (const q of HW.lines) {
    assert.ok(q.length >= 6 && q.length % 3 === 0, 'x, z, y points');
    let lead = false;
    for (let i = 3; i < q.length; i += 3) {
      const d = Math.hypot(q[i] - q[i - 3], q[i + 1] - q[i - 2]); total += d;
      if (inBox(q[i], q[i + 1])) { inLead += d; lead = true; }
      if (d > 0.05) assert.ok(Math.abs(q[i + 2] - q[i - 1]) / d <= MAX_SLOPE + 1e-6, 'no steep step inside a line');
      assert.ok(q[i + 2] > 40 && q[i + 2] < 160, 'height in range');
    }
    if (lead) nLead++;
  }
  assert.ok(total >= 4000, `${Math.round(total)} m of walkway`); assert.ok(inLead >= 600 && nLead >= 1 && Math.max(...HW.lines.map(q => q.length)) >= 200, `${Math.round(inLead)} m in ${nLead} lines in the lead's stretch`);
  // the north wall west of Hwahongmun (kr-hwaseong-wall-6, landmarkDemY 60.98, GLB walkway 5.02 m; collision top 6.37 m)
  const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8')), dem6 = ws.landmarkDemY['kr-hwaseong-wall-6'];
  const [px, pz] = toXZ(37.28915, 127.0150); let best = [1e9, 0];
  for (const q of HW.lines) for (let i = 0; i < q.length; i += 3) { const d = Math.hypot(q[i] - px, q[i + 1] - pz); if (d < best[0]) best = [d, q[i + 2]]; }
  assert.ok(best[0] < 8, 'a line on the north wall'); assert.ok(Math.abs(best[1] - (dem6 + 5.02)) < 0.3, `walkway height ${best[1]} (GLB ${dem6 + 5.02})`);
  console.log(`[PASS] 1. wall-walks.json: ${HW.lines.length} lines, ${Math.round(total)} m, ${Math.round(inLead)} m in ${nLead} lines in the lead's stretch; north wall at ${best[1]} (walkway, not the parapet ${dem6 + 6.37})`);

  // 2
  assert.deepEqual(RC.WALL_WALKS, [['Hwaseong', 37.2832, 127.0170, 950]]);
  const WL = RC.wallLines(WW);
  assert.equal(WL.length, HW.lines.length); assert.ok(WL.every(l => l.wall === 1 && l.Y.length === l.P.length), 'wall lines');
  const long = WL.reduce((a, l) => (l.P.length > a.P.length ? l : a)), [mx, mz] = long.P[long.P.length >> 1], CS = 500;
  const chs = RC.promChains([long], Math.floor(mx / CS), Math.floor(mz / CS), CS, () => true, () => -999);
  assert.ok(chs.length >= 2, 'wall chains');
  const yLo = Math.min(...long.Y) - 1e-6, yHi = Math.max(...long.Y) + 1e-6;
  for (const c of chs) {
    assert.ok(c.wall === 1 && c.wy.length * 2 === c.p.length, 'wy at every point');
    assert.ok(c.wy.every(y => y >= yLo && y <= yHi), 'wy from the line heights'); assert.ok(c.y0 === c.wy[0] && c.y1 === c.wy.at(-1), 'ends at the walkway');
  }
  // lanes about the middle: every chain point WALL_D off the line
  const segQ = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0; return Math.hypot(ax + dx * t - x, az + dz * t - z); };
  for (const c of chs) for (let i = 0; i < c.p.length; i += 2) { let d = 1e9; for (let k = 1; k < long.P.length; k++) d = Math.min(d, segQ(c.p[i], c.p[i + 1], ...long.P[k - 1], ...long.P[k])); assert.ok(d <= Math.max(...RC.WALL_D.map(Math.abs)) + 0.05, 'on the walkway'); }
  const [wx, wz] = toXZ(37.2873, 127.0190); assert.equal(RC.attrW(wx, wz, O), 1); assert.equal(RC.attrW(...toXZ(37.5665, 126.978), O), 0);
  assert.deepEqual(RC.VISIT_SITES_MORE.find(q => q[0] === 'Haenggung-dong'), ['Haenggung-dong', 37.2845, 127.0125, 350, 11, 18, 40, 120]);
  const R = RC.createRegionalCrowd({}, toXZ), [hx, hz] = toXZ(37.2845, 127.0125);
  assert.equal(R.floorAt(hx, hz, 20), 120); assert.equal(R.floorAt(hx, hz, 23), 0); assert.ok(R.floorAt(hx, hz, 14) >= 30, 'day floor');
  const npc = fs.readFileSync('public/npc/npc.js', 'utf8');
  assert.ok(npc.includes("'props-ext/wall-walks.json'") && npc.includes('wallL = m.wallLines ? m.wallLines(wwj) : null'), 'npc.js loads the wall lines');
  assert.ok(npc.includes('promM.promChains(wallL, tx, tz, CS, () => true, heightAt)') && npc.includes('promM.WALL_K'), 'npc.js walks them');
  assert.ok(npc.replace(/\s+/g, ' ').includes('const groundAt = (a, gy) => { const wy = wallY(a); if (wy != null) return wy;') && npc.includes('ty = a._syT = groundAt(a, gy);'), 'walkway height');
  console.log(`[PASS] 2. ${WL.length} wall lines, ${chs.length} chains on the longest with wy; attrW 1 on the wall; Haenggung-dong floors day ${R.floorAt(hx, hz, 14)}, 20 h 120`);

  // 3
  const out = [];
  const child = (la, lo) => { const r = spawnSync(process.execPath, ['tests/regional-hwaseong-walls.mjs', String(la), String(lo)], { encoding: 'utf8', maxBuffer: 1 << 26 }), m = /^RES (.*)$/m.exec(r.stdout || ''); assert.ok(m, `${la},${lo}: ${(r.stderr || '').slice(-1500)}`); return JSON.parse(m[1]); };
  for (const [id, la, lo] of [['by Janganmun', 37.28832, 127.01338], ['by Hwahongmun', 37.28732, 127.0184]]) {
    const r = child(la, lo);
    for (const k of ['3 14', '3 20', '5 20']) assert.ok(r[k].wall >= 5, `${id} ${k}: ${r[k].wall} on the wall`);
    for (const v of Object.values(r)) { assert.equal(v.wallOff, 0, `${id}: off the walkway height`); assert.ok(v.ms < CITIZEN_MS && !(v.amb >= AMBIENT_MS), `${id}: ${v.ms} ms (far crowd ${v.amb} ms)`); }
    assert.ok(r['3 23'].wall <= 2, `${id}: ${r['3 23'].wall} on the wall at 23 h`);
    out.push(`${id} ${r['3 14'].wall} at 14 h, ${r['3 20'].wall} at 20 h on the wall (of ${r['3 20'].people})`);
  }
  {
    const r = child(37.2845, 127.0125);
    for (const k of ['3 14', '3 20', '5 20']) assert.ok(r[k].people >= 16, `Haenggung-dong ${k}: ${r[k].people}`);
    assert.ok(r['3 23'].people <= 6, `Haenggung-dong 23 h: ${r['3 23'].people}`);
    out.push(`Haenggung-dong ${r['3 14'].people} at 14 h, ${r['3 20'].people} at 20 h, ${r['3 23'].people} at 23 h`);
  }
  console.log('[PASS] 3. crowd: ' + out.join('; '));
  console.log('=== REGIONAL HWASEONG WALLS TESTS PASSED ===');
  process.exit(0);
}

const ROOT = process.cwd(), PUB = path.join(ROOT, 'public');
const manifest = JSON.parse(fs.readFileSync(path.join(PUB, 'chunks/manifest.json'), 'utf8')), O = manifest.origin;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const LAT = +process.argv[2], LON = +process.argv[3], X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz, TX = Math.floor(X / CHUNK_SIZE), TZ = Math.floor(Z / CHUNK_SIZE);
// files from public/ for every fetch (relative, ./, or file:// under public)
const __f0 = globalThis.fetch;
const fileFetch = async url => {
  { const s = String(url); if (s.startsWith('https://tiles.openfreemap.org/')) { const f = path.join(os.tmpdir(), 'seoulworld-mvt-cache', s.replace(/[^a-z0-9]+/gi, '_')); if (!fs.existsSync(f)) { const r = await __f0(s, { headers: { 'user-agent': 'map-client' } }); if (!r.ok) return { ok: false, status: r.status }; fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); } const b = fs.readFileSync(f); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } }
  const s = String(url).replace(/^file:\/\/.*?\/public\//, '').replace(/^\.?\//, ''), fp = path.join(PUB, s);
  if (s.includes('://') || !fs.existsSync(fp)) return { ok: false, status: 404, json: async () => { throw Error(s); }, arrayBuffer: async () => { throw Error(s); } };
  const b = fs.readFileSync(fp);
  return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b), text: async () => b.toString('utf8') };
};
globalThis.fetch = fileFetch;

// scene: 3x3 regional chunks (korea streamer), worker-built (collider buildings and road surfaces)
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const raws = [];
for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
  assert.ok(!manifest.chunks[`${TX + dx},${TZ + dz}`], 'regional chunk');
  raws.push({ tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw });
}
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
    built.push({ ...r, coll: last.coll, road: last.road });
  }
} finally { delete globalThis.self; globalThis.fetch = fileFetch; }
const coll = new ChunkCollider();
for (const c of built) { coll.setChunk(`${c.tx},${c.tz}`, c.coll); coll.setRoad(`${c.tx},${c.tz}`, c.road); }
const ways = new Map();
for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) === 2 || Math.abs(dz) === 2) { const tx = TX + dx, tz = TZ + dz; ways.set(tx + ',' + tz, decodeChunk((await kr.buildChunk(tx, tz)).raw).roads.map(q => { const pts = []; for (let i = 0; i < q.pts.length; i += 2) pts.push([q.pts[i], q.pts[i + 1]]); return { c: q.c, w: q.w, f: q.flags, o: q.flags >> 1 & 1, bridge: !!(q.flags & 1), pts }; })); }
for (const r of raws) ways.set(r.tx + ',' + r.tz, decodeChunk(r.buf).roads.map(q => { const pts = []; for (let i = 0; i < q.pts.length; i += 2) pts.push([q.pts[i], q.pts[i + 1]]); return { c: q.c, w: q.w, f: q.flags, o: q.flags >> 1 & 1, bridge: !!(q.flags & 1), pts }; }));
let cc = 2;
const streamer = {
  korea: kr, get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { for (let tz = Math.floor((z - r) / CHUNK_SIZE); tz <= Math.floor((z + r) / CHUNK_SIZE); tz++) for (let tx = Math.floor((x - r) / CHUNK_SIZE); tx <= Math.floor((x + r) / CHUNK_SIZE); tx++) yield* ways.get(tx + ',' + tz) || []; },
  roadSegsAround: () => [],
};

globalThis.__game = { hour: 10, weekday: 3, env: { tod: 'day' } };
const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true, camYaw: 0 };
const scene = new THREE.Scene(), env = { tod: 'day' };
// traffic first: with a document it would draw its sign atlas on a canvas
setTrafficMeta(JSON.parse(fs.readFileSync(path.join(PUB, 'data/traffic-meta.json'), 'utf8')));
await loadTrafficPack('models/traffic-pack.fmb');
const ws = JSON.parse(fs.readFileSync(path.join(PUB, 'data/world-static.json'), 'utf8'));
const tcoll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll: tcoll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.onTeleport(st.pos);
// browser stubs for the citizen manager (as scripts/bench-npc-traffic.mjs) and its bundle library (src/lazy-entry.js extMod)
const element = () => ({ style: {}, classList: { toggle() {} }, appendChild() {}, querySelector: element, remove() {}, addEventListener() {}, blur() {} });
globalThis.document = { body: element(), createElement: element, getElementById: () => element(), baseURI: pathToFileURL(PUB).href + '/', activeElement: null };
globalThis.addEventListener = globalThis.removeEventListener = () => {};
globalThis.innerWidth = 1280; globalThis.innerHeight = 720;
for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(globalThis, k, { value: { getItem: () => null, setItem() {} }, configurable: true });
const { DataTexture, RGBAFormat, FloatType, NearestFilter, MeshDepthMaterial } = THREE;
globalThis.__koopLib = { THREE, SEOUL_DONGS: Dist.SEOUL_DONGS, assetUrl, segProj, mkEl, ldJ, svJ, n3, getSh, loadGlbGeometries, wanted, lifeText, FleetSpecs, T3: { DataTexture, RGBAFormat, FloatType, NearestFilter, MeshDepthMaterial } };
const { createNpcManager } = await import('../public/npc/npc.js');
const { farWalkers } = await import('./helpers/far-walkers.mjs');
const { createRegionalCrowd } = await import('../public/npc/regional-crowd.js');
const RC = createRegionalCrowd({}, (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz]);
// a camera for the citizens' out-of-view checks (borrowed people appear only where it does not look)
const camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.3, 3000); camera.position.set(st.pos.x, 1.7, st.pos.z); camera.lookAt(st.pos.x, 1.7, st.pos.z - 10); camera.updateMatrixWorld();
let lowSpec = process.env.NPC_LOW_BOOT === '1';
const npc = createNpcManager(scene, camera, () => null, manifest, () => 0, () => 0, streamer, coll, st, env, { mode: 'clear' }, () => lowSpec, () => {}, farWalkers);
await npc.readyPromise;
// 3) the citizen manager at the scene
let tNpc = 0, nNpc = 0;
// the far street crowd (ambient-crowd.js) is its own tier with its own budget: the citizen budget below is the near tier
let aNpc = 0; const ambT = () => npc.ambient?.spent?.() || 0;
const frames = async (n) => { for (let k = 0; k < n; k++) { const t0 = performance.now(); npc.update(1 / 30, st.pos, env.tod, 'clear'); tNpc += performance.now() - t0; nNpc++; T.update(1 / 30, st.pos, null, null); if (k % 30 === 29) await new Promise(r => setTimeout(r, 1)); } };

const res = {};
for (const [wd, h] of [[3, 14], [3, 20], [5, 20], [3, 23]]) {
  globalThis.__game.weekday = wd; globalThis.__game.hour = h; env.tod = h >= 19 || h < 6 ? 'night' : 'noon';
  await frames(30 * 12);
  tNpc = nNpc = 0; aNpc = ambT(); const ab = farCrowdSampler(ambT);
  // wall: walkers on a wall top chain (c.wy, regional-crowd.js wallLines); wallOff: those within 3 m of it more than 0.3 m off the walkway
  //   height there, or farther out (over a gap to the next piece) more than 1 m below the chain's lowest point
  const wallAt = a => { const c = a.ch, p = c.p, w = c.wy; let b = 1 / 0, y = w[0]; for (let i = 1; i < w.length; i++) { const dx = p[i * 2] - p[i * 2 - 2], dz = p[i * 2 + 1] - p[i * 2 - 1], L2 = dx * dx + dz * dz, t = L2 > 1e-9 ? Math.min(1, Math.max(0, ((a.x - p[i * 2 - 2]) * dx + (a.z - p[i * 2 - 1]) * dz) / L2)) : 0, d = Math.hypot(p[i * 2 - 2] + dx * t - a.x, p[i * 2 - 1] + dz * t - a.z); if (d < b) { b = d; y = w[i - 1] + (w[i] - w[i - 1]) * t; } } a._wd = b; return y; };
  const wallBad = a => { if (a.y == null) return true; const y = wallAt(a); return a._wd <= 3 ? Math.abs(a.y - y) > 0.3 : a.y < Math.min(...a.ch.wy) - 1; };
  let sw = 0, swo = 0;
  let s = 0, s80 = 0, sp = 0, sd = 0, sd80 = 0, n = 0; for (let k = 0; k < 6; k++) { await frames(30); ab.mark(30); const L = npc.crowd.filter(a => !a.ab); s += L.length; s80 += L.filter(a => Math.hypot(a.x - st.pos.x, a.z - st.pos.z) < 80).length; sp += L.filter(a => a.ch?.pr).length; sd += L.filter(a => a.ch?.sand).length; sd80 += L.filter(a => a.ch?.sand && Math.hypot(a.x - st.pos.x, a.z - st.pos.z) < 80).length; const Wl = L.filter(a => a.ch?.wy && a.pts === a.ch.p); sw += Wl.length; swo += Wl.filter(wallBad).length; n++; }
  await settleFarCrowd(ab, () => frames(30), { get: () => [tNpc, nNpc, aNpc], set: (t, n, a) => { tNpc = t; nNpc = n; aNpc = a; } });
  const r = npc.countInView().regional;
  if (h === 20 && wd === 3) { const c = npc.countInView(); console.log('CIV ' + JSON.stringify({ walkNets: c.walkNets, walkChains: c.walkChains, crowdWanted: c.crowdWanted, cands: c.cands, rejected: c.rejected, hidden: c.hidden, active: c.active })); }
  let tx = 0; for (let k = 0; k < 10; k++) { await frames(15); tx += T.agents.filter(q => q.active && !q.off && q.kind === 'taxi' && Math.hypot(q.motion[4] - st.pos.x, q.motion[6] - st.pos.z) < 300).length; }
  const f0 = +RC.at(st.pos.x, st.pos.z, h, 11, undefined).f.toFixed(4);
  res[wd + ' ' + h] = { people: Math.round(s / n), in80: Math.round(s80 / n), prom: Math.round(sp / n), sand: Math.round(sd / n), sand80: Math.round(sd80 / n), wall: Math.round(sw / n), wallOff: Math.round(swo / n), taxi300: +(tx / 10).toFixed(1), ms: +((tNpc - ambT() + aNpc) / nNpc).toFixed(3), amb: ab.ms(), ambTries: ab.windows.length, ambAvg: +((ambT() - aNpc) / nNpc).toFixed(3), f: +r?.f?.toFixed(2), f0, cap: r?.cap, night: r?.night, down: r?.down };
}
console.log('RES ' + JSON.stringify(res));
process.exit(0);
