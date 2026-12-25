// [BLDG-A] V73 car-free streets of Cheongju Seongan-gil and Chuncheon Myeongdong (gpu-a shots-1214-l: 4-lane traffic and parked cars on
// the shopping streets). scripts/bake-car-free-streets.mjs adds two estimated downtown circles; the ways are OSM pedestrian and living
// streets (OSM API v0.6 map call per zone). Harness of tests/regional-car-free-streets.mjs (copied):
//  1. data: both zones listed, 10+ ways each, the Seongan-ro (36.63439,127.48913) and Jungang-ro (36.63856,127.48878) pedestrian streets and
//     Myeongdong-gil (37.87896,127.72676, 37.87762,127.72508) within 3 m of a car-free line; the six V64 zones keep their 75 ways
//  2. traffic on the real regional roads, Friday 21:00, 40 s at Seongan-ro and at Myeongdong-gil mid-street (37.87837,127.72602;
//     37.87896,127.72676 is at an open crossing road where taxis pass 5 m away): edges along the lines flagged, no car
//     on a flagged edge, no vehicle but a bus within 10 m of a car-free line (parking is refused within 7 m; these streets are narrow, and
//     an OSM parking lot car stands 14.1 m off Myeongdong-gil at 66117,-34624) unless on an open edge crossing it, none within 8 m of
//     the eye unless on an open edge (Myeongdong's grid crosses open roads every few tens of metres), traffic still runs around
// Run: node tests/regional-car-free-cities.mjs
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
// 1) data
const CF = await loadCarFree(), DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/traffic-ext/car-free.json'), 'utf8'));
{
  const zs = Object.fromEntries(DATA.zones.map(([id, la, lo, r]) => [id, [...toXZ(la, lo), r]]));
  assert.ok(zs['cheongju-seongan'] && zs['chuncheon-myeongdong'], 'the two V73 zones');
  const inZ = (r, [x, z, R]) => { for (let i = 1; i < r.length; i += 2) if (Math.hypot(r[i] - x, r[i + 1] - z) < R) return true; return false; };
  const per = Object.fromEntries(Object.entries(zs).map(([id, c]) => [id, DATA.w.filter(r => inZ(r, c)).length]));
  console.log(`[info] ways per zone ${JSON.stringify(per)}`);
  assert.ok(per['cheongju-seongan'] >= 10 && per['chuncheon-myeongdong'] >= 10, 'ways in both new zones');
  const OLD = ['daegu-dongseong', 'busan-nampo', 'busan-seomyeon', 'gwangju-chungjang', 'daejeon-eunhaeng', 'ulsan-seongnam'];
  assert.equal(DATA.w.filter(r => OLD.some(id => inZ(r, zs[id]))).length, 75, 'the V64 zones keep their 75 ways');
  for (const [la, lo, what] of [[36.63439, 127.48913, 'Seongan-ro'], [36.63856, 127.48878, 'Jungang-ro'], [37.87896, 127.72676, 'Myeongdong-gil'], [37.87762, 127.72508, 'Myeongdong-gil south']]) { const [x, z] = toXZ(la, lo); assert.ok(CF.near(x, z, 3), `${what} is car-free`); }
  console.log(`[PASS] 1. data: ${per['cheongju-seongan']} ways at Seongan-gil, ${per['chuncheon-myeongdong']} at Myeongdong, the V64 zones unchanged`);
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
async function run(la, lo, secs, hour, wd) {
  const [X, Z] = toXZ(la, lo), full = await chunksAt(X, Z);
  const streamer = { get committedCount() { return 1; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: hour < 6 || hour >= 20 ? 'night' : 'noon' }, hour, weekday: wd };
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  const S = { along: 0, flagged: 0, carOnCf: 0, busOnCf: 0, onCf: 0, eye: 0, seen: 0, live: 0, samples: [] };
  for (let f = 0; f < secs * 10; f++) {
    T.update(0.1, st.pos, null, null);
    if (f % 10 === 0) await new Promise(r => setTimeout(r, 5));
    if (f < 100 || f % 20) continue;
    const live = T.graph.edges.filter(e => e.kr && !e.dead && e.pts?.length >= 4);
    S.live = Math.max(S.live, live.length);
    // an edge along a car-free line (by the module's own rule) that is not flagged; flagged edges near the shot
    for (const e of live) if (Math.hypot(e.mx - X, e.mz - Z) < 400) { if (CF.edgeCarFree(e.pts) && !e.cf) S.along++; if (e.cf) S.flagged++; }
    for (const a of T.agents) if (a.active && a.edge?.cf) a.isBus ? S.busOnCf++ : S.carOnCf++;
    const onLive = (x, z) => live.some(e => { if (e.cf) return false; for (let i = 0; i + 3 < e.pts.length; i += 2) if (segD(x, z, e.pts[i], e.pts[i + 1], e.pts[i + 2], e.pts[i + 3]) < (e.w || 6) / 2 + 1) return true; return false; });
    scene.traverse(o => {
      // vehicle meshes only (not the signal poles, lamps, road signs, debris or bus doors)
      // (buses keep their routes along car-free streets: bus meshes left out)
      if (!o.isInstancedMesh || !/^traffic-/.test(o.name) || /^traffic-(light|road-signs)/.test(o.name) || /Bus|coach/.test(o.name)) return;
      const M = o.instanceMatrix.array;
      for (let i = 0; i < o.count; i++) {
        const x = M[i * 16 + 12], y = M[i * 16 + 13], z = M[i * 16 + 14];
        if (y < -1000 || M[i * 16] === 0 && M[i * 16 + 2] === 0 || Math.hypot(x - X, z - Z) > 250) continue;
        S.seen++;
        if (Math.hypot(x - X, z - Z) < 8 && !onLive(x, z)) { S.eye++; if ((S.eyeS ||= []).length < 4) S.eyeS.push([o.name, +x.toFixed(1), +z.toFixed(1), +Math.hypot(x - X, z - Z).toFixed(1), +y.toFixed(1)]); }
        if (CF.near(x, z, 10) && !onLive(x, z)) { S.onCf++; if (S.samples.length < 5) S.samples.push([o.name, Math.round(x), Math.round(z)]); }
      }
    });
  }
  S.T = T; S.X = X; S.Z = Z;
  return S;
}
const res = [];
for (const [name, la, lo] of [['cheongju-seongan 36.63439,127.48913', 36.63439, 127.48913], ['chuncheon-myeongdong 37.87837,127.72602', 37.87837, 127.72602], ['incheon-art-platform 37.47292,126.62000', 37.47292, 126.62]]) {
  const S = await run(la, lo, 40, 21, 5);
  console.log(`[info] ${name} Fri 21:00: ${S.live} live regional edges, ${S.flagged} flagged car-free near the shot (${S.along} along a line unflagged), car samples on flagged edges ${S.carOnCf} (buses ${S.busOnCf}), ${S.seen} vehicle samples in 250 m; vehicles on car-free streets ${S.onCf} ${JSON.stringify(S.samples)}, at the eye ${S.eye} ${JSON.stringify(S.eyeS || [])}`);
  res.push([name, S]);
}
for (const [name, S] of res) {
  assert.ok(S.flagged > 0 && S.along === 0, `${name}: edges along car-free streets flagged (${S.flagged}, ${S.along} not)`);
  assert.equal(S.carOnCf, 0, `${name}: no car on a car-free edge`);
  assert.equal(S.onCf, 0, `${name}: no vehicle on a car-free street`);
  assert.equal(S.eye, 0, `${name}: no vehicle at the eye`);
  assert.ok(S.live > 50 && S.seen > 20, `${name}: traffic still runs around (${S.live} edges, ${S.seen} samples)`);
}
console.log(`[PASS] 2. traffic: ${res.map(([n, S]) => `${n.split(' ')[0]} ${S.live} edges (${S.flagged} car-free), 0 cars on them, 0 vehicles on car-free streets or at the eye`).join('; ')}`);
console.log('=== REGIONAL CAR-FREE CITIES TESTS PASSED ===');
process.exit(0);
