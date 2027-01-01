// [BLDG-B] Mid-size city centres as regional downtowns (public/traffic-ext/nightlife.js NIGHT_SPOTS, gpu-a shots-1214-n: Gimhae downtown
// 1, 6 and 7 street lamps within 80 m at 20:00 at 35.23455,128.88271 / 35.23427,128.88126 / 35.23454,128.88007; Jinju streets 0 to 2
// citizens within 80 m). Estimated middles. Checks:
//  0. the rule: for every new centre the 500 m chunk of most retail + leisure capacity (public/korea/cp_*.bin, 3 x 3 summed) within
//     2.5 km of its listed middle lies within 400 m of it, with a 3 x 3 sum of 15000 or more and its own retail 1500 or more (Gimhae: the
//     listed middle within 400 m of that chunk's capacity middle); the spots 1.5 km or more apart from each other;
//  1. the crowd (public/npc/regional-crowd.js): at the Gimhae shot points and Jinju downtown a downtown at 20:00 (Wednesday) and the
//     street density lifted against 2 km away;
//  2. the downtown lane lamps (public/props/downtown-lamps.js) on real worker-built chunks: 4 or more within 80 m of each Gimhae shot point
//     and of Jinju downtown.
// Run: node tests/regional-city-centres.mjs (offline)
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
const SPOTS = [['gimhae-1', 35.23455, 128.88271], ['gimhae-6', 35.23427, 128.88126], ['gimhae-7', 35.23454, 128.88007], ['jinju-c', 35.1941, 128.0816]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
const SITES = SPOTS.map(([id, , , tx, tz]) => [id, tx, tz]);
const origFetch = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/'); if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 }); };
const raws = new Map();
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
  for (const [, TX, TZ] of SITES) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const k = (TX + dx) + ',' + (TZ + dz); assert.ok(!manifest.chunks[k]); if (!raws.has(k)) raws.set(k, { tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw }); }
} finally { globalThis.fetch = origFetch; }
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
const DL = (await import('../public/props/downtown-lamps.js'));
const DM = DL.make(L), SPOTS_W = DM.spotsOf(O);

const NS = (await import('../public/traffic-ext/nightlife.js')).NIGHT_SPOTS;
const NEW = ['Gimhae', 'Jinju', 'Pohang', 'Cheonan', 'Cheongju', 'Jeonju', 'Suncheon', 'Mokpo', 'Wonju', 'Gangneung', 'Gyeongju', 'Iksan', 'Gunsan', 'Yeosu', 'Chuncheon'];
// 0) the rule
{
  const { decodeKCapTile } = await import('../public/npc/regional-crowd.js');
  const cell = new Map(), inf = b => { try { return zlib.inflateRawSync(b); } catch { return zlib.inflateSync(b); } };
  const need = new Set(NEW.map(n => { const s = NS.find(q => q[0] === n); const [x, z] = toXZ(s[1], s[2]); return [Math.floor(x / 16000), Math.floor(z / 16000)]; }).flatMap(([gx, gz]) => { const o = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) o.push((gx + i) + '_' + (gz + j)); return o; }));
  for (const k of need) { const f = `public/korea/cp_${k}.bin`; if (!fs.existsSync(f)) continue; const [gx, gz] = k.split('_').map(Number); for (const [tx, tz, c] of decodeKCapTile(ab(inf(fs.readFileSync(f))), gx, gz)) cell.set(tx + ',' + tz, c); }
  const com = (tx, tz) => { let s = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = cell.get((tx + i) + ',' + (tz + j)); if (c) s += c[3] + c[4]; } return s; };
  const out = [];
  for (const n of NEW) {
    const s = NS.find(q => q[0] === n); assert.ok(s, `${n} in NIGHT_SPOTS`);
    const [X, Z] = toXZ(s[1], s[2]); let best = null;
    for (let tx = Math.floor((X - 2500) / 500); tx <= Math.floor((X + 2500) / 500); tx++) for (let tz = Math.floor((Z - 2500) / 500); tz <= Math.floor((Z + 2500) / 500); tz++) { const v = com(tx, tz); if (!best || v > best[0]) best = [v, tx, tz]; }
    let sx = 0, sz = 0, sw = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = cell.get((best[1] + i) + ',' + (best[2] + j)); if (c) { const w = c[3] + c[4]; sx += w * (best[1] + i + 0.5) * 500; sz += w * (best[2] + j + 0.5) * 500; sw += w; } }
    const d = Math.hypot(sx / sw - X, sz / sw - Z), own = cell.get(best[1] + ',' + best[2]);
    assert.ok(best[0] >= 15000 && own[3] >= 1500, `${n}: commercial enough (${best[0]}, retail ${own[3]})`);
    assert.ok(d < 400, `${n}: listed middle ${d.toFixed(0)} m from the capacity middle`);
    out.push(`${n} ${best[0]} ${d.toFixed(0)} m`);
  }
  const P = NS.map(q => [q[0], ...toXZ(q[1], q[2])]);
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) assert.ok(Math.hypot(P[i][1] - P[j][1], P[i][2] - P[j][2]) >= 1500, `${P[i][0]} and ${P[j][0]} 1.5 km apart`);
  console.log('[PASS] 0. ' + out.join(', '));
}
// 1) the crowd
{
  const { createRegionalCrowd } = await import('../public/npc/regional-crowd.js');
  const C = createRegionalCrowd({ markets: [] }, toXZ), out = [];
  for (const [id, x, z] of SPOTS) {
    const r = C.at(x, z, 20, 11, 3), far = C.at(x + 2000, z + 2000, 20, 11, 3), name = id.startsWith('gimhae') ? 'Gimhae' : 'Jinju';
    assert.equal(r.down, name, `${id}: in the ${name} downtown`);
    assert.ok(r.f > far.f * 1.2, `${id}: evening crowd lifted (${r.f.toFixed(2)} against ${far.f.toFixed(2)})`);
    out.push(`${id} ${r.f.toFixed(2)}/${far.f.toFixed(2)}`);
  }
  console.log('[PASS] 1. Wednesday 20:00 crowd: ' + out.join(', '));
}
// 2) lamps
{
  const res = {};
  for (const [id, x, z, TX, TZ] of SPOTS) {
    const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
    const blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
    const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
    const lamps = [];
    for (const n of nb) { DM.place({ tx: n.tx, tz: n.tz, bAt, rd, H: () => 0, roads, spots: SPOTS_W }); lamps.push(...DM.placeSteps.last.lamps); }
    const in80 = lamps.filter(l => Math.hypot(l.x - x, l.z - z) < 80).length;
    assert.ok(in80 >= 4, `${id}: downtown lamps within 80 m (${in80})`);
    res[id] = in80;
  }
  console.log('[PASS] 2. downtown lamps within 80 m: ' + JSON.stringify(res));
}
console.log('=== REGIONAL CITY CENTRES TESTS PASSED ===');
process.exit(0);
