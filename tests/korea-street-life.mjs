// Regional (non-Seoul) street life: AI traffic and estimated signals on regional near-chunk roads, estimated boulevard trees.
// Run: node tests/korea-street-life.mjs (offline; synthetic regional roads around Busan Seomyeon, the Seoul graph is the real one)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { placeBoulevardTrees } from '../src/props/sidewalk-props-placement.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const rd = p => fs.readFileSync(p), ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const trafficMeta = JSON.parse(rd('public/data/traffic-meta.json', 'utf8')), worldStatic = JSON.parse(rd('public/data/world-static.json', 'utf8'));
const manifest = JSON.parse(rd('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const files = { 'traffic-pack.fmb': rd('public/models/traffic-pack.fmb'), 'seoul-signal.glb': rd('public/models/seoul-signal.glb'), 'seoul-signals.bin': rd('public/data/seoul-signals.bin') };
globalThis.fetch = async url => {
  const s = String(url);
  for (const k in files) if (s.includes(k)) return { ok: true, arrayBuffer: async () => ab(files[k]) };
  if (s.includes('traffic-meta.json')) return { ok: true, json: async () => trafficMeta };
  return { ok: false, status: 404 };
};

// Seomyeon, Busan (35.1578 N, 129.0592 E): far from every Seoul map road
const BX = (129.0592 - O.lon) * O.kx, BZ = (O.lat - 35.1578) * O.kz;
// synthetic regional near-chunk roads (streamer roadSegs shape): two crossing arterials, collectors every 300 m, residential every 100 m,
// one one-way residential street (OSM oneway, roadSegs o = 1)
const ways = [];
const line = (c, w, o, ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 50), pts = []; for (let i = 0; i <= n; i++) pts.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n]); ways.push({ c, w, o, pts }); };
for (let d = -900; d <= 900; d += 100) {
  const c = d === 0 ? 1 : d % 300 === 0 ? 2 : 4, w = [0, 20, 14, 0, 7.2][c], o = d === 100 ? 1 : 0;
  line(c, w, o, BX - 1000, BZ + d, BX + 1000, BZ + d);
  line(c, w, 0, BX + d, BZ - 1000, BX + d, BZ + 1000);
}
let roadsOn = true, cc = 1;
const streamer = {
  get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { if (roadsOn) for (const s of ways) if (s.pts.some(([px, pz]) => Math.abs(px - x) < r && Math.abs(pz - z) < r)) yield s; },
  roadSegsAround: () => [],
};
const segD = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
const kind = (x, z) => { for (const s of ways) for (let i = 1; i < s.pts.length; i++) { const d = segD(x, z, s.pts[i - 1], s.pts[i]); if (d <= s.w / 2) return 1; } return 0; };
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: kind, push: () => null };

setTrafficMeta(trafficMeta);
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' } };
const st = { pos: new THREE.Vector3(BX, 0, BZ), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: worldStatic.busLines });
await T.readySignals;
const G = T.graph, base = T.stats();
const run = (n, x = st.pos.x, z = st.pos.z) => { st.pos.set(x, 0, z); for (let k = 0; k < n; k++) T.update(1 / 30, st.pos, null, null); };

// 1) regional graph built from near-chunk roads, appended after the Seoul graph
run(40);
const kr = G.edges.filter(e => e.kr), krL = G.lights.filter(l => l.est);
assert.ok(kr.length > 500, `regional edges: ${kr.length}`);
assert.ok(kr.every(e => e.id >= base.edges && G.edges[e.id] === e && e.u >= base.nodes && e.v >= base.nodes), 'regional ids follow the Seoul graph');
assert.ok(kr.every(e => !e.b), 'no Seoul bus routes on regional roads');
// estimated signals: only where an arterial (c <= 2) crosses another c <= 3 road (7 x 7 here), never at a residential side street
assert.ok(krL.length >= 9 && krL.length <= 49, `estimated regional signals: ${krL.length}`);
assert.ok(krL.some(l => Math.hypot(l[0] - BX, l[1] - BZ) < 30), 'signal at the arterial crossing');
const on300 = v => Math.abs(v - Math.round(v / 300) * 300) < 30;
for (const l of krL) assert.ok(on300(l[0] - BX) && on300(l[1] - BZ), `signal at a side street ${l[0] - BX}, ${l[1] - BZ}`);
// one-way street: edges only in drawn direction (+x)
const ow = kr.filter(e => Math.abs(e.mz - (BZ + 100)) < 1 && e.c === 4);
assert.ok(ow.length > 3 && ow.every(e => e.pts[2] > e.pts[0]), `one-way edges keep the drawn direction (${ow.length})`);
console.log(`[PASS] 1. regional graph: ${kr.length} edges, ${krL.length} estimated signals, one-way kept`);

