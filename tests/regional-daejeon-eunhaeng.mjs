import { CITIZEN_MS, AMBIENT_MS } from './helpers/crowd-budget.mjs';
import { sampled } from './helpers/coverage.mjs';
// [BLDG-B] Daejeon Eunhaeng-dong (lead request 2026-12-13): the pedestrian streets with evening crowds and no through traffic, as Cheongju
// Seongan-gil, and the Jungang-ro underground mall exits
//   node tests/regional-daejeon-eunhaeng.mjs
//  1. public/traffic-ext/car-free-more.json: the bake reproduces it; streets and w stay Chungjang-ro's; streetsMore ['eunhaeng'], wMore the
//     Eunhaeng pieces more than AWAY m from car-free.json's lines (the east lane 36.3304..36.3309,127.4317..127.4320 among them); car-free.js
//     takes them (that lane car-free, before not); other places answer as before
//  2. public/npc/regional-crowd.js: PED_WALKS_EXTRA 'Eunhaeng-dong' (the street's pedestrian lines and the wMore rows), at() names the
//     street 10 to 22 h; VISIT_SITES_MORE 'Eunhaeng-dong' 10 to 19 h dayN 48, nightN 160 to 22 h (floorAt); npc.js and shop-fronts.js read
//     the wMore rows
//  3. public/props-ext/mall-exits.json (scripts/bake-mall-exits.mjs, ESTIMATED): reproduced; 6 exits on both pavements of Jungang-ro,
//     est 1, no number; each out of buildings, off every carriageway; metro-entrances.js places them with the station exits (mouths on
//     scene.userData.mx, no plate); without the file the station exits only
//  4. createMetroFlow at the mall exits on a Wednesday at 20 h: people come up out of them and go down into them
//  5. traffic at the street (Wednesday 14 and 20 h, 40 s): every regional edge on the street car-free, no car on an open street edge
//  6. the crowd (child runs of tests/regional-beach-nights.mjs): on the street 6+ within 80 m at 20 h and 8+ at 14 h, 8+ walking down
//     the street chains at 20 h, quiet at 23 h
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { decodeChunk as decodeRaw } from '../src/chunk-decode.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
import { PED_STREETS } from '../public/props/ped-streets-data.js';
import { createCarFree } from '../public/traffic-ext/car-free.js';
import * as RC from '../public/npc/regional-crowd.js';

