// [BLDG-A] V80 road traffic and parked cars off rail track beds except at level crossings (gpu-a shots-1214-u ik0/ik1, Iksan station
// 35.9400,126.9460: a national-road-tile road crosses twelve station tracks at grade with cars on them; OSM has no road there).
// Harness of tests/regional-car-free-cities.mjs (copied).
//  1. rail-yards.json (scripts/bake-rail-yard-roads.mjs --check): road pieces crossing 3+ ground tracks; the Iksan yard road among
//     them (10+ crossings); car-free.js: an edge along a yard piece is car-free (also a long edge with a short yard piece), a road
//     crossing a level crossing (state 2, no yard piece within 200 m) is not; no parking on a yard piece
//  2. traffic at Iksan, weekday 08:00, 40 s on the real regional roads: the yard edges are flagged, no car (buses keep routes) drives
//     on them, no car within 3 m of a yard piece unless on an open edge, traffic still runs around
//  3. parked: refreshParked keeps no parked vehicle where scene.userData.railNear.track reports a track bed (PK_BED); the same spot
//     with no bed near keeps them all
//  4. railways.js at Iksan (real rw tiles): segs() gives the ground track segments of a box (for block-yards), and
//     version counts rebuilds; station-halls.json has the Iksan hall (OSM way 407012634, EXTRA point) fronting the town to the east
//     with no drawn track within 60 m in front of it (not the yard to the north)
// Run: node tests/regional-rail-yards.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { loadCarFree } from '../public/traffic-ext/car-free.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const CF = await loadCarFree(), YD = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/traffic-ext/rail-yards.json'), 'utf8'));
const [IX, IZ] = toXZ(35.9405, 126.9455);
// 1) data
{
  const { spawnSync } = await import('node:child_process'), ck = spawnSync(process.execPath, ['scripts/bake-rail-yard-roads.mjs', '--check'], { encoding: 'utf8' });
  assert.equal(ck.status, 0, 'rail-yards.json is what the bake makes: ' + ck.stdout.slice(-200));
  assert.ok(YD.w.length >= 100 && YD.w.every(r => r[0] >= 3 && r.length >= 5), 'yard pieces of 3+ crossings');
  const ik = YD.w.filter(r => Math.hypot(r[1] - IX, r[2] - IZ) < 300);
  assert.ok(ik.some(r => r[0] >= 10), 'the Iksan yard road');
  assert.equal(CF.yards, YD.w.reduce((a, r) => a + (r.length - 3) / 2, 0), 'car-free.js loads the yard pieces');
  const piece = ik.sort((a, b) => b[0] - a[0])[0], P = piece.slice(1);
  assert.equal(CF.edgeCarFree(P), 1, 'an edge along the yard piece is car-free');
  // a long edge: 300 m of straight road either side of the piece
  const ux = P[2] - P[0], uz = P[3] - P[1], ul = Math.hypot(ux, uz), vx = P.at(-2) - P.at(-4), vz = P.at(-1) - P.at(-3), vl = Math.hypot(vx, vz);
  const LONG = [P[0] - ux / ul * 300, P[1] - uz / ul * 300, ...P, P.at(-2) + vx / vl * 300, P.at(-1) + vz / vl * 300];
  assert.equal(CF.edgeCarFree(LONG), 1, 'a long edge with a short yard piece is car-free');
  const off = P.map((v, i) => v + (i % 2 ? ux / ul : -uz / ul) * 80);
  assert.equal(CF.edgeYard(off), 0, 'a parallel road 80 m away is not');
  assert.ok(!CF.parkOk(P[2], P[3]), 'no parking on the yard piece');
  // a level crossing: a ground line point in a road carriageway (state 2) with no yard piece within 200 m
  let lc = null;
  const idx = JSON.parse(fs.readFileSync('public/data/railways.json', 'utf8')).k;
  for (let t = 0; t < idx.length && !lc; t += 2) {
    const f = `public/korea/rw_${idx[t]}_${idx[t + 1]}.json`; if (!fs.existsSync(f)) continue;
    for (const [, a] of JSON.parse(fs.readFileSync(f, 'utf8')).t || []) {
      let x = 0, z = 0, s = 0, pr = null;
      for (let i = 0; i < a.length && !lc; i += 3) { x += a[i]; z += a[i + 1]; s += a[i + 2]; const p = [x / 10, z / 10, s & 3]; if (pr && p[2] === 2 && pr[2] !== 1 && !YD.w.some(r => Math.hypot(r[1] - p[0], r[2] - p[1]) < 200)) lc = [p[0], p[1], p[0] - pr[0], p[1] - pr[1]]; pr = p; }
      if (lc) break;
    }
  }
  assert.ok(lc, 'a level crossing point');
  const ll = Math.hypot(lc[2], lc[3]) || 1, nx = -lc[3] / ll, nz = lc[2] / ll, X0 = [lc[0] - nx * 40, lc[1] - nz * 40, lc[0] + nx * 40, lc[1] + nz * 40];
  assert.equal(CF.edgeYard(X0), 0, 'a level crossing road stays open');
  console.log(`[info] ${YD.w.length} yard pieces; Iksan: ${ik.length} pieces (${ik.map(r => r[0]).join(', ')} crossings); a level crossing kept at ${lc[0].toFixed(0)},${lc[1].toFixed(0)}`);
  console.log('[PASS] 1. rail-yards data and the car-free rule');
}

