// Long teleport at night (Seoul Nowon -> Daegu -> Busan -> Daegu): the traffic graph stays consistent while regional
// chunks commit around the player. Regression for "Cannot read properties of undefined (reading 'b')" in pickSpawnEdge
// (src/traffic/index.js scan over edgeBuckets): an out-of-bundle module (public/carjack/korea-traffic.js) appended its
// own edges, nodes and bucket ids to traffic.graph, refreshRegional then cut edges/nodes back to the Seoul length and
// cleaned only its own buckets, so the other ids pointed past the end of graph.edges.
// Run: node tests/traffic-long-jump.mjs (offline)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';

// 1) Only the traffic manager writes the road graph: no module outside the bundle appends edges, nodes or bucket ids.
{
  const files = [];
  const walk = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.m?js$/.test(f.name)) files.push(p); } };
  walk('public');
  // Since 15409c97 refreshRegional delegates its regional append to traffic-ext/regional.js createQueues().attach (moved out of the
  // bundle). That is still the manager's own step: it runs right after the manager cut the graph back to the Seoul length, and every
  // bucket key it fills goes into the manager's KB set, which the next refresh cleans. Any other writer stays forbidden.
  const DELEGATE = path.join('public', 'traffic-ext', 'regional.js'), mgr = fs.readFileSync('src/traffic/index.js', 'utf8');
  const delegated = f => {
    if (f !== DELEGATE) return false;
    const src = fs.readFileSync(f, 'utf8'), body = src.slice(src.indexOf('export function createQueues('));
    if (!src.includes('export function createQueues(') || !/rush\.attach\([^)]*\bKB\b/.test(mgr)) return false;
    const outside = src.slice(0, src.indexOf('export function createQueues(')), bucketWrites = src.split('\n').filter(l => /edgeBuckets\b[^;]*\b(push|set)\(/.test(l));
    return !/(edges|nodes)\.push\(|edgeBuckets\b[^;]*\b(push|set)\(/.test(outside) && body.length && bucketWrites.every(l => /\bKB\.add\(/.test(l));
  };
  // traffic-ext/ramp-traffic.js connectRamps splits a motorway node while the manager builds its graph (mapRoads.ports, before any
  // bucket exists), so it is part of the build, not a later writer. It must keep away from the buckets.
  const RAMPS = path.join('public', 'traffic-ext', 'ramp-traffic.js');
  const buildStep = f => f === RAMPS && /mapRoads\?\.ports\?\.connectRamps\(mapRoads,\s*nodes,\s*edges,\s*mkEdge\)/.test(mgr + (fs.existsSync('src/traffic/road-graph.js') ? fs.readFileSync('src/traffic/road-graph.js', 'utf8') : '')) && !/edgeBuckets|\bedges\.push\(/.test(fs.readFileSync(f, 'utf8'));
  // eachNear(edgeBuckets, ...) only reads the buckets: what its callback collects is the caller's own list.
  const writes = src => /(edges|nodes)\.push\(|edgeBuckets\b[^;]*\b(push|set)\(/.test(src.replace(/\beachNear\(edgeBuckets\b/g, 'eachNear('));
  const bad = files.filter(f => { const src = fs.readFileSync(f, 'utf8'); return /\bgraph\b/.test(src) && writes(src) && !delegated(f) && !buildStep(f); });
  assert.deepEqual(bad, [], `out-of-bundle modules writing the traffic graph (only refreshRegional, directly or through regional.js createQueues().attach with the manager's KB, may add regional edges): ${bad.join(', ')}`);
  console.log('[PASS] 1. no out-of-bundle writer of the traffic graph besides the manager\'s own regional attach');
}

// 2) Teleport sequence with growing regional roads, every frame every bucket id and node edge id resolves to an edge.
const trafficMeta = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const B = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.includes('traffic-pack.fmb')) return { ok: true, arrayBuffer: async () => B('public/models/traffic-pack.fmb') };
  if (s.includes('seoul-signals.bin')) return { ok: true, arrayBuffer: async () => B('public/data/seoul-signals.bin') };
  return { ok: false, status: 404 };
};
try {
  setTrafficMeta(trafficMeta);
  await loadTrafficPack('models/traffic-pack.fmb');
  globalThis.__game = { env: { tod: 'night' } };
  // Near chunk roads around a regional city: arterials (c 2) every 300 m, collectors (c 3) every 100 m, plus a few
  // one-way pairs; the loaded radius grows as chunks commit after the jump (same objects per radius, like streamer rs).
  let center = null, R = 0, committed = 0;
  const cache = new Map();
  const ways = () => {
    const k = `${center}|${R}`;
    if (!cache.has(k)) {
      const [cx, cz] = center, out = [];
      for (let d = -R; d <= R; d += 100) {
        const c = d % 300 === 0 ? 2 : 3, w = c === 2 ? 20 : 8;
        out.push({ c, w, pts: [[cx - R, cz + d], [cx + R, cz + d]] }, { c, w, pts: [[cx + d, cz - R], [cx + d, cz + R]] });
        if (c === 2) out.push({ c, w: 9, o: 1, pts: [[cx + d + 12, cz - R], [cx + d + 12, cz + R]] });
      }
      cache.set(k, out);
    }
    return cache.get(k);
  };
  const streamer = { get committedCount() { return committed; }, *roadWaysAround() { if (center) yield* ways(); } };
  const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  const traffic = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer });
  await traffic.readySignals;
  const G = traffic.graph, E0 = G.edges.length;
  const check = tag => {
    for (const [k, a] of G.edgeBuckets) for (const id of a) assert.ok(G.edges[id], `${tag}: bucket ${k} holds edge ${id}, graph has ${G.edges.length}`);
    for (const n of G.nodes) for (const id of n[3]) assert.ok(G.edges[id], `${tag}: node ${n[5]} lists edge ${id}, graph has ${G.edges.length}`);
  };
  const seq = [['Nowon', 37.6540, 127.0560, 0], ['Daegu', 35.8710, 128.5800, 1], ['Busan', 35.1860, 129.0820, 1], ['Daegu again', 35.8710, 128.5800, 1], ['Nowon again', 37.6540, 127.0560, 0]];
  const seen = {};
  for (const [name, la, lo, regional] of seq) {
    const [x, z] = toXZ(la, lo);
    center = regional ? [x, z] : null; R = 300; committed++;
    st.pos.set(x, 0, z); traffic.onTeleport(st.pos); check(`${name} teleport`);
    let maxE = 0, busy = 0;
    for (let f = 0; f < 600; f++) {
      if (regional && f % 75 === 0 && R < 1500) { R += 300; committed++; } // chunks keep committing after the jump
      if (f === 400) st.pos.x += 950; // a walk/drive past the 900 m rebuild distance
      traffic.update(1 / 30, st.pos, null, { active: [], crowd: [] });
      check(`${name} frame ${f}`);
      maxE = Math.max(maxE, G.edges.length);
      busy = Math.max(busy, traffic.agents.filter(a => a.active).length);
    }
    seen[name] = { edges: maxE - E0, cars: busy };
    if (regional) assert.ok(maxE > E0 + 50, `${name}: regional graph built (${maxE - E0} edges)`);
    else assert.equal(G.edges.length, E0, `${name}: back in Seoul, regional edges dropped`);
    assert.ok(busy >= 5, `${name}: traffic spawned (${busy} active)`);
  }
  traffic.dispose();
  console.log(`[PASS] 2. Nowon -> Daegu -> Busan -> Daegu -> Nowon at night: graph consistent every frame ${JSON.stringify(seen)}`);
} finally {
  globalThis.fetch = origFetch;
  delete globalThis.__game;
}