const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const rj = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const segQ = (x, z, ax, az, bx, bz) => { const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / l2)); return Math.hypot(x - ax - vx * t, z - az - vz * t); };
const PS = PED_STREETS.p.filter(q => q[6] === 3);
const onStreet = (x, z, m) => PS.some(([px, pz, yaw, len, hw]) => { const ux = Math.sin(yaw), uz = Math.cos(yaw), dx = x - px, dz = z - pz; return Math.abs(dx * ux + dz * uz) <= len / 2 + m && Math.abs(-dx * uz + dz * ux) <= hw + m; });
const STREET = [['eh0', 36.32871, 127.42804], ['eh1', 36.32797, 127.42847]], LANE = [36.33062, 127.43187];
const CF = rj('public/traffic-ext/car-free.json'), CFM = rj('public/traffic-ext/car-free-more.json');
// 1
{
  execFileSync(process.execPath, ['scripts/bake-car-free-more.mjs', '--check'], { stdio: 'pipe' });
  assert.deepEqual(CFM.streets, ['chungjang']); assert.deepEqual(CFM.streetsMore, ['eunhaeng']);
  // scripts/bake-car-free-more.mjs AWAY (importing the script would run the bake)
  const AWAY = 4;
  assert.ok(fs.readFileSync('scripts/bake-car-free-more.mjs', 'utf8').includes('export const AWAY = 4;'));
  let m = 0;
  for (const r of CFM.wMore) {
    assert.equal(r[0], 0);
    // the pieces' middles (a piece is up to 4 m, so its ends can come 2 m closer)
    for (let i = 3; i + 1 < r.length; i += 2) { const x = (r[i - 2] + r[i]) / 2, z = (r[i - 1] + r[i + 1]) / 2; assert.ok(!CF.w.some(q => { for (let k = 3; k < q.length; k += 2) if (segQ(x, z, q[k - 2], q[k - 1], q[k], q[k + 1]) < AWAY - 2) return true; return false; }), 'wMore away from car-free.json lines'); }
    for (let i = 3; i < r.length; i += 2) m += Math.hypot(r[i] - r[i - 2], r[i + 1] - r[i - 1]);
  }
  assert.ok(m >= 40, `wMore ${m.toFixed(0)} m`);
  const Y = rj('public/traffic-ext/rail-yards.json'), V = rj('public/props/village-walks.json');
  const C1 = createCarFree(CF, Y, V, CFM), C0 = createCarFree(CF, Y, V, { ...CFM, wMore: [] });
  const [lx, lz] = toXZ(...LANE);
  assert.ok(C1.near(lx, lz, 3) && !C0.near(lx, lz, 3), 'the east lane car-free now, not before');
  for (const [la, lo] of [[35.1500, 126.9140], [36.63439, 127.48913], [35.9400, 126.9460], [35.8698, 128.5938], [36.5390, 128.5180], [36.3290, 127.4250]]) { const [x, z] = toXZ(la, lo); assert.equal(C1.near(x, z, 10), C0.near(x, z, 10)); assert.equal(C1.parkOk(x, z), C0.parkOk(x, z)); }
  console.log(`[PASS] 1. car-free-more.json wMore: ${CFM.wMore.length} Eunhaeng rows, ${m.toFixed(0)} m, the east lane car-free`);
}
// 2
{
  assert.deepEqual(RC.PED_WALKS_EXTRA.find(q => q[0] === 'Eunhaeng-dong'), ['Eunhaeng-dong', 36.3290, 127.4300, 450, [0]]);
  assert.deepEqual(RC.VISIT_SITES_MORE.find(q => q[0] === 'Eunhaeng-dong'), ['Eunhaeng-dong', 36.3285, 127.4283, 400, 10, 19, 48, 160]);
  const PL = RC.pedLines([...CF.w, ...CFM.w, ...CFM.wMore], O);
  for (const [id, la, lo] of STREET) { const [x, z] = toXZ(la, lo); assert.ok(PL.some(l => l.P.some(([px, pz], i) => i && segQ(x, z, l.P[i - 1][0], l.P[i - 1][1], px, pz) < 6)), `${id} on a street line`); }
  const [lx, lz] = toXZ(...LANE); assert.ok(PL.some(l => l.P.some(([px, pz], i) => i && segQ(lx, lz, l.P[i - 1][0], l.P[i - 1][1], px, pz) < 6)), 'the east lane walked');
  const R = RC.createRegionalCrowd({}, toXZ), [x, z] = toXZ(...STREET[0].slice(1));
  assert.equal(R.at(x, z, 20, 11, undefined).ped, 'Eunhaeng-dong'); assert.equal(R.at(x, z, 23, 11, undefined).ped, null);
  assert.equal(R.floorAt(x, z, 20), 160); assert.equal(R.floorAt(x, z, 23), 0); assert.ok(R.floorAt(x, z, 13) >= 40, 'day floor');
  const npc = fs.readFileSync('public/npc/npc.js', 'utf8'), sf = fs.readFileSync('public/props/shop-fronts.js', 'utf8'), cfj = fs.readFileSync('public/traffic-ext/car-free.js', 'utf8');
  assert.ok(npc.includes('m.pedLines(cfm?.wMore, manifest.origin)') && sf.includes("...(cfm?.wMore || [])") && cfj.includes("...(more?.wMore || [])"), 'wMore wiring');
  console.log(`[PASS] 2. ${PL.length} pedestrian lines; street named 10 to 22 h; floors day ${R.floorAt(x, z, 13)}, 20 h 160`);
}
// 3, 4
{
  execFileSync(process.execPath, ['scripts/bake-mall-exits.mjs', '--check'], { stdio: 'pipe' });
  const ME = rj('public/props-ext/mall-exits.json'), RM = rj('public/props-ext/regional-metro.json');
  assert.match(ME.source, /ESTIMATED.*ODbL/); assert.deepEqual(ME.malls, ['Jungang-ro underground mall']);
  assert.equal(ME.e.length, 6, 'six exits');
  const origFetch = globalThis.fetch, ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  globalThis.fetch = async url => { const s = String(url); if (s.endsWith('korea-overview.bin')) return { ok: true, arrayBuffer: async () => ab(fs.readFileSync('public/data/korea-overview.bin')) }; if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => rj('public/data/korea-atlas.json') }; const i = s.indexOf('korea/'); if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; return { ok: true, status: 200, arrayBuffer: async () => ab(fs.readFileSync(fp)) }; } return { ok: false, status: 404 }; };
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  const [cx, cz] = toXZ(36.3294, 127.4277), tx = Math.floor(cx / 500), tz = Math.floor(cz / 500), roads = [], bl = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const d = decodeRaw((await kr.buildChunk(tx + i, tz + j)).raw); roads.push(...d.roads); bl.push(...d.buildings); }
  globalThis.fetch = origFetch;
  const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  for (const [si, x, z, yd, ref, est] of ME.e) {
    assert.ok(si === -1 && ref === '' && est === 1, 'no station, no number, estimated');
    assert.ok(Math.abs(((yd + 245) % 180 + 180) % 180 - 0) < 8 || Math.abs(((yd + 245) % 180 + 180) % 180 - 180) < 8, `along Jungang-ro (yaw ${yd})`);
    assert.ok(!bl.some(b => pip(x, z, b.pts)), 'out of buildings');
    for (const q of roads) if (q.c <= 5) for (let i = 0; i + 3 < q.pts.length; i += 2) assert.ok(segQ(x, z, q.pts[i], q.pts[i + 1], q.pts[i + 2], q.pts[i + 3]) >= q.w / 2 + 0.5 - 1e-6, 'off the carriageways');
  }
  // metro-entrances.js with the file and without
  const ent = async withMall => {
    const scene = new THREE.Scene(), prev = globalThis.document, pf = globalThis.fetch;
    globalThis.document = { baseURI: new URL('../public/', import.meta.url).href };
    globalThis.fetch = async u => { const s = String(u); if (s.endsWith('regional-metro.json')) return { ok: true, json: async () => RM }; if (s.endsWith('subway-meta.json')) return { ok: true, json: async () => rj('public/data/subway-meta.json') }; if (s.endsWith('mall-exits.json')) return withMall ? { ok: true, json: async () => ME } : { ok: false, status: 404, json: async () => null }; return { ok: false, status: 404 }; };
    const { createMetroEntrances } = await import('../public/props-ext/metro-entrances.js');
    const me = createMetroEntrances({ THREE }, scene, () => 0);
    for (let k = 0; k < 20 && !scene.userData.mx; k++) { await new Promise(r => setTimeout(r, 10)); me.update(cx, cz); }
    globalThis.document = prev; globalThis.fetch = pf;
    const mx = scene.userData.mx || []; me.dispose(); return mx;
  };
  const a = await ent(true), b = await ent(false), mall = a.filter(m => m.name === '' && !m.ref && m.est);
  assert.equal(a.length - b.length, 6, `the six mall exits placed with the station exits (${b.length} -> ${a.length})`);
  assert.equal(mall.length, 6); assert.ok(mall.every(m => m.name === '' && Math.abs(Math.hypot(m.mx - m.x, m.mz - m.z) - 2.6) < 1e-6), 'stair mouths 2.6 m in front');
  console.log(`[PASS] 3. mall-exits.json: 6 estimated exits off roads and buildings; metro-entrances ${b.length} -> ${a.length} near the street`);
  // 4: the flow at the mall exits, player by the middle pair, Wednesday 20 h (no walking update here: one heading into a mouth (st) is
  //   taken as arrived)
  const F = RC.createMetroFlow(), crowd = Array.from({ length: 40 }, (_, i) => ({ x: cx + 100 + i, z: cz + 100, y: 0, pts: [cx + 100 + i, cz + 100, cx + 101 + i, cz + 100], vi: 0, d: 1 }));
  const [px, pz] = [mall[2].x, mall[2].z], ctx = { unseen: () => true, px, pz, h: 20, wkEnd: false };
  for (let t = 0; t < 120; t += 0.1) { F.frame(0.1, t, mall, crowd, ctx); for (const p of crowd) if (p.st) p.ab = 1; }
  assert.ok(F.stats.up > 0 && F.stats.down > 0, `people up ${F.stats.up} and down ${F.stats.down} at the mall exits`);
  F.frame(0.1, 200, [], [], ctx);
  console.log(`[PASS] 4. mall exit flow at 20 h, 120 s: ${F.stats.up} up, ${F.stats.down} down`);
}
// 5) traffic on the real regional roads
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const TM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(TM);
await loadTrafficPack('models/traffic-pack.fmb');
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const chunksAt = async (X, Z, R = 3) => {
  const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), m = new Map();
  for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw); m.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  return m;
};
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
async function run(la, lo, secs, hour, wd) {
  const [X, Z] = toXZ(la, lo), full = await chunksAt(X, Z);
  const streamer = { get committedCount() { return 1; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: hour < 6 || hour >= 20 ? 'night' : 'noon' }, hour, weekday: wd };
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  const S = { on: 0, onOpen: 0, edges: 0, edgesCf: 0, near: 0, frames: 0 };
  for (let f = 0; f < secs * 10; f++) {
    T.update(0.1, st.pos, null, null);
    if (f % 10 === 0) await new Promise(r => setTimeout(r, 5));
    if (f < 100 || f % 20) continue;
    S.frames++;
    if (S.frames === 1) { const E = T.graph.edges.filter(e => e.kr && !e.dead && e.pts?.length >= 4 && onStreet(e.mx, e.mz, 2)); S.edges = E.length; S.edgesCf = E.filter(e => e.cf).length; }
    for (const a of T.agents) {
      if (!a.active || !a.edge || a.isBus) continue;
      if (Math.hypot(a.motion[4] - X, a.motion[6] - Z) < 300) S.near++;
      if (onStreet(a.motion[4], a.motion[6], 1)) { S.on++; if (!a.edge.cf && onStreet(a.edge.mx, a.edge.mz, 2)) S.onOpen++; }
    }
  }
  S.T = T; S.X = X; S.Z = Z;
  return S;
}
const res = [];
for (const h of [14, 20]) { const S = await run(36.32797, 127.42847, 40, h, 3); res.push([h, S]); console.log(`[info] Wed ${h}:00: street edges ${S.edges} (car-free ${S.edgesCf}); car samples on the street ${S.on}, on an open street edge ${S.onOpen}; within 300 m ${S.near}`); }
for (const [h, S] of res) { assert.ok(S.edges >= 10 && S.edgesCf === S.edges, `${h} h: every street edge car-free (${S.edgesCf} of ${S.edges})`); assert.equal(S.onOpen, 0, `${h} h: no car on an open street edge`); assert.ok(S.near > 100, 'traffic around'); }
console.log(`[PASS] 5. traffic: ${res.map(([h, S]) => `${h} h ${S.edgesCf}/${S.edges} street edges car-free, ${S.onOpen} cars on open street edges`).join('; ')}`);
for (const [, S] of res) S.T.dispose?.();
// 6
const crowd = [];
// The geometry checks above still visit both ends of the same street.
const sites = sampled ? STREET.slice(0, 1) : STREET;
for (const [id, la, lo] of sites) {
  const r = spawnSync(process.execPath, ['tests/regional-beach-nights.mjs', String(la), String(lo)], { encoding: 'utf8', maxBuffer: 1 << 26 }), m = /^RES (.*)$/m.exec(r.stdout || '');
  assert.ok(m, `${id} crowd: ${(r.stderr || '').slice(-1500)}`);
  const R = JSON.parse(m[1]);
  console.log(id, r.stdout.match(/^COLD .+$/m)?.[0], 'near/far ms',
    Object.entries(R).map(([hour, v]) => hour + '=' + v.ms + '/' + v.amb).join(', '));
  for (const k of ['3 20', '5 20']) { assert.ok(R[k].in80 >= 6, `${id} ${k}: ${R[k].in80} within 80 m`); assert.ok(R[k].prom >= 8, `${id} ${k}: ${R[k].prom} on the street chains`); }
  assert.ok(R['3 14'].in80 >= 8, `${id} 14 h: ${R['3 14'].in80}`); assert.ok(R['3 23'].in80 <= 3, `${id}: quiet at 23 h`);
  for (const v of Object.values(R)) assert.ok(v.ms < CITIZEN_MS && !(v.amb >= AMBIENT_MS), `${id}: ${v.ms} ms a frame (far crowd ${v.amb} ms, own budget ${AMBIENT_MS})`);
  crowd.push(`${id} 14 h ${R['3 14'].in80}, 20 h ${R['3 20'].in80} within 80 m (${R['3 20'].prom} on the street chains)`);
}
console.log('[PASS] 6. crowd: ' + crowd.join(', '));
console.log('=== REGIONAL DAEJEON EUNHAENG TESTS PASSED ===');
process.exit(0);