// 2) cars drive on regional roads and stay on the carriageway
run(600);
let act = T.agents.filter(a => a.active && a.edge?.kr), off = 0;
for (const a of act) if (!kind(a.motion[4], a.motion[6])) off++;
assert.ok(act.length >= 10, `active regional cars: ${act.length}`);
assert.ok(off <= act.length * 0.1, `cars off the road: ${off}/${act.length}`);
assert.ok(T.getSignalState().activeHeads > 0, 'signal heads placed at regional junctions');
console.log(`[PASS] 2. ${act.length} cars on regional roads (${off} off the carriageway), ${T.getSignalState().activeHeads} signal heads`);

// 3) moving 1.2 km rebuilds the regional graph; cars on stale edges hand over to new edges instead of vanishing
const before = new Set(act);
// the walking player stands inside a block (650, 650), not on a junction: cars wait (and honk) for a person on the carriageway by design
cc++; run(10, BX + 650, BZ + 650);
assert.ok(G.edges.slice(base.edges).every(e => !e.dead), 'only live regional edges in the graph');
// the rebuild moves a car on a retired edge onto the new edge under it at once (regional.js remapRoad), or sends it back to respawn
assert.ok(![...before].some(a => a.active && a.edge?.dead), 'no car left on a retired edge right after the rebuild');
run(900);
const stale = T.agents.filter(a => a.active && a.edge?.dead).length;
assert.equal(stale, 0, `cars left on stale edges: ${stale}`);
assert.ok(T.agents.filter(a => a.active && a.edge?.kr).length >= 10, 'traffic continues after the rebuild');
console.log('[PASS] 3. rebuild after moving, stale edges handed over');

// 4) back in Seoul: regional edges and signals removed, Seoul graph unchanged
roadsOn = false; cc++;
const [sx, sz] = [manifest.places.find(p => p.name === '광화문').x, manifest.places.find(p => p.name === '광화문').z];
T.onTeleport({ x: sx, z: sz }); run(60, sx, sz);
const s4 = T.stats();
assert.equal(s4.edges, base.edges, 'Seoul edge count restored');
assert.equal(s4.lights, base.lights, 'Seoul signal count restored');
assert.ok(T.agents.filter(a => a.active).every(a => !a.edge?.kr || a.edge.dead), 'no car on a regional edge in Seoul');
console.log('[PASS] 4. Seoul graph restored after leaving the regional city');

// 5) boulevard trees: estimated (-1) where there is no street-tree data, none where the grid says none
{
  const roads = [{ c: 1, w: 20, pts: [[0, 0], [300, 0]] }], args = { roads, blds: [], cx: 150, cz: 0, R: 300, heightAt: () => 0, coverAt: () => 0, treeClear: [[1e6, 1e6, 1]] };
  const est = placeBoulevardTrees({ ...args, realTrees: { at: () => -1 } }), none = placeBoulevardTrees({ ...args, realTrees: { at: () => 0 } });
  assert.ok(est.length >= 25, `estimated boulevard trees both sides: ${est.length}`);
  assert.ok(est.every(t => Math.abs(Math.abs(t.z) - 11.35) < 0.01), 'trees on the curb line');
  assert.equal(none.length, 0, 'no trees where the data has none');
  const src = fs.readFileSync('src/streamer.js', 'utf8');
  assert.ok(/cKeys\.has\(cKey\(\.\.\.c\)\) \? bvReal\.at\(x, z\) : collider\.byChunk/.test(src), 'Seoul grid only on Seoul chunks, regional chunks estimated');
  console.log(`[PASS] 5. regional boulevard trees: ${est.length} estimated on a 300 m arterial`);
}
// 6) worker passes the OSM one-way flag on near road segments (needed for regional one-way traffic)
assert.ok(/so, o \}\) => \(\{\n\s+c, w, (?:f, )?o, bridge/.test(fs.readFileSync('src/chunk-worker.js', 'utf8')), 'roadSegs carry o');
console.log('[PASS] 6. roadSegs carry the one-way flag');
T.dispose();
