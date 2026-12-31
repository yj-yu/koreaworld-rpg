// The road grid of a tile (ChunkCollider._rb in src/streamer.js) is built without a growing list per cell: the same cells, corners and
// kerb walls as the plain way, whole or in the smallest slices. Behind a flight the growing lists were 160 MB in 40 s on a phone's settings.
// A tile that leaves hands its road arrays over to be emptied at once, and nothing warms road grids from the air.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { CHUNK_SIZE, decodeTerrainOverview, decodeTerrainTile, encodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { ChunkCollider, heightAt, initTerrainOverview, triBounds } from '../src/streamer.js';
import { getWorkerBridges } from '../src/han-geo.js';
import { hdChunk } from '../public/traffic-ext/hd-roads.js';
const asset = f => new URL('../public/' + f, import.meta.url), read = f => new Uint8Array(readFileSync(asset(f))).buffer, manifest = JSON.parse(readFileSync(asset('chunks/manifest.json')));
let msg; globalThis.self = { postMessage: m => msg = m };
globalThis.fetch = async path => { const url = new URL(path, asset('')); if (url.href.startsWith(asset('').href)) return new Response(readFileSync(url)); return new Response(null, { status: 404 }); };
await import('../src/chunk-worker.js');
await self.onmessage({ data: { type: 'init', grid: manifest.grid, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE, hanBridges: getWorkerBridges(), overview: decodeTerrainOverview(read(manifest.terrain.overview)), structs: read('data/road-structures.bin'), sm: asset('structs/road-structs.js').href } });
const O = manifest.origin, at = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
// The plain way: a list per cell that grows by pushing.
const RCELL = 20, rcKey = (x, z) => x * 131072 + z; // as in src/streamer.js
function plain(pk) {
  const g = new Map(), P = pk.pos, N = pk.norm, I = pk.idx, D = pk.detail, { min: Mn, max: Mx, floor: Mf, abs: Ma, hypot: Mh } = Math;
  const h2 = (u, v) => (P[u] - P[v]) ** 2 + (P[u + 2] - P[v + 2]) ** 2, vE = (u, v) => h2(u, v) < .04 && Ma(P[u + 1] - P[v + 1]) > .44;
  for (let i = 0; i < I.length; i += 3) {
    const i0 = I[i], a = i0 * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, det = D ? D[i0] : 0;
    if (det >= 3 && det <= 5) continue;
    const ny = (N[a + 1] + N[b + 1] + N[c + 1]) / 3, y0 = Mn(P[a + 1], P[b + 1], P[c + 1]), y1 = Mx(P[a + 1], P[b + 1], P[c + 1]), d0 = h2(a, b), d1 = h2(b, c), d2 = h2(c, a);
    const surf = ny > .45 && (det >= 0 || Mn(d0, d1, d2) > .15 && y1 < heightAt((P[a] + P[b] + P[c]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3) + .95);
    const wall = !surf && det < 0 && Ma(ny) <= .45 && (vE(a, b) || vE(b, c) || vE(c, a));
    if (!surf && !wall) continue;
    let nh, e;
    if (wall) { nh = Mh(N[a], N[a + 2]); if (nh < .5) continue; e = d0 >= d1 && d0 >= d2 ? [a, b] : d1 >= d2 ? [b, c] : [c, a]; }
    const pad = wall ? 2.8 : .05;
    for (let ix = Mf((Mn(P[a], P[b], P[c]) - pad) / RCELL), x1 = Mf((Mx(P[a], P[b], P[c]) + pad) / RCELL); ix <= x1; ix++)
      for (let iz = Mf((Mn(P[a + 2], P[b + 2], P[c + 2]) - pad) / RCELL), z1 = Mf((Mx(P[a + 2], P[b + 2], P[c + 2]) + pad) / RCELL); iz <= z1; iz++) {
        const ck = rcKey(ix, iz), cl = g.get(ck) || g.set(ck, { s: [], w: [] }).get(ck);
        if (surf) cl.s.push(a, b, c); else cl.w.push(P[e[0]], P[e[0] + 2], P[e[1]], P[e[1] + 2], y0, y1, N[a] / nh, N[a + 2] / nh);
      }
  }
  return g;
}
let tiles = 0, cells = 0, corners = 0, walls = 0;
for (const [la, lo] of [[37.4985, 127.0274], [37.5704, 126.9831], [37.5519, 126.9882]]) {
  const [x, z] = at(la, lo), tx = Math.floor(x / CHUNK_SIZE), tz = Math.floor(z / CHUNK_SIZE), key = tx + ',' + tz; if (!manifest.chunks[key]) continue;
  const chunk = k => read('chunks/' + manifest.chunks[k].file), nbBufs = [];
  for (let i = tx - 1; i <= tx + 1; i++) for (let j = tz - 1; j <= tz + 1; j++) { const k = i + ',' + j; if (k !== key && manifest.chunks[k]) nbBufs.push(chunk(k)); }
  const demBuf = read('chunks/height_' + (tx >> 1) + '_' + (tz >> 1) + '.bin'), tile = decodeTerrainTile(demBuf), ov = encodeTerrainOverview({ ...tile, nx: tile.n, nz: tile.n });
  initTerrainOverview(manifest.grid, ov);
  await self.onmessage({ data: { type: 'build', lod: 'near', buffer: chunk(key), nbBufs, demBuf, hd: await hdChunk({ tx, tz }) } });
  assert.equal(msg.type, 'built', msg.message);
  const ga = plain(msg.road), b = new ChunkCollider(), c = new ChunkCollider();
  b.setRoad(key, msg.road, msg.roadSegs); c.setRoad(key, msg.road, msg.roadSegs);
  b.warm(Infinity);
  let rounds = 0; while (c._wq.length && rounds < 1e6) { c.warm(0.02); rounds++; } // in the smallest slices
  assert.ok(ga.size > 50 && rounds > 3, key + ' ' + ga.size + ' ' + rounds);
  for (const g of [...b._g.values(), ...c._g.values()]) {
    assert.deepEqual([...g.keys()], [...ga.keys()], key + ': the same cells in the same order');
    for (const [k, cl] of ga) { const d = g.get(k); assert.deepEqual(Array.from(d.s), cl.s, key + ' corners of cell ' + k); assert.deepEqual(d.w, cl.w, key + ' walls of cell ' + k); assert.ok(d.p === msg.road.pos && d.s instanceof Uint32Array); }
  }
  assert.equal(b._g.size, 1); assert.equal(c._g.size, 1); assert.equal(c._pg.size, 0);
  // A tile that leaves: the collider hands back the pack it had, and the streamer empties it.
  const grid = b._g.get(b._nk(key)); assert.ok(grid?.S?.length > 0, 'a finished grid knows its list of corners');
  // Revisit packed and sparse surfaces in turn. A point on a strip
  // boundary must keep the same triangle order, including bits 31 and 63.
  const samples = [...grid].filter(([,cell]) => cell.s.length >= 64 * 3).slice(0, 3);
  assert.ok(samples.length > 1);
  for (const eps of [0, -.001, .001]) for (let step = 0; step < 8; step++) for (const [id, cell] of samples) {
    const col = Math.round(id / 131072), row = id - col * 131072;
    const px = col * RCELL + 2.5 * step + (step ? eps : 0), pz = row * RCELL + (7 - step) * 2.5;
    const B = triBounds(cell.p, cell.s), expected = [];
    for (let q = 0; q < B.length; q += 4)
      if (px >= B[q] && px <= B[q+1] && pz >= B[q+2] && pz <= B[q+3]) expected.push(q / 4 * 3);
    const list = b._surface(cell, px, pz);
    assert.deepEqual(Array.from(list.subarray(1, list[0] + 1)), expected);
  }
  const seen = [];
  for (const [id] of samples) {
    const col = Math.round(id / 131072), row = id - col * 131072;
    const list = b._rc(col * RCELL + 1, row * RCELL + 1);
    if (list.length) seen.push(list);
  }
  assert.ok(seen.length);
  b.setRoad(key, null); assert.equal(b._was, msg.road); assert.equal(b._g.size, 0);
  assert.ok(seen.every(list => !list.length), 'no owner list retains a freed grid');
  assert.equal(grid.S.length, 0, 'the corners of a dropped grid go back at once');
  c.setRoad(key, msg.road, msg.roadSegs); assert.equal(c._was, null, 'the same pack again is not handed back');
  for (const cl of ga.values()) walls += cl.w.length / 8;
  tiles++; cells += ga.size; for (const cl of ga.values()) corners += cl.s.length;
}
assert.ok(tiles === 3 && corners > 1e5 && walls > 100);
// Opposite sides of the viaduct cutoff can fall in the same 20 m
// cell. A replacement, even an empty one, must displace the old deck.
{
  const c = new ChunkCollider(), key = '15,7';
  const ramp = {
    pos: new Float32Array([7421,5,3201,7439,5,3201,7421,5,3219]),
    norm: [0,1,0, 0,1,0, 0,1,0], idx: [0,1,2], detail: [1,1,1],
  };
  c.setRoad(key, ramp);
  for (let i = 0; i < 3; i++) {
    assert.equal(c.kindAt(7430,3202), 0);
    assert.equal(c.kindAt(7431,3202), 2);
    assert.equal(c.kindAt(7429,3202), 0);
  }
  const lane = { ...ramp, detail: [11,11,11] };
  c.setRoad(key, lane);
  assert.equal(c.kindAt(7431,3202), 1);
  assert.equal(c.inTrafficLane(7431,3202,5), true);
  c.setRoad(key, null);
  assert.equal(c.kindAt(7431,3202), 0);
}
const src = readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8');
assert.ok(src.includes("drop(collider._was, ROAD_PACK); collider._was = null;") && src.includes("const ROAD_PACK = [...TILE, 'packed'];"), 'a tile that leaves gives its road arrays back at once');
// A tile that changes its level of detail: the arrays go when the old picture is taken away, or at once when it is not kept on screen.
assert.ok(src.includes("if (prev && cur.back === prev) (prev.group || prev.mesh).userData.roadWas = was; else drop(was, ROAD_PACK);"), 'a replaced tile gives its road arrays back');
assert.ok(src.includes("if (was) { g.userData.roadWas = null; queueMicrotask(() => drop(was, ROAD_PACK)); }"), 'the old picture hands the arrays back after it is disposed');
assert.ok(/if \(!\(vel && vel\.x \* vel\.x \+ vel\.z \* vel\.z > 3600 && pos\.y - heightAt\(pos\.x, pos\.z\) > 40\)\) collider\.warm\(/.test(src), 'no road grids are warmed from the air');
assert.ok(!/cl\.s\.push\(/.test(src), 'no list per cell grows by pushing');
console.log(`[PASS] road grid lists: ${tiles} tiles, ${cells} cells, ${corners} corners, ${walls} kerb walls, whole and sliced as the plain way`);
