// [BLDG-B] Hahoe folk village, Andong: no cars in the village lanes, brighter low lamps (gpu-a shots-1215-e hh0 to hh4 at 20 h: 9 to 20
// cars within 150 m driving the lanes with headlights; the lamps give almost no light on the ground)
//   node tests/regional-hahoe-car-free.mjs
//  1. public/traffic-ext/car-free.js takes the lanes of public/props/village-walks.json as car-free lines (indexed apart: the downtown
//     lines and rail yards answer as before); a lane within 35 m of each shot point
//  2. traffic on the real regional roads, Wednesday 20:00, 40 s at hh0 and hh2: edges along the lanes flagged, no car on a flagged edge,
//     no vehicle but a bus within 10 m of a lane unless on an open edge crossing it; 45 or fewer vehicle samples within 150 m (15 frames;
//     666 and 844 before)
//  3. public/props/open-lamps.js: village lamps are kind 'vil' with an 11 x 9 m pool (down to 0.3 on uneven ground) and a second
//     pool of 0.55 its size on the same spot; with the real ground heights every lamp within 80 m of each shot point has a pool
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { createCarFree, loadCarFree } from '../public/traffic-ext/car-free.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const SPOTS = [['hh0', 36.5390, 128.5180], ['hh1', 36.5398, 128.5172], ['hh2', 36.5383, 128.5188], ['hh3', 36.5395, 128.5192], ['hh4', 36.5385, 128.5168]];
const rj = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
// 1
const CF = await loadCarFree();
{
  assert.ok(CF.village > 200, `village lane segments ${CF.village}`);
  const C0 = createCarFree(rj('public/traffic-ext/car-free.json'), rj('public/traffic-ext/rail-yards.json'));
  assert.equal(CF.segs, C0.segs); assert.equal(CF.yards, C0.yards);
  for (const [la, lo] of [[37.87896, 127.72676], [36.63439, 127.48913], [35.9400, 126.9460]]) { const [x, z] = toXZ(la, lo); assert.equal(CF.near(x, z, 10), C0.near(x, z, 10)); assert.equal(CF.parkOk(x, z), C0.parkOk(x, z)); }
  for (const [id, la, lo] of SPOTS) { const [x, z] = toXZ(la, lo); assert.ok(CF.near(x, z, 35), `${id}: a car-free lane within 35 m`); assert.ok(!C0.near(x, z, 35)); }
  console.log(`[PASS] 1. ${CF.village} village lane segments car-free; downtown lines and yards unchanged`);
}

// 3 (before the traffic harness swaps fetch)
{
  const sp = await import('../src/street-props.js');
  const OL = (await import('../public/props/open-lamps.js')).make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring, hash: sp.hash });
  assert.deepEqual(OL.SIZE, { plaza: [9, 9], path: [8, 6], vil: [11, 9] }); assert.equal(OL.VIL_IN, 0.55);
  const flat = () => 5, it = k => ({ x: 0, z: 0, yaw: 0.3, k });
  assert.deepEqual([OL.poolAt(flat, it('vil')).sx, OL.poolAt(flat, it('vil')).sz], [11, 9]);
  assert.deepEqual([OL.poolAt(flat, it('path')).sx, OL.poolAt(flat, it('path')).sz], [8, 6]);
  // a slope of 0.105 m per metre: the ring of the 0.45 street pool reaches 3.44 m along it (0.36 m up, over the 0.35 tolerance); the
  //   0.3 village pool reaches 3.15 m (0.33 m)
  const slope = (x, z) => 5 + 0.105 * x;
  assert.equal(OL.poolAt(slope, it('path')), null, 'the street pool does not fit');
  assert.ok(Math.abs(OL.poolAt(slope, it('vil')).sx - 3.3) < 1e-9, 'the village pool shrinks to 0.3');
  const src = fs.readFileSync('public/props/open-lamps.js', 'utf8');
  assert.match(src, /lamp\(x, z, dz, -dx, 3, 0\.5, 0\.1, 'vil'\)/, 'village lamps are kind vil');
  assert.match(src, /it\.k === 'vil' && pools\.count < LMAX\) pools\.setMatrixAt\(pools\.count\+\+, [^\n]*VIL_IN/, 'the second pool');
  console.log('[PASS] 3. village pools 11 x 9 m (down to 0.3) with a 0.55 core');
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
  const S = { in150: 0, along: 0, flagged: 0, carOnCf: 0, busOnCf: 0, onCf: 0, eye: 0, seen: 0, live: 0, samples: [] };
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
        if (Math.hypot(x - X, z - Z) < 150) S.in150++;
        if (Math.hypot(x - X, z - Z) < 8 && !onLive(x, z)) { S.eye++; if ((S.eyeS ||= []).length < 4) S.eyeS.push([o.name, +x.toFixed(1), +z.toFixed(1), +Math.hypot(x - X, z - Z).toFixed(1), +y.toFixed(1)]); }
        if (CF.near(x, z, 10) && !onLive(x, z)) { S.onCf++; if (S.samples.length < 5) S.samples.push([o.name, Math.round(x), Math.round(z)]); }
      }
    });
  }
  S.T = T; S.X = X; S.Z = Z;
  return S;
}
const res = [];
for (const [id, la, lo] of SPOTS.filter(s => s[0] === 'hh0' || s[0] === 'hh2')) {
  const S = await run(la, lo, 40, 20, 3);
  console.log(`[info] ${id} Wed 20:00: ${S.live} live edges, ${S.flagged} flagged near (${S.along} along a lane unflagged), cars on flagged ${S.carOnCf} (buses ${S.busOnCf}), vehicle samples in 150 m ${S.in150}, in 250 m ${S.seen}, on lanes ${S.onCf} ${JSON.stringify(S.samples)}`);
  res.push([id, S]);
}
for (const [id, S] of res) {
  assert.ok(S.flagged > 0 && S.along === 0, `${id}: lane edges flagged (${S.flagged}, ${S.along} not)`);
  assert.equal(S.carOnCf, 0, `${id}: no car on a lane edge`);
  assert.equal(S.onCf, 0, `${id}: no vehicle on a village lane`);
  // 15 sample frames; before the lanes were car-free 666 (hh0) and 844 (hh2)
  assert.ok(S.in150 <= 45, `${id}: vehicle samples within 150 m ${S.in150}`);
}
console.log(`[PASS] 2. traffic: ${res.map(([n, S]) => `${n} ${S.flagged} lane edges car-free, ${S.in150} vehicle samples within 150 m`).join('; ')}`);
for (const [, S] of res) S.T.dispose?.();
process.exit(0);
