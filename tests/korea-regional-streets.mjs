// Regional (non-Seoul) streets and base buildings: OSM minor ways fill the Juso road gaps, churches from OSM POIs, estimated heights flagged.
// Run: node tests/korea-regional-streets.mjs (offline; the vector tile is synthesized here, no network)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer, minorRoadsFill } from '../src/korea-stream.js';
import { pointInPoly } from '../src/streamer.js';

const ROOT = process.cwd();
const len = P => { let L = 0; for (let i = 2; i < P.length; i += 2) L += Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]); return L; };

// 1) minorRoadsFill: duplicates of official roads and mapped sidewalks are dropped, alleys are kept and still meet the street
{
  const base = [{ c: 3, w: 10, flags: 0, pts: [0, 100, 400, 100] }];
  const mk = (c, w, pts) => ({ c, w, fl: 0, pts: Float32Array.from(pts) });
  const mvts = [{ r: [
    mk(4, 7.2, [0, 102, 400, 102]), // OSM residential drawn 2 m off the Juso road: duplicate
    mk(5, 5.2, [200, 100, 200, 250]), // service lane leaving the road
    mk(7, 2.6, [20, 108, 380, 108]), // footway 8 m off the centre line: a mapped sidewalk
    mk(7, 2.6, [20, 170, 380, 170]), // park path far from roads
    mk(5, 5.2, [600, 300, 700, 300]), // outside chunk 0,0
    mk(5, 5.2, [450, 400, 453, 400]), // 3 m stub
    mk(2, 14, [0, 300, 400, 300]), // arterial classes stay with the official data
  ] }];
  const out = minorRoadsFill(base, mvts, 0, 0);
  assert.equal(out.length, 2, `expected the service lane and the park path, got ${JSON.stringify(out.map(r => [r.c, r.pts]))}`);
  const svc = out.find(r => r.c === 5), path7 = out.find(r => r.c === 7);
  assert.ok(svc && path7, 'service lane and park path kept');
  assert.ok(svc.pts[1] > 100 && svc.pts[1] <= 100 + 5 + 2.6 + 1.5 + 0.01, `lane starts at the first covered point next to the road (z ${svc.pts[1]})`);
  assert.equal(svc.pts.at(-1), 250, 'lane runs to its end');
  assert.ok(Math.abs(len(path7.pts) - 360) < 1e-6, 'park path kept whole');
  assert.ok(out.every(r => r.pts.length >= 4 && len(r.pts) >= 6), 'no stubs');
  assert.deepEqual(minorRoadsFill(base, [], 0, 0), [], 'no vector tiles, no change');
  console.log('[PASS] 1. minorRoadsFill keeps alleys and paths, drops duplicates, sidewalks, stubs and other chunks');
}

