// [BLDG-A] V51 regional container truck trips (public/traffic-ext/freight.js portTrip, src/traffic/index.js chooseNextEdge,
//   public/data/port-freight.json from scripts/bake-port-freight.mjs, OSM ODbL; estimated):
//   1) anchors: terminals at Busan New Port and Gamman (OSM port areas of 10 ha or more inside the port circles), exit ICs on the
//      corridors, nothing outside the circles, estimated flag; bake --check when the raw OSM file is present.
//   2) trips: a truck at a terminal leaves for an IC 1.5 km or more away, at the IC it turns back to a terminal, and so on;
//      all 6 slots run at noon, 2 of 6 at 02:00.
//   3) Gamman pier and Busan New Port at noon, 400 s: active container trucks have a trip (90 % or more of samples: one placed before
//      the anchor file arrived gets it at its next junction), get closer to their target on most samples (1 s apart), both directions run, stays on regional c 0..2 roads; at 21:00 (after the day hours, while general traffic is still
//      dense: main ran 4 a frame there) at most 2 a frame, fewer than at noon.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { createFreight, PORT_LL } from '../public/traffic-ext/freight.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const TM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(TM);
await loadTrafficPack('models/traffic-pack.fmb');

// 1) anchors
const PF = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/port-freight.json'), 'utf8'));
const M = 111320, dist = (a, b, c, d) => Math.hypot((a - c) * M, (b - d) * M * Math.cos(a * Math.PI / 180));
assert.equal(PF.estimated, true, 'port-freight.json estimated');
assert.ok(/OpenStreetMap/.test(PF.source), 'port-freight.json source');
const byPort = [0, 1, 2].map(p => PF.terminals.filter(t => t[3] === p).length);
assert.ok(byPort[0] >= 2 && byPort[2] >= 1, `terminals at New Port and Gamman ${byPort.join('/')}`);
for (const [la, lo, ha, p] of PF.terminals) assert.ok(ha >= 10 && dist(la, lo, PORT_LL[p][0], PORT_LL[p][1]) < PORT_LL[p][2], `terminal ${la},${lo} in its port circle`);
assert.ok(PF.ics.length >= 10, `${PF.ics.length} exit ICs`);
for (const [la, lo] of PF.ics) assert.ok(PORT_LL.some(([a, b, r]) => dist(la, lo, a, b) < r + 1000), `IC ${la},${lo} on a port corridor`);
if (fs.existsSync(path.join(ROOT, 'raw/osm/port-freight-busan.json'))) execFileSync(process.execPath, ['scripts/bake-port-freight.mjs', '--check'], { cwd: ROOT, stdio: 'inherit' });

// 2) trips
const F = createFreight({ assetUrl: p => p, origin: O });
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const [t0x, t0z] = toXZ(PF.terminals[0][0], PF.terminals[0][1]);
F.update(t0x, t0z); await new Promise(r => setTimeout(r, 300));
const ag = { slot: 4 }, legs = [];
let x = t0x, z = t0z;
for (let k = 0; k < 6; k++) {
  const t = F.portTrip(ag, x, z);
  assert.ok(t, 'trip target');
  legs.push(t[2]);
  if (t[2]) assert.ok(Math.hypot(t[0] - x, t[1] - z) >= 1500 && PF.ics.some(([la, lo]) => { const [a, b] = toXZ(la, lo); return Math.hypot(a - t[0], b - t[1]) < 1; }), 'outbound to an IC');
  else assert.ok(PF.terminals.some(([la, lo]) => { const [a, b] = toXZ(la, lo); return Math.hypot(a - t[0], b - t[1]) < 1; }), 'inbound to a terminal');
  assert.equal(F.portTrip(ag, x + (t[0] - x) * 0.5, z + (t[1] - z) * 0.5), t, 'same trip on the way');
  x = t[0]; z = t[1];
}
assert.deepEqual(legs, [1, 0, 1, 0, 1, 0], `terminal, IC, terminal legs ${legs}`);
const onN = h => [0, 1, 2, 3, 4, 5].filter(s => F.on('port', t0x, t0z, h, s)).length;
assert.equal(onN(12), 6, 'all container trucks by day'); assert.equal(onN(2), 2, '2 of 6 at night');

