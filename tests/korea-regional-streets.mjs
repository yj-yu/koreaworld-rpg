// Regional (non-Seoul) streets and base buildings: OSM minor ways fill the Juso road gaps, churches from OSM POIs, estimated heights flagged.
// Run: node tests/korea-regional-streets.mjs (offline; the vector tile is synthesized here, no network)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { decodeSlotRecords, HEST_BIT } from '../scripts/patch-korea-buildings-overture.mjs';
import { CHUNK_SIZE, decodeChunk, encodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer, minorRoadsFill } from '../src/korea-stream.js';
import { pointInPoly } from '../src/streamer.js';

import { noderizeWays } from '../public/traffic-ext/regional.js';

const ROOT = process.cwd();

// The T snap must work on either side of a 50 m cell edge. A close
// parallel road, expressway or tile continuation must not get a shortcut.
{
  const cross = [3, 8, -90, -51, -60, -51];
  const join = (way, target = cross) => noderizeWays([way,target],[1,0])[0];
  const feeder = [4, 4, -75, -30, -75, -49];
  assert.deepEqual(join(feeder), [[4,4,-75,-30,-75,-51],[3,8,-90,-51,-75,-51,-60,-51]]);
  assert.deepEqual(join(feeder, [0,...cross.slice(1)])[0],feeder);
  for (const r of [[4,4,-90,-49,-75,-49],[4,4,-75,-30,-75,-47]]) assert.deepEqual(join(r)[0],r);
  const seam = [4,4,12,25,0,25];
  assert.deepEqual(join(seam,[3,8,-1,5,-1,45])[0],seam);
}

// Chunks can repeat both halves. Keep each distinct route exactly once
// with its original one-way flag, even when intermediate samples differ.
{
  const up=[3,7,0,0,10,20,30,20,40,0], down=[3,7,0,0,10,-20,30,-20,40,0];
  const shifted=[3,7,0,0,15,20,25,20,40,0];
  const [ways,flags]=noderizeWays([up,down,shifted,down],[1,0,1,0]);
  assert.deepEqual(ways,[up,down]);
  assert.deepEqual(flags,[1,0]);
}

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
    // Actual Juso tiles in Daegu and Busan. One road ends just short of
    // the next cell. Both ribbons now contain the same junction vertex.
    for (const [cx,cz,x,z] of [[281,375,140637.66,187797.14],[364,549,182392.26,274949.34]]) {
      const d = decodeChunk((await kr0.buildChunk(cx, cz)).raw);
      const through = new Set(), ends = new Set();
      for (const r of d.roads) for (let i=0; i<r.pts.length; i+=2) {
        if (Math.hypot(r.pts[i]-x,r.pts[i+1]-z) > .12) continue;
        (i === 0 || i+2 === r.pts.length ? ends : through).add(r);
      }
      assert.ok(ends.size && through.size, 'shared T vertex at '+cx+','+cz);
    }
    // Two sides of the same block have identical endpoints and vertex counts.
    const block = decodeChunk((await kr0.buildChunk(-63,5)).raw).roads;
    for (const z of [2802.4,2888.5]) assert.ok(block.some(r => {
      for(let j=0;j<r.pts.length;j+=2)
        if (Math.hypot(r.pts[j]+31365,r.pts[j+1]-z)<.5) return true;
      return false;
    }), 'both sides of block at '+z);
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
    // The shipped Sangmu pack mixes original V-World buildings with
    // Overture gap fills. Check the source bit by outline, even after
    // the synthetic church point changes the kind of one building.
    const pack = inflateRawSync(fs.readFileSync(path.join(ROOT, 'public/korea', `m_${tx >> 5}_${tz >> 5}.bin`)));
    const sl = (tz & 31) * 32 + (tx & 31);
    const { recs } = decodeSlotRecords(pack, pack.readUInt32LE(4 + sl * 4), pack.readUInt32LE(8 + sl * 4), tx, tz);
    const outline = b => Array.from(b.pts, x => Math.round(x * 10)).join(',');
    // Use the chunk format only to round the geometry. The expected
    // height flag comes straight from each corresponding SKRB header.
    const shapes = decodeChunk(encodeChunk(tx, tz, recs.map(({ pts }) => ({ pts, h: 1, k: 1, flags: 0 })), [])).buildings;
    const expected = new Map(shapes.map((b, i) => [outline(b), recs[i].hdr & HEST_BIT ? 1 : 0]));
    assert.equal(expected.size, recs.length, 'unique source outlines in this fixture');
    for (const chunk of [d0, d1]) {
      assert.ok(chunk.buildings.some(b => expected.get(outline(b)) === 1), 'estimated gap fill present');
      assert.ok(chunk.buildings.some(b => expected.get(outline(b)) === 0), 'unflagged original present');
      for (const b of chunk.buildings) {
        const key = outline(b);
        assert.ok(expected.has(key), 'no OSM-only building in this fixture');
        assert.equal(b.hEst, expected.get(key), 'preserve source height flag for ' + key);
      }
    }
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
