// [BLDG-D] gpu-a shots-1214-k 목포 3: 원도심 다섯 자리가 같은 3 ~ 5층 상자 검사 (node tests/regional-oldtown-facades.mjs)
//   public/props/old-town.js(hanok-lanes.js create가 같이 만듦): 추정 구역 안 낮은 워커 건물(지반 위 2.5 ~ 12.5 m) 벽마다 근대 벽돌,회반죽 입면 껍질 + 창, 회반죽 사각 집 모임지붕
//  1. 구역: 목포 하나, 쏜 다섯 자리(mp0 ~ mp4)가 구역 안
//  2. 목포 3 × 3(워커 빌드, 런타임 지형 높이): 결정적, 입힌 건물 120+(벽돌,회반죽 둘 다, 지붕 1+), 쏜 자리마다 60 m 안 입힌 건물 2+
//     벽 판마다: 가장 가까운 입힌 건물 변에서 0.06 m 바깥(그 건물 안 아님), 위 = 그 건물 옥상, 밑 = 지반 − 0.2. 창 틀은 벽 판보다 바깥
//     입힌 건물 = 가운데가 구역 안이고 높이 2.5 ~ 12.5 m인 것 전부(빠짐,더함 없음). 구역 없는 청크(오동도)는 빈 배열
//  3. 런타임: old-town create가 old-town 메시를 그림(쏜 자리 둘레), dispose 뒤 장면 빔. hanok-lanes가 만들어 넘김(oldTown)
import { regionalRoadQueries } from './lib/regional-road-queries.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const SPOTS = [['mokpo', 34.7878, 126.3832]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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

