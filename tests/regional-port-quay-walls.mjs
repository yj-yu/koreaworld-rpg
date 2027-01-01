// 항만 안벽 앞치마,벽(public/props/ports.js 'apron') 검사: 크레인 안벽과 물 사이 해안 모래 띠 덮기 (node tests/regional-port-quay-walls.mjs)
//  gpu-a shots-1212-g 2, 3: 부산 신항(35.0750,128.8300 근처 안벽), 광양(34.9100,127.7000 근처 안벽)에서 크레인 다리 아래가 모래 해변처럼 보임
//  1. 지금 모습 고정: 두 안벽 가운데 청크의 안벽 띠(d −40 ~ 처음 물 칸)에 오프라인 지형 모래 칸(cover 8)이 있음
//  2. 실제 오프라인 지형(korea-stream buildTerrain 높이, 가장 가까운 칸 coverAt)으로 배치: 앞치마마다 물 쪽 끝 바로 다음(dE + 1)이 물 칸,
//     띠 안 모래 표본의 90% 이상이 앞치마 밑(앞치마 있는 조각), 앞치마 밑 땅 높이 ≤ 윗면(모래가 뚫고 안 나옴), 벽 밑 ≤ 물가 땅 − 2,
//     앞치마 가운데 선이 건물 밖(뒤 건물이 있으면 뒤 끝을 그 앞으로 당김), 크레인 다리 90% 이상이 앞치마 위. 결정적
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile, TERRAIN_TILE_SIZE } from '../src/chunk-decode.js';