// 2) traffic on the real regional roads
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
const yardD = (x, z) => { let m = Infinity; for (const r of YD.w) { if (Math.abs(r[1] - x) > 600 || Math.abs(r[2] - z) > 600) continue; for (let i = 1; i + 3 < r.length; i += 2) m = Math.min(m, segD(x, z, r[i], r[i + 1], r[i + 2], r[i + 3])); } return m; };
async function run(X, Z, secs, hour, rail) {
  const full = await chunksAt(X, Z);
  let under = 0; for (const v of full.values()) for (const r of v) if (r.f & 64 && CF.edgeYard(r.pts.flat())) under++;
  const streamer = { get committedCount() { return 1; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: hour < 6 || hour >= 20 ? 'night' : 'noon' }, hour, weekday: 3 };
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  if (rail) scene.userData.railNear = { track: rail };
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  const S = { flagged: 0, along: 0, carOnCf: 0, nearYard: 0, seen: 0, live: 0, parked: 0, samples: [] };
  for (let f = 0; f < secs * 10; f++) {
    T.update(0.1, st.pos, null, null);
    if (f % 10 === 0) await new Promise(r => setTimeout(r, 5));
    if (f < 100 || f % 20) continue;
    const live = T.graph.edges.filter(e => e.kr && !e.dead && e.pts?.length >= 4);
    S.live = Math.max(S.live, live.length);
    for (const e of live) if (Math.hypot(e.mx - X, e.mz - Z) < 500) { if (CF.edgeYard(e.pts) && !e.cf) S.along++; if (e.cf && CF.edgeYard(e.pts)) S.flagged++; }
    for (const a of T.agents) if (a.active && a.edge?.cf && !a.isBus && CF.edgeYard(a.edge.pts)) S.carOnCf++;
    const onLive = (x, z) => live.some(e => { if (e.cf) return false; for (let i = 0; i + 3 < e.pts.length; i += 2) if (segD(x, z, e.pts[i], e.pts[i + 1], e.pts[i + 2], e.pts[i + 3]) < (e.w || 6) / 2 + 1) return true; return false; });
    scene.traverse(o => {
      // vehicle meshes only; buses keep their routes
      if (!o.isInstancedMesh || !/^traffic-/.test(o.name) || /^traffic-(light|road-signs)/.test(o.name) || /Bus|coach/.test(o.name)) return;
      const M = o.instanceMatrix.array;
      for (let i = 0; i < o.count; i++) {
        const x = M[i * 16 + 12], y = M[i * 16 + 13], z = M[i * 16 + 14];
        if (y < -1000 || M[i * 16] === 0 && M[i * 16 + 2] === 0 || Math.hypot(x - X, z - Z) > 400) continue;
        S.seen++;
        if (yardD(x, z) < 3 && !onLive(x, z)) { S.nearYard++; if (S.samples.length < 4) S.samples.push([o.name, Math.round(x), Math.round(z)]); }
      }
    });
  }
  S.parked = T.parked.length; S.under = under;
  T.dispose?.();
  return S;
}
// 2)
{
  const S = await run(IX, IZ, 40, 8, null);
  console.log(`[info] Iksan Wed 08:00: ${S.live} live regional edges, ${S.flagged} yard edge samples flagged (${S.along} unflagged), cars on them ${S.carOnCf}, vehicles within 3 m of a yard piece off open edges ${S.nearYard} ${JSON.stringify(S.samples)}, ${S.seen} vehicle samples`);
  // 게임처럼 도로 표시(f)를 읽으면 익산역 선로를 건너는 길은 지하차도(REGIONAL_UNDERPASS 64)로 따로 놓이고, 선로 바닥의 찻길은
  // 그래프에 남지 않는다. 그래서 막힌 간선이 있거나(바닥 길), 선로 자리의 길이 지하차도뿐인지를 본다. 바닥에 열린 길은 여전히 0이어야 한다.
  console.log(`[info] underpass roads on the yard: ${S.under}`);
  assert.ok((S.flagged > 0 || S.under > 0) && S.along === 0, 'yard edges flagged, or the yard is crossed by underpasses only');
  assert.equal(S.carOnCf, 0, 'no car on a yard edge');
  assert.equal(S.nearYard, 0, 'no car on the yard road');
  assert.ok(S.live > 50 && S.seen > 20, 'traffic still runs around');
  console.log('[PASS] 2. traffic keeps off the Iksan yard road');
}
// 3)
{
  // the busiest roadside parking spot within 1.5 km (the yard itself has none within 170 m)
  const T6 = 6000, q = T6 / 4e4, PK = [];
  for (let tx = Math.floor((IX - 1500) / T6); tx <= Math.floor((IX + 1500) / T6); tx++) for (let tz = Math.floor((IZ - 1500) / T6); tz <= Math.floor((IZ + 1500) / T6); tz++) {
    const f = `public/data/parking-kr/p_${tx}_${tz}.bin`; if (!fs.existsSync(f)) continue; const b = fs.readFileSync(f);
    for (let i = 0, n = b.readUInt32LE(4); i < n; i++) { const o = 8 + i * 6, x = tx * T6 + b.readUInt16LE(o) * q, z = tz * T6 + b.readUInt16LE(o + 2) * q; if (Math.hypot(x - IX, z - IZ) < 1500) PK.push([x, z]); }
  }
  const [PX, PZ] = PK.map(p => [p, PK.filter(r => Math.hypot(r[0] - p[0], r[1] - p[1]) < 120).length]).sort((u, v) => v[1] - u[1] || u[0][0] - v[0][0])[0][0];
  const a = await run(PX, PZ, 12, 21, null), b = await run(PX, PZ, 12, 21, () => [0, 0, 0, 0]), c = await run(PX, PZ, 12, 21, () => null);
  console.log(`[info] parked at ${PX.toFixed(0)},${PZ.toFixed(0)} (${Math.hypot(PX - IX, PZ - IZ).toFixed(0)} m from the yard) at 21:00: ${a.parked} without track data, ${c.parked} with no bed near, ${b.parked} where every spot is a bed`);
  assert.ok(a.parked > 0 && c.parked === a.parked && b.parked === 0, 'parked vehicles kept off track beds');
  console.log('[PASS] 3. parked vehicles off track beds');
}
// 4)
{
  const H = JSON.parse(fs.readFileSync('public/props-ext/station-halls.json', 'utf8')).s.find(r => r[0] === '익산');
  assert.ok(H && H[12] === 407012634, 'the Iksan station hall');
  // its front faces the town (east, the road at ik3 35.9405,126.9472), not the yard (bldg-d probe): outward normal east, no track
  // within 60 m in front of the edge midpoint
  { const F = H[3], n = F.length / 2, i = H[4], ax = F[2 * i], az = F[2 * i + 1], bx = F[2 * ((i + 1) % n)], bz = F[2 * ((i + 1) % n) + 1], L = Math.hypot(bx - ax, bz - az);
    let nx = (bz - az) / L, nz = -(bx - ax) / L; const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    const pin = (x, z) => { let c = false; for (let a = 0, b = n - 1; a < n; b = a++) { const xi = F[2 * a], zi = F[2 * a + 1], xj = F[2 * b], zj = F[2 * b + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
    if (pin(mx + nx, mz + nz)) { nx = -nx; nz = -nz; }
    assert.ok(nx > 0.7, `the Iksan front faces east (normal ${nx.toFixed(2)},${nz.toFixed(2)})`);
    H.front = [mx, mz, nx, nz]; }
  globalThis.window = globalThis; globalThis.document = { baseURI: 'file://' + path.join(ROOT, 'public') + '/' };
  const f0 = globalThis.fetch;
  globalThis.fetch = async url => { const s = String(url).replace('file://' + path.join(ROOT, 'public') + '/', '').replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s); if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } return { ok: false, status: 404 }; };
  globalThis.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 0); globalThis.cancelAnimationFrame = id => clearTimeout(id); globalThis.__game = { env: { tod: 'noon' } };
  const { createRailways } = await import('../public/props-ext/railways.js'), sc = new THREE.Scene(), rw = createRailways({ THREE }, sc, () => 40);
  assert.equal(rw.version, 0, 'version 0 before the first build');
  for (let k = 0; k < 1500 && !rw.version; k++) { rw.update(IX, IZ); await new Promise(r => setTimeout(r, 5)); }
  const sg = rw.segs(IX - 100, IZ - 100, IX + 100, IZ + 100);
  { const [mx, mz, nx, nz] = H.front; for (let d = 2; d <= 60; d += 2) assert.ok(!rw.trackNear(mx + nx * d, mz + nz * d, 3), `no track ${d} m in front of the Iksan hall`); }
  console.log(`[info] railways at Iksan: version ${rw.version}, ${sg.length} ground track segments in a 200 m box`);
  assert.ok(rw.version >= 1 && sg.length >= 20 && sg.every(q => q.length === 4 && q.every(Number.isFinite)), 'ground segments near the yard');
  rw.dispose(); globalThis.fetch = f0;
  console.log('[PASS] 4. railways segs() and version for block-yards; the Iksan hall');
}
console.log('=== REGIONAL RAIL YARDS TESTS PASSED ===');
process.exit(0);