// 하네스 충돌체 top은 평지 0 기준(가짜 평지 격자 워커)이라 껍질 지반도 0 (tests/regional-oldtown-gunsan.mjs와 같음). 실제 지형을 섞으면 건물이 땅에 묻힌 높이로 재어진다
const H = () => 0, [, X, Z] = SPOTS[0];
const OT = await import('../public/props/old-town.js'), M = OT.make(L), zones = M.zonesOf(O);
// 1
assert.deepEqual(OT.OLD_TOWNS.map(t => t.id), ['mokpo']);
const SHOTS = [[34.7880, 126.3840], [34.7888, 126.3830], [34.7872, 126.3850], [34.7885, 126.3855], [34.7875, 126.3828]].map(([la, lo]) => toXZ(la, lo));
for (const [x, z] of SHOTS) assert.ok(sp.pip(x, z, zones[0].P), 'shot spot inside the quarter');
// 2
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const tot = { buildings: 0, brick: 0, plaster: 0, roofs: 0, windows: 0 }, skinned = [];
let panels = 0, frames = 0, bad = 0;
for (const c of built.values()) {
  const ctx = { tx: c.tx, tz: c.tz, coll: c.coll, H, zones }, items = M.place(ctx), rec = { ...M.placeSteps.last };
  assert.deepEqual(M.place(ctx), items, 'deterministic');
  for (const k in tot) tot[k] += rec[k];
  const mine = c.coll.filter(b => { if (!sp.isBldg(b) || !b.pts || b.bx || b.tank || b.ledge || b.in) return false; const P = b.pts, n = P.length >> 1; let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += P[i * 2]; cz += P[i * 2 + 1]; } cx /= n; cz /= n; if (!sp.pip(cx, cz, zones[0].P)) return false; let g = Infinity; for (let i = 0; i < n; i++) g = Math.min(g, H(P[i * 2], P[i * 2 + 1])); const h = b.top - g; b._g = g; b._c = [cx, cz]; return h >= OT.HMIN && h <= OT.HMAX; });
  assert.equal(rec.buildings, mine.length, 'every low quarter building skinned, nothing else');
  skinned.push(...mine);
  const edges = mine.flatMap(b => { const P = b.pts, n = P.length >> 1; return Array.from({ length: n }, (_, i) => [b, P[i * 2], P[i * 2 + 1], P[((i + 1) % n) * 2], P[((i + 1) % n) * 2 + 1]]); });
  for (const it of items) {
    if (it.s[2] === 0.1) {
      panels++;
      // 그 벽의 건물: 변에서 0.06 m 바깥, 그 건물 밖, 위 = 그 옥상, 밑 = 그 지반 − 0.2(맞벽이면 이웃 변도 가까움)
      const own = edges.filter(e => Math.abs(segD(it.x, it.z, ...e.slice(1)) - OT.OUT) < 0.02 && !sp.pip(it.x, it.z, e[0].pts) && Math.abs(it.y + it.s[1] / 2 - e[0].top) < 1e-6 && Math.abs(it.y - it.s[1] / 2 - (e[0]._g - 0.2)) < 1e-6);
      assert.ok(own.length >= 1, 'panel 0.06 m outside its wall, from ground - 0.2 to the roof');
    } else if (it.s[2] === 0.06 && (it.s[0] === 1.1 || it.s[0] === 1.8)) {
      frames++;
      let d = Infinity, inside = false; for (const e of edges) d = Math.min(d, segD(it.x, it.z, ...e.slice(1))); for (const b of mine) if (sp.pip(it.x, it.z, b.pts)) inside = true;
      if (!(!inside && d > OT.OUT + 0.05 && d < 0.2)) { console.log('BAD frame', d.toFixed(3), inside, it.x.toFixed(1), it.z.toFixed(1)); bad = (bad || 0) + 1; }
    }
  }
}
assert.equal(bad, 0, 'every window frame in front of its wall, outside all buildings');
assert.ok(tot.buildings >= 120 && tot.brick > 0 && tot.plaster > 0 && tot.roofs >= 1 && tot.windows > tot.buildings, `skinned ${JSON.stringify(tot)}`);
for (const [x, z] of SHOTS) assert.ok(skinned.filter(b => Math.hypot(b._c[0] - x, b._c[1] - z) < 60).length >= 2, 'skinned buildings at each shot spot');
{
  const [ox, oz] = toXZ(34.7440, 127.7518);
  assert.deepEqual(M.place({ tx: Math.floor(ox / 500), tz: Math.floor(oz / 500), coll: [...built.values()][0].coll, H, zones }), [], 'no quarter in this chunk: nothing');
}
// 3
const cc2 = new ChunkCollider(); for (const [k, c] of built) cc2.setChunk(k, c.coll);
const streamer = { root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, ...regionalRoadQueries(built), korea: { buildChunk: async () => ({ signs: [] }) } };
const scene = new THREE.Scene();
const host = (await import('../public/props/hanok-lanes.js')).make(L);
const layer = host.create({ scene, streamer, coll: cc2, isLowSpec: () => false, heightAt: H, manifest: { origin: O, chunks: {} } });
const away = { x: 138959, z: -7885 };
layer.update(1 / 60, away);
assert.ok(!layer.oldTown && !layer.mesh, 'no facade or lane buffers in Pyeongchang');
layer.update(1 / 60, { x: X + 1400, z: Z });
const warm = layer.oldTown.mesh;
assert.ok(!warm.frustumCulled && !layer.mesh, 'only the nearby layer warms before entering draw range');
layer.update(1 / 60, { x: X + 2200, z: Z });
assert.equal(layer.oldTown.mesh, warm, 'a short turn keeps the warm mesh');
const p = { x: X, y: 0, z: Z };
for (let f = 0; f < 6000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
const om = scene.getObjectByName('old-town');
assert.ok(om && om === layer.oldTown.mesh && om.count >= panels * 0.5 && om.count === layer.oldTown.items.length, `runtime old-town boxes ${om?.count}`);
const rt = om.count;
let disposed = 0;
for (const mesh of [om, layer.oldTown.lights]) mesh.addEventListener('dispose', () => disposed++);
layer.update(1 / 60, away);
assert.equal(disposed, 2);
assert.ok(!layer.oldTown && !scene.getObjectByName('old-town-lights'));
for (let f = 0; f < 6000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
assert.notEqual(layer.oldTown.mesh, om);
assert.equal(layer.oldTown.mesh.count, rt, 'same facade coverage after returning');
const gunsan = zones.find(z => z.id === 'gunsan');
layer.update(1 / 60, away);
layer.update(1 / 60, { x: gunsan.x0, z: gunsan.z0 });
assert.ok(layer.oldTown && !layer.mesh, 'Gunsan also activates facades independently');
layer.dispose();
layer.update(1 / 60, p);
assert.equal(scene.children.length, 0, 'dispose');
console.log('[PASS] regional-oldtown-facades', JSON.stringify({ ...tot, panels, frames, runtime: rt }));
process.exit(0);
