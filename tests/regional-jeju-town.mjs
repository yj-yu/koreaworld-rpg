// [BLDG-D 91] 제주시 기본 건물 검사 (node tests/regional-jeju-town.mjs): 원도심 33.5130,126.5270 둘레 3 × 3 청크(이웃 5 × 5를 지어 모두 이웃 9개)
//  1. 제주 사각: src/korea-stream.js JEJU_BOX = public/props/jeju-data.js JEJU_BOX
//  2. buildChunk 제주 고침: 원도심 원 안 유리 벽 0, 낮은 집(k 2, h ≤ JEJU_LOW_H) 지붕은 모두 JEJU_ROOF 안이고 파랑(11)이 10 % 넘음,
//  3. jeju-walls: 결정적, 돌담 조각 ≥ 150, 틈 > 0, 모든 담 몸통이 건물 밖, 담 뒤 9 m 안 첫 건물이 낮은 집, 구역 원 안
//  4. town-fronts: 제주 사각을 넘기면 현무암 받침 > 0과 차양색이 JEJU_AWN, 안 넘기면 받침 0이고 나머지 항목은 같음(받침만 더함)
//  5. hanok-lanes create가 jeju-walls를 구역 원 2 km 안에서 만들고 update,dispose를 잇고, town-fronts create가 제주 사각을 넘김
import assert from 'node:assert/strict';
import fs from 'node:fs';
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
const SPOTS = [['jo', 33.5130, 126.5270]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
  for (const [, TX, TZ] of SITES) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const k = (TX + dx) + ',' + (TZ + dz); assert.ok(!manifest.chunks[k]); if (!raws.has(k)) raws.set(k, { tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw }); }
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