// 3) runtime
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
await kr.readyP;
const chunksAt = async (X, Z, R = 3) => {
  const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), m = new Map();
  for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw); m.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  return m;
};
async function run(la, lo, secs, hour) {
  const X = (lo - O.lon) * O.kx, Z = (O.lat - la) * O.kz, full = await chunksAt(X, Z);
  let cc = 1;
  const streamer = { get committedCount() { return cc; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: hour < 6 || hour >= 20 ? 'night' : 'noon' }, hour };
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  const S = { frames: 0, cont: 0, bad: 0, trip: 0, toward: 0, away: 0, turns: 0, detour: 0, out: 0, back: 0 };
  const was = new Map(), { edges, nodes } = T.graph;
  for (let f = 0; f < secs * 10; f++) {
    T.update(0.1, st.pos, null, null);
    // every junction: is the exit a truck took the shortest way to its target by road, of those it may take (it turns back only
    //   when every way on is 100 m longer, src/traffic/index.js pTurn)? Within 30 m counts as the same.
    for (const a of T.agents) {
      if (a.kind !== 'container' || !a.active || !a.edge) continue;
      const [e, t, sp] = was.get(a) || [], n = a.edge; was.set(a, [n, a.pT, a.spawnN]);
      if (!e || !t || e === n || sp !== a.spawnN || t !== a.pT || n.u !== e.v || n.v === e.u) continue;
      const F = T.freightZones.portField(t, edges, nodes), left = c => (F.get(c.v) ?? Infinity) + c.L;
      const ways = nodes[e.v][3].map(id => edges[id]).filter(c => c.v !== e.u && c.kr && c.c <= 2 && !c.cf);
      if (ways.length < 2) continue;
      S.turns++; if (left(n) > Math.min(...ways.map(left)) + 30) S.detour++;
    }
    if (f % 10 === 0) await new Promise(r => setTimeout(r, 5));
    if (f < 100 || f % 10) continue;
    S.frames++;
    for (const a of T.agents) {
      if (!a.active || !a.edge || a.kind !== 'container') continue;
      const e = a.edge, k = e.pts.length; S.cont++;
      if (!e.kr || e.c > 2) S.bad++;
      if (!a.pT) continue;
      S.trip++; a.pT[2] ? S.out++ : S.back++;
      // progress: distance to the same target 1 s ago, of trucks that stayed on the road (not placed again) and are not at the target
      const d = Math.hypot(a.pT[0] - a.motion[4], a.pT[1] - a.motion[6]), p = a._pfPrev;
      a._pfPrev = [a.pT, a.spawnN, d];
      if (!p || p[0] !== a.pT || p[1] !== a.spawnN || d < 500 || Math.abs(p[2] - d) < 0.5) continue;
      (d < p[2] ? S.toward++ : S.away++);
    }
  }
  return S;
}
// 400 s each: over 80 s the five trucks of Gamman moved between 55 and 72 % with nothing but other light timing
const res = {};
for (const [name, la, lo] of [['gamman', 35.115, 129.085], ['newport', 35.095, 128.84]]) {
  const S = res[name] = await run(la, lo, 410, 12);
  const tw = S.toward / Math.max(1, S.toward + S.away);
  console.log(`[info] ${name} noon, 400 s: ${S.cont} container samples (${(S.cont / S.frames).toFixed(1)} a frame), ${S.trip} with a trip (${S.out} out to an IC, ${S.back} back to a terminal), towards the target ${(tw * 100).toFixed(0)} %, ${S.detour} of ${S.turns} junctions left by a longer way, ${S.bad} off c 0..2`);
  assert.ok(S.cont / S.frames >= 1, `${name}: container trucks at noon (${(S.cont / S.frames).toFixed(1)} a frame)`);
  // a truck placed before public/data/port-freight.json arrived gets its trip at its next junction
  assert.ok(S.trip >= 0.9 * S.cont, `${name}: container trucks have a trip (${S.trip} of ${S.cont})`);
  assert.ok(S.out > 0 && S.back > 0, `${name}: trucks both out to an IC and back to a terminal (${S.out}/${S.back})`);
  assert.ok(tw >= 0.6, `${name}: container trucks drive towards their target (${(tw * 100).toFixed(0)} %)`);
  assert.ok(S.turns >= 20 && S.detour <= S.turns * 0.15, `${name}: trucks take the shortest way at a junction (${S.detour} of ${S.turns} do not; a truck in a lane that cannot turn goes on)`);
  assert.equal(S.bad, 0, `${name}: container trucks only on regional c 0..2 roads`);
}
const N = await run(35.115, 129.085, 60, 21);
console.log(`[info] gamman 21:00: ${(N.cont / Math.max(1, N.frames)).toFixed(1)} container trucks a frame (noon ${(res.gamman.cont / res.gamman.frames).toFixed(1)})`);
assert.ok(N.cont / Math.max(1, N.frames) <= 2 && N.cont / Math.max(1, N.frames) < res.gamman.cont / res.gamman.frames, 'fewer container trucks after the day hours');
assert.equal(N.bad, 0, 'night: only on regional c 0..2 roads');
console.log(`[PASS] regional port freight: ${PF.terminals.length} terminals, ${PF.ics.length} exit ICs (estimated); trips terminal to IC and back; Gamman ${(100 * res.gamman.toward / Math.max(1, res.gamman.toward + res.gamman.away)).toFixed(0)} % and New Port ${(100 * res.newport.toward / Math.max(1, res.newport.toward + res.newport.away)).toFixed(0)} % of samples towards the target; fewer after 20:00`);