const ports = JSON.parse(fs.readFileSync('public/props/ports.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const sp = await import('../src/street-props.js');
const PR = (await import('../public/props/ports.js')).make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg });
const quays = PR.quaysOf(ports), samples = PR.samplesOf(quays);
const nearestQ = (lat, lon) => { const [x, z] = toXZ(lat, lon); return quays.slice().sort((a, b) => Math.hypot(a.ox + a.ux * a.len / 2 - x, a.oz + a.uz * a.len / 2 - z) - Math.hypot(b.ox + b.ux * b.len / 2 - x, b.oz + b.uz * b.len / 2 - z))[0]; };
const SITES = [['busan', 35.075, 128.83], ['gwangyang', 34.91, 127.717]].map(([id, la, lo]) => {
  const q = nearestQ(la, lo), x = q.ox + q.ux * q.len / 2, z = q.oz + q.uz * q.len / 2;
  return { id, q, x, z, TX: Math.floor(x / CHUNK_SIZE), TZ: Math.floor(z / CHUNK_SIZE), raws: [] };
});
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
const tiles = new Map();
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (const st of SITES) {
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { assert.ok(!manifest.chunks[`${st.TX + dx},${st.TZ + dz}`]); st.raws.push({ tx: st.TX + dx, tz: st.TZ + dz, buf: (await kr.buildChunk(st.TX + dx, st.TZ + dz)).raw }); }
    const T0 = Math.floor((st.TX - 1) * CHUNK_SIZE / TERRAIN_TILE_SIZE), T1 = Math.floor((st.TX + 2) * CHUNK_SIZE / TERRAIN_TILE_SIZE), U0 = Math.floor((st.TZ - 1) * CHUNK_SIZE / TERRAIN_TILE_SIZE), U1 = Math.floor((st.TZ + 2) * CHUNK_SIZE / TERRAIN_TILE_SIZE);
    for (let a = T0; a <= T1; a++) for (let b = U0; b <= U1; b++) if (!tiles.has(a + ',' + b)) tiles.set(a + ',' + b, decodeTerrainTile(await kr.buildTerrain(a, b)));
  }
} finally { globalThis.fetch = origFetch; }
const tileOf = (x, z) => tiles.get(Math.floor(x / TERRAIN_TILE_SIZE) + ',' + Math.floor(z / TERRAIN_TILE_SIZE));
const ter = (x, z) => !!tileOf(x, z);
const coverAt = (x, z) => { const t = tileOf(x, z); if (!t) return 0; const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell); return t.cover[j * t.n + i]; };
const HT = (x, z) => { const t = tileOf(x, z), u = (x - t.x0) / t.cell, v = (z - t.z0) / t.cell, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, h = (a, b) => t.heights[b * t.n + a]; return (h(i, j) * (1 - fu) + h(i + 1, j) * fu) * (1 - fv) + (h(i, j + 1) * (1 - fu) + h(i + 1, j + 1) * fu) * fv; };
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const st of SITES) st.built = st.raws.map(r => { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); return { tx: r.tx, tz: r.tz, coll: last.coll, roads: last.roadSegs }; });
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const inside = (it, x, z) => { const dx = x - it.x, dz = z - it.z, c = Math.cos(it.yaw), s = Math.sin(it.yaw); return Math.abs(dx * c - dz * s) <= it.s[0] / 2 + 1e-6 && Math.abs(dx * s + dz * c) <= it.s[2] / 2 + 1e-6; };
const res = {};
for (const st of SITES) {
  const blds = st.built.flatMap(c => c.coll.filter(b => sp.isBldg(b) && b.pts)), roads = st.built.flatMap(c => c.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const bld = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  const ctx = { tx: st.TX, tz: st.TZ, bAt, rd, H: HT, ter, cover: coverAt, samples }, items = PR.place(ctx), stt = { ...PR.placeSteps.last };
  assert.deepEqual(PR.place(ctx), items, 'deterministic');
  const aprons = items.filter(i => Math.abs(i.s[0] - 10.02) < 1e-9 && i.s[1] > 1), kerbs = items.filter(i => Math.abs(i.s[0] - 10.02) < 1e-9 && Math.abs(i.s[1] - 0.25) < 1e-9);
  assert.equal(aprons.length, stt.aprons); assert.equal(kerbs.length, stt.aprons);
  assert.ok(aprons.length >= 10, `${st.id}: quay aprons in the centre chunk (${aprons.length})`);
  // 같은 안벽 틀(이 청크 닻의 안벽)
  const own = (samples.get(st.TX + ',' + st.TZ) || []).filter(a => a.k === 'apron');
  let sand = 0, covered = 0;
  for (const a of own) {
    const q = a.q, at = (u, d) => [q.ox + q.ux * (a.u + u) + q.nx * d, q.oz + q.uz * (a.u + u) + q.nz * d];
    let dW = null;
    for (let d = -40; d <= 100; d += 2) if (coverAt(...at(0, d)) === 3) { dW = d; break; }
    if (dW === null) continue;
    const ap = aprons.find(p => inside(p, ...at(0, dW - 2)));
    for (let u = -4; u <= 4; u += 2) for (let d = -38; d <= dW - 2; d += 2) {
      const [x, z] = at(u, d);
      if (coverAt(x, z) !== 8) continue;
      sand++;
      if (ap && inside(ap, x, z)) covered++;
    }
  }
  assert.ok(sand >= 5, `${st.id}: the offline ground has sand cells in the quay band before the fix (${sand})`);
  assert.ok(covered / sand >= 0.9, `${st.id}: sand in the quay band under an apron ${covered}/${sand}`);
  for (const p of aprons) {
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw), top = p.y + p.s[1] / 2, bot = p.y - p.s[1] / 2;
    // 로컬 z = 물 쪽(+n): 물 쪽 끝 + 1m가 물
    const q = quays.find(q => Math.abs(Math.atan2(-q.uz, q.ux) - p.yaw) < 1e-9 && (p.x - q.ox) * q.nx + (p.z - q.oz) * q.nz + p.s[2] / 2 <= 100.05 && (p.x - q.ox) * q.nx + (p.z - q.oz) * q.nz - p.s[2] / 2 >= -40.05);
    assert.ok(q, 'apron belongs to a quay frame');
    const ex = p.x + q.nx * (p.s[2] / 2 + 1), ez = p.z + q.nz * (p.s[2] / 2 + 1);
    assert.equal(coverAt(ex, ez), 3, 'water right after the quay wall');
    for (let a = -1; a <= 1; a++) for (let b = -0.95; b <= 0.95; b += 0.19) { const lx = a * 4.9, lz = b * p.s[2] / 2, x = p.x + lx * c + lz * s, z = p.z - lx * s + lz * c; assert.ok(HT(x, z) <= top + 1e-6, 'no ground pokes through the apron'); }
    assert.ok(bot <= HT(ex + q.nx * 5, ez + q.nz * 5) - 2 + 1e-6, 'wall reaches below the waterline ground');
    for (let b = -0.9; b <= 0.9; b += 0.05) assert.ok(!bld(p.x + q.nx * b * p.s[2] / 2, p.z + q.nz * b * p.s[2] / 2), 'apron centre line outside buildings');
  }
  const legs = items.filter(i => Math.abs(i.s[1] - 42) < 1e-9), on = legs.filter(l => aprons.some(p => inside(p, l.x, l.z))).length;
  assert.ok(!legs.length || on / legs.length >= 0.9, `${st.id}: crane legs on the apron ${on}/${legs.length}`);
  res[st.id] = { aprons: aprons.length, sand, covered, legs: legs.length, on };
}
console.log(`[PASS] regional-port-quay-walls ${Object.entries(res).map(([k, r]) => `${k}: ${r.aprons} apron segments, quay-band sand ${r.covered}/${r.sand} covered, crane legs on apron ${r.on}/${r.legs}`).join(' | ')}`);