const { decodeChunk } = await import('../src/chunk-decode.js');
const KS = await import('../src/korea-stream.js'), JD = await import('../public/props/jeju-data.js');
// 1
assert.deepEqual(KS.JEJU_BOX, JD.JEJU_BOX, 'JEJU_BOX same in korea-stream and jeju-data');
// 2
const [, X0, Z0, TX0, TZ0] = SPOTS[0];
const [ox, oz] = toXZ(KS.JEJU_OLD[0], KS.JEJU_OLD[1]);
let glassOld = 0, low = 0, lowBad = 0, blue = 0;
for (const [, r] of raws) {
  const c = decodeChunk(r.buf);
  for (const B of c.buildings) {
    let cx = 0, cz = 0; for (let i = 0; i < B.pts.length; i += 2) { cx += B.pts[i]; cz += B.pts[i + 1]; } cx /= B.pts.length / 2; cz /= B.pts.length / 2;

    if (Math.hypot(cx - ox, cz - oz) < KS.JEJU_OLD[2] && (B.flags & 2)) glassOld++;
    if (B.k === 2 && B.h <= KS.JEJU_LOW_H) { low++; const ri = B.flags >> 2; if (!KS.JEJU_ROOF.includes(ri)) lowBad++; if (ri === 11) blue++; }
  }
}
assert.ok(glassOld === 0 && low > 500 && lowBad === 0 && blue > low * 0.1, `buildChunk Jeju: glassOld ${glassOld} low ${low} lowBad ${lowBad} blue ${blue}`);
// 3, 4
const JW = await import('../public/props/jeju-walls.js'), W = JW.make(L), zones = W.zonesOf(O);
const TF = (await import('../public/props/town-fronts.js')).make(L), JB = JD.jejuBoxXZ(O);
const makeGeo = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.norm, 3)); g.setAttribute('color', new THREE.BufferAttribute(p.col, 3)); if (p.idx) g.setIndex(new THREE.BufferAttribute(p.idx, 1)); return g; };
const key = it => [it.t, it.x, it.y, it.z, it.yaw, ...it.s].map(v => typeof v === 'number' ? v.toFixed(3) : v).join(',');
const res = { lanes: 0, walls: 0, gaps: 0, noHouse: 0, plinths: 0, awnJeju: 0, awnOther: 0 };
let bodies = 0;
const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
  const tx = TX0 + a, tz = TZ0 + b, nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const c = built.get((tx + dx) + ',' + (tz + dz)); if (c) nb.push(c); }
  if (nb.length < 9) continue;
  const c = built.get(tx + ',' + tz), blds = nb.flatMap(n => n.coll.filter(q => !q.bx && !q.tank && !q.ledge).flatMap(q => cc.quads(q))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, q => [q.x0 - 0.4, q.z0 - 0.4, q.x1 + 0.4, q.z1 + 0.4]);
  const inB = (px, pz) => bAt(px, pz).some(o => sp.isBldg(o) && sp.pip(px, pz, o.pts));
  const ctx = { tx, tz, roads, bAt, rd, H: () => 0, zones };
  const out = W.place(ctx), R = W.placeSteps.last;
  assert.equal(JSON.stringify(W.place(ctx)), JSON.stringify(out), 'deterministic');
  for (const k of ['lanes', 'walls', 'gaps', 'noHouse']) res[k] += R[k];
  for (const it of out) {
    assert.ok(it.x > tx * 500 - 40 && it.x < tx * 500 + 540 && it.z > tz * 500 - 40 && it.z < tz * 500 + 540 && zones.some(q => Math.hypot(it.x - q.x, it.z - q.z) < q.r + 40), 'wall near its chunk (segment midpoint owns it) and in a Jeju town');
    assert.ok(JD.BASALT.some(col => same(col, it.col)), 'basalt colour');
    if (it.s[0] === 0.5) {
      // 담 길이는 골목 방향(로컬 z): 양끝도 길 밖(예전엔 90도 돌아 골목을 가로막음)
      for (const e of [-0.45, 0.45]) assert.ok(!rd(it.x + Math.sin(it.yaw) * it.s[2] * e, it.z + Math.cos(it.yaw) * it.s[2] * e, 0, 6), 'wall runs along the lane, not across it');
      bodies++;
      assert.ok(!inB(it.x, it.z), 'wall body off buildings');
      const ex = Math.cos(it.yaw), ez = -Math.sin(it.yaw);
      let ok = false;
      for (const sd of [1, -1]) for (const d of JW.BEHIND) { const px = it.x + ex * sd * d, pz = it.z + ez * sd * d, o = bAt(px, pz).find(q => sp.isBldg(q) && sp.pip(px, pz, q.pts)); if (o) { if (o.k === 2 && o.top <= JW.LOW_H) ok = true; break; } }
      assert.ok(ok, 'a low house behind the wall');
    }
  }
  const tctx = { tx, tz, coll: c.coll, bAt, rd, H: () => 0, shop: c.shop ? makeGeo(c.shop) : null, mode: 'fullb' };
  const t0 = TF.place(tctx), t1 = TF.place({ ...tctx, jeju: JB });
  const plinth = it => it.t === 0 && it.s[1] === 0.5 && it.s[2] === 0.06 && JD.BASALT.some(col => same(col, it.col));
  assert.ok(!t0.some(plinth), 'no plinths without the Jeju box');
  const t1b = t1.filter(it => !plinth(it));
  res.plinths += t1.length - t1b.length;
  assert.equal(t1b.length, t0.length, 'Jeju box only adds plinths');
  for (let i = 0; i < t0.length; i++) {
    assert.equal(key(t1b[i]), key(t0[i]), 'same items apart from plinths and colours');
    if (t0[i].p) { if (JD.JEJU_AWN.some(col => same(col, t1b[i].col))) res.awnJeju++; else res.awnOther++; }
  }
}
assert.equal(bodies, res.walls, 'every wall body checked');
assert.ok(res.walls >= 150 && res.gaps > 0 && res.plinths > 0 && res.awnJeju > 0 && res.awnOther === 0, `Jeju town ${JSON.stringify(res)}`);
// 5
const srcH = fs.readFileSync('public/props/hanok-lanes.js', 'utf8'), srcT = fs.readFileSync('public/props/town-fronts.js', 'utf8');
assert.ok(/import \{ make as makeJejuWalls, NEAR_ON as JW_ON, NEAR_OFF as JW_OFF \} from '\.\/jeju-walls\.js';/.test(srcH) && /jw = JWM\.create\(o\)/.test(srcH) && /jw\?\.update\(t0, p\)/.test(srcH) && /jw\?\.dispose\(\)/.test(srcH), 'hanok-lanes hosts jeju-walls');
assert.ok(/placeSteps\(\{ \.\.\.ctx, mode: 'fullb', cover: o\.coverAt, jeju: JB \}\)/.test(srcT), 'town-fronts runtime passes the Jeju box');
console.log('[PASS] regional-jeju-town', JSON.stringify({ glassOld, low, blue, ...res }));
process.exit(0);
