// [BLDG-B] Regional lamp density and the Daejeon station plaza (gpu-a shots-1214-q and 1214-r; estimated layers):
//  - public/props/block-yards.js: yard aisle lamps on every other aisle (one per about 770 m2, was 384 m2); no yard, park or plaza lamp
//    of it within LANT_CLR m of a palace lantern (palace-lanterns-data.js, heritage-sites.js);
//  - public/props/open-lamps.js: in a KTX station circle only the ground within RAIL_CLR m of a track (public/korea/rw tiles) and DOOR_R m
//    of a door is left out (was the whole 300 m circle), bare ground there counts as paving; a car park site of lot-gates.json leaves out
//    only LOT_CLR m round its lots' gate, stalls and lanes (was 300 m); no lamp within LANT_CLR m of a palace lantern.
// On real worker-built chunks, lamps within 80 m (lanterns / yard lamps / open-ground lamps):
//  1. Daejeon Jungang market 36.32966,127.42912 and 36.32907,127.43011: yard lamps 12 or fewer and 10 or fewer (were 18 and 14);
//  2. Suwon Hwaseong Haenggung 37.282023,127.014018 (41 lanterns): 6 or fewer yard and open lamps (were 37); 37.2812,127.0145 26 or
//     fewer in all (was 43, now 23), 37.2820,127.0150 42 or fewer (was 50, now 39);
//  3. Daejeon station plaza 36.33288,127.43309: 4 or more open lamps (was 0); the track yard at 36.3313,127.4348: none; every open lamp
//     in a KTX circle 24 m or more from a track (RAIL_CLR + the 9 m clearance of open ground); none within LANT_CLR of a lantern;
//  4. elsewhere unchanged: Dongseong-ro 35.8680,128.5970 and Gimhae 35.23455,128.88271 open lamps as before (1 and 1).
// Run: node tests/regional-lamp-density.mjs (offline)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const PTS = [['jm-85', 36.32966, 127.42912], ['jm-75', 36.32907, 127.43011], ['hg0', 37.282023, 127.014018], ['hgp', 37.2812, 127.0145], ['hg-e', 37.2820, 127.0150], ['ds-plaza', 36.33288, 127.43309], ['rail1', 36.3313, 127.4348], ['dongseong', 35.8680, 128.5970], ['gimhae-1', 35.23455, 128.88271]];
const SPOTS = PTS.map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
const SITES = SPOTS.map(([id, , , tx, tz]) => [id, tx, tz]);
const origFetch = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/'); if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 }); };
const raws = new Map(), TT = new Map();
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
  for (const [, TX, TZ] of SITES) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const k = (TX + dx) + ',' + (TZ + dz); assert.ok(!manifest.chunks[k]); if (!raws.has(k)) raws.set(k, { tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw }); }
  for (const [, , , TX, TZ] of SPOTS) for (let a = Math.floor((TX * 500 - 560) / 1000); a <= Math.floor((TX * 500 + 1060) / 1000); a++) for (let b = Math.floor((TZ * 500 - 560) / 1000); b <= Math.floor((TZ * 500 + 1060) / 1000); b++) if (!TT.has(a + ',' + b)) TT.set(a + ',' + b, decodeTerrainTile(await kr.buildTerrain(a, b, undefined, false), 1));
} finally { globalThis.fetch = origFetch; }
const cover = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); return t ? t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)] : 0; };
let last, rr; const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = new Map();
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } }); await ready;
  for (const [k, r] of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.set(k, { ...r, coll: last.coll, roads: last.roadSegs, shop: last.shop }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring, hash: sp.hash };
const cc = new ChunkCollider(); for (const [k, c] of built) cc.setChunk(k, c.coll);
globalThis.__cov = 1;
const DL = (await import('../public/props/downtown-lamps.js'));
const DM = DL.make(L), SPOTS_W = DM.spotsOf(O);



const OLm = (await import('../public/props/open-lamps.js')).make(L);
const RD = p => JSON.parse(fs.readFileSync('public/' + p, 'utf8'));
const EXa = OLm.exOf([RD('props-ext/ktx-stations.json'), RD('data/lot-gates.json'), RD('props/rest-areas.json')]);
const SPm = await import('../public/props/small-parks-data.js');
const PK = OLm.parksOf(SPm.SMALL_PARKS);
const ks = RD('props-ext/ktx-stations.json').s.map(q => [q[1], q[2]]), rails = [];
for (const t of new Set(ks.map(([x, z]) => Math.floor(x / 16000) + '_' + Math.floor(z / 16000)))) for (const [, a] of RD('korea/rw_' + t + '.json').t) { let x = 0, z = 0, px = null, pz = null; for (let i = 0; i + 2 < a.length; i += 3) { x += a[i]; z += a[i + 1]; const X = x / 10, Z = z / 10; if (px !== null && ks.some(([sx, sz]) => Math.hypot(X - sx, Z - sz) < 800)) rails.push([px, pz, X, Z]); px = X; pz = Z; } }

const BYm = (await import('../public/props/block-yards.js')).make(L);
const BEX = BYm.exOf([RD('props-ext/ktx-stations.json'), RD('data/lot-gates.json'), RD('props/rest-areas.json')]), BPK = BYm.parksOf(SPm.SMALL_PARKS), BMK = BYm.lotCircles({ manifest: { origin: O, chunks: {} } });
const res = {};
for (const [id, x, z, TX, TZ] of SPOTS) {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
  const cc = new ChunkCollider(); for (const n of nb) cc.setChunk(n.tx + ',' + n.tz, n.coll);
  const blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  let by = 0, ol = 0;
  for (const n of nb) {
    const o1 = BYm.place({ tx: n.tx, tz: n.tz, coll: n.coll, blds, bAt, rd, H: () => 0, cover, roads, ex: BEX, parks: BPK, mk: BMK, trunks: [], lots: true, plazas: true, parkLights: true });
    by += o1.filter(it => it.lh && Math.hypot(it.x - x, it.z - z) < 80).length;
    OLm.place({ tx: n.tx, tz: n.tz, coll: n.coll, blds, bAt, rd, H: () => 0, cover, roads, ex: EXa, parks: PK, mk: [], lit: null, rails });
    ol += OLm.placeSteps.last.lamps.filter(l => Math.hypot(l.x - x, l.z - z) < 80).length;
  }
  const PLm = await import('../public/props/palace-lanterns-data.js'); const lan = PLm.PALACE_LANTERNS.flatMap(([, P]) => P).filter(([a, b]) => Math.hypot(a - x, b - z) < 80).length;
  res[id] = [lan, by, ol];
}
console.log('[info] lanterns / yard lamps / open lamps within 80 m: ' + JSON.stringify(res));
assert.ok(res['jm-85'][1] <= 12 && res['jm-75'][1] <= 10, '1. Jungang market yard lamps thinned');
assert.ok(res.hg0[0] >= 30 && res.hg0[1] + res.hg0[2] <= 6, '2. Haenggung: lanterns kept, yard and open lamps left out by them');
assert.ok(res.hgp[0] + res.hgp[1] + res.hgp[2] <= 26 && res['hg-e'][0] + res['hg-e'][1] + res['hg-e'][2] <= 42, `2. ${res.hgp} / ${res['hg-e']}`);
assert.ok(res['ds-plaza'][2] >= 4, `3. station plaza lit (${res['ds-plaza'][2]})`);
assert.equal(res.rail1[2], 0, '3. none on the track yard');
assert.ok(res.dongseong[2] === 1 && res['gimhae-1'][2] === 1, '4. open lamps elsewhere as before');
// 3. every open lamp in a KTX circle clear of the tracks, none by a lantern (all spots' chunks)
{
  const LANT = (await import('../public/props/palace-lanterns-data.js')).PALACE_LANTERNS.flatMap(([, P]) => P);
  const segD = (x, z, [ax, az, bx, bz]) => { const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / l2)); return Math.hypot(x - ax - vx * t, z - az - vz * t); };
  let n = 0;
  for (const [, , , TX, TZ] of SPOTS) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const c = built.get((TX + dx) + ',' + (TZ + dz)); if (!c) continue;
    const cc = new ChunkCollider(); cc.setChunk(c.tx + ',' + c.tz, c.coll);
    const blds = c.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b)), rd = sp.run(sp.roadIndex(c.roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
    OLm.place({ tx: c.tx, tz: c.tz, coll: c.coll, blds, bAt, rd, H: () => 0, cover, roads: c.roads, ex: EXa, parks: PK, mk: [], lit: null, rails });
    for (const l of OLm.placeSteps.last.lamps) {
      n++;
      assert.ok(!LANT.some(([a, b]) => Math.hypot(a - l.x, b - l.z) < 40), 'no open lamp by a lantern');
      if (EXa.some(e => e[3]?.length && Math.hypot(e[0] - l.x, e[1] - l.z) < e[2])) assert.ok(rails.every(r => segD(l.x, l.z, r) >= 23.9), `open lamp ${l.x.toFixed(0)},${l.z.toFixed(0)} clear of the tracks`);
    }
  }
  console.log(`[PASS] 1 to 4 (${n} open lamps checked)`);
}
console.log('=== REGIONAL LAMP DENSITY TESTS PASSED ===');