// 2) buildChunk end to end on a real Gwangju Sangmu chunk with a synthesized OSM vector tile
{
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
  const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz], toLL = (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx];
  const l2x = (lo, z) => (lo + 180) / 360 * (1 << z), l2y = (la, z) => { const r = la * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * (1 << z); };
  const [sx, sz] = toXZ(35.1520, 126.8490), tx = Math.floor(sx / CHUNK_SIZE), tz = Math.floor(sz / CHUNK_SIZE);
  const [cla, clo] = toLL(tx * CHUNK_SIZE + 250, tz * CHUNK_SIZE + 250), MX = Math.floor(l2x(clo, 14)), MY = Math.floor(l2y(cla, 14));
  let tile = null;
  const origFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    const s = String(url);
    if (s === 'https://tiles.openfreemap.org/planet') return { ok: true, json: async () => ({ tiles: ['mock://{z}/{x}/{y}'] }) };
    if (s.startsWith('mock://')) return s === `mock://14/${MX}/${MY}` && tile ? { ok: true, status: 200, arrayBuffer: async () => tile.buffer.slice(0) } : { ok: false, status: 404 };
    const fp = path.join(ROOT, 'public', s);
    if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
    return { ok: false, status: 404 };
  };
  try {
    const kr0 = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
    await kr0.readyP;
    const d0 = decodeChunk((await kr0.buildChunk(tx, tz)).raw);
    assert.ok(d0.buildings.length > 50 && d0.roads.length >= 5, 'baseline chunk has buildings and Juso roads');
    assert.ok(d0.roads.every(r => r.c <= 4 || r.c === 8), 'baseline Juso roads have no alley/footway classes');
    // a residential/civic building of church size and a 60 m stretch at least 14 m clear of every road edge
    const cen = P => { let x = 0, z = 0; for (let i = 0; i < P.length; i += 2) { x += P[i]; z += P[i + 1]; } return [x / (P.length / 2), z / (P.length / 2)]; };
    const ch = d0.buildings.find(b => (b.k === 2 || b.k === 4) && b.h >= 8 && b.h <= 28 && pointInPoly(...cen(b.pts), b.pts) && b.pts.every((v, i) => (i & 1 ? Math.abs(v - cen(b.pts)[1]) : Math.abs(v - cen(b.pts)[0])) > 2.5));
    assert.ok(ch, 'a church candidate building exists');
    const segD = (x, z, P) => { let m = 1e9; for (let i = 2; i < P.length; i += 2) { const ax = P[i - 2], az = P[i - 1], dx = P[i] - ax, dz = P[i + 1] - az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0; m = Math.min(m, Math.hypot(x - ax - t * dx, z - az - t * dz)); } return m; };
    let lane = null;
    for (let gz = 40; gz < 460 && !lane; gz += 5) for (let gx = 40; gx < 400 && !lane; gx += 5) {
      const x0 = tx * CHUNK_SIZE + gx, z0 = tz * CHUNK_SIZE + gz;
      if ([0, 15, 30, 45, 60].every(o => d0.roads.every(r => segD(x0 + o, z0, r.pts) > 14 + r.w * .5))) lane = [x0, z0, x0 + 60, z0];
    }
    assert.ok(lane, 'a free stretch for a service lane exists');

    // minimal MVT (Mapbox Vector Tile 2.1) encoder: layers transportation (service line) and poi (christian place of worship)
    const vi = n => { const o = []; while (n > 127) { o.push(n & 127 | 128); n = Math.floor(n / 128); } o.push(n); return o; };
    const zz = n => (n << 1) ^ (n >> 31), fld = (f, w, b) => [...vi(f << 3 | w), ...(w === 2 ? vi(b.length) : []), ...b], str = s => [...Buffer.from(s)];
    const tc = (x, z) => { const [la, lo] = toLL(x, z); return [Math.round((l2x(lo, 14) - MX) * 4096), Math.round((l2y(la, 14) - MY) * 4096)]; };
    const layer = (name, keys, vals, feats) => fld(3, 2, [...fld(15, 0, vi(2)), ...fld(1, 2, str(name)), ...feats.flat(), ...keys.flatMap(k => fld(3, 2, str(k))), ...vals.flatMap(v => fld(4, 2, fld(1, 2, str(v)))), ...fld(5, 0, vi(4096))]);
    const feat = (tags, type, geom) => fld(2, 2, [...fld(2, 2, tags.flatMap(vi)), ...fld(3, 0, vi(type)), ...fld(4, 2, geom.flatMap(vi))]);
    const [ax, ay] = tc(lane[0], lane[1]), [bx, by] = tc(lane[2], lane[3]), [px, py] = tc(...cen(ch.pts));
    tile = Uint8Array.from([
      ...layer('transportation', ['class'], ['service'], [feat([0, 0], 2, [9, zz(ax), zz(ay), 10, zz(bx - ax), zz(by - ay)])]),
      ...layer('poi', ['class', 'subclass', 'name:ko'], ['place_of_worship', 'christian', '상무중앙교회'], [feat([0, 0, 1, 1, 2, 2], 1, [9, zz(px), zz(py)])]),
    ]);

    const kr1 = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
    await kr1.readyP;
    const raw1 = (await kr1.buildChunk(tx, tz)).raw, d1 = decodeChunk(raw1);
    const added = d1.roads.filter(r => r.c === 5);
    assert.equal(d1.roads.length, d0.roads.length + 1, 'exactly one OSM way added');
    assert.equal(added.length, 1, 'the service lane is a class 5 road');
    assert.ok(Math.abs(len(added[0].pts) - 60) < 2, `lane length ~60 m, got ${len(added[0].pts).toFixed(1)}`);
    assert.equal(d1.buildings.length, d0.buildings.length, 'adding minor ways keeps every building');
    const c1 = d1.buildings.filter(b => b.k === 5);
    assert.equal(c1.length, 1, 'one building becomes religious (k 5)');
    assert.ok(pointInPoly(...cen(ch.pts), c1[0].pts), 'it is the building holding the church point');
    assert.ok(d1.buildings.every(b => !b.hEst), 'V-World buildings keep measured-height status (no OSM buildings in this tile)');
    // 2b) headless worker build: the lane reaches roadSegs (streetlights, poles, NPC paths read these) and the church collider carries k 5 (civic-props spire)
    {
      const { decodeTerrainOverview, ROOF_PALETTE } = await import('../src/chunk-format.js');
      const { WORKER_TABLES } = await import('../src/worker-tables.js');
      const ovb = fs.readFileSync(path.join(ROOT, 'public', manifest.terrain.overview));
      const msgs = [];
      globalThis.self = { onmessage: null, postMessage: m => msgs.push(m) };
      globalThis.postMessage = m => msgs.push(m);
      await import('../src/chunk-worker.js');
      globalThis.self.onmessage({ data: { type: 'init', grid: manifest.grid, overview: decodeTerrainOverview(ovb.buffer.slice(ovb.byteOffset, ovb.byteOffset + ovb.byteLength)), hanBridges: [], roofPalette: ROOF_PALETTE, bldgColors: null, treeClear: [], tables: WORKER_TABLES } });
      const dem = await kr1.buildTerrain(Math.floor(tx / 2), Math.floor(tz / 2), undefined, true);
      msgs.length = 0;
      globalThis.self.onmessage({ data: { type: 'build', id: 1, key: `${tx},${tz}`, lod: 'near', buffer: raw1.slice(0), demBuf: dem.slice(0), extraDemBufs: [] } });
      const built = msgs.find(m => m.type === 'built');
      assert.ok(built?.roadSegs?.some(r => r.c === 5), 'worker roadSegs include the class 5 lane');
      assert.ok(built.coll.some(c => c.k === 5), 'worker collider carries the religious building (k 5)');
      console.log(`[PASS] 2b. worker: ${built.roadSegs.length} road segments (lane included), church collider k 5`);
    }
    console.log(`[PASS] 2. Sangmu chunk ${tx},${tz}: ${d0.roads.length} Juso roads + 1 OSM service lane, church building k 5, ${d1.buildings.length} buildings kept`);
  } finally {
    globalThis.fetch = origFetch;
  }
}
console.log('=== KOREA REGIONAL STREETS TESTS PASSED ===');
