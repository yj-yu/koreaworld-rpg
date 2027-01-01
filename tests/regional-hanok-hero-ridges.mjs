// 전주 한옥마을 35.8150,127.1530 흰 용마루(gpu-a shots-1211-m 2, shots-1212-b 1)의 실제 출처와 고침 검사 (node tests/regional-hanok-hero-ridges.mjs)
//  1. 그 청크(35.8150 청크)를 실제 실행처럼 히어로 목록(world-static heroLandmarks)을 넣고 짓기: 촬영 자리는 palace-kr-hanok-jeonju 히어로 배제 구역 안,
//     워커 기와 우진각(gw, 흰 용마루 상자를 그리는 유일한 워커 지붕)은 자리 60m 안에 0동(히어로 없이 지으면 있음 = 배제로 빠짐).
//     남은 gw 지붕은 모두(한옥 구역 판정 없이) giwa-ridges 덮개가 하나씩, 덮개가 워커 흰 상자(길이 2hl + 0.3, 폭 0.3, −0.1 ~ +0.2)를 감쌈
//  2. 보이는 지붕 = 히어로 GLB: 한옥마을 GLB(palace-kr-hanok-*) 20개에 gen_palaces.py 양성 흰색(0xe9e5dc) 정점이 0, 짙은 기와 단 색 정점이 있음,
//     scripts/darken-hanok-ridges.mjs --check 통과. 자리를 덮는 전주 히어로 GLB마다 짙은 용마루 정점이 지붕 위쪽(GLB 높이 상위)에 있음
//  3. 궁궐,사찰,경기전 GLB(양성 바름이 맞는 곳)는 흰 용마루 그대로
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setSeoulHeroLandmarks, heroLandmarkExclusion, overlapsHeroLandmark } from '../src/districts.js';
import * as D from '../src/districts.js';
import { MeshoptDecoder } from 'meshoptimizer';
import { readGlb, colorViews, isWhite, DARK, files as hanokFiles } from '../scripts/darken-hanok-ridges.mjs';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
const [SX, SZ] = toXZ(35.815, 127.153), TX = Math.floor(SX / CHUNK_SIZE), TZ = Math.floor(SZ / CHUNK_SIZE);
assert.ok(!manifest.chunks[`${TX},${TZ}`], 'the 35.8150 chunk is regional');

// 1. 히어로 목록 있이/없이 같은 청크 짓기
const heroes = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8')).heroLandmarks;
const krFetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
async function raw(list) {
  setSeoulHeroLandmarks(list);
  globalThis.fetch = krFetch;
  try {
    const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
    await kr.readyP;
    return (await kr.buildChunk(TX, TZ)).raw;
  } finally { globalThis.fetch = origFetch; }
}
const rawNo = await raw([]), rawHero = await raw(heroes);
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const coll = {};
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const [k, r] of [['no', rawNo], ['hero', rawHero]]) {
    last = null;
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.slice(0) } });
    assert.equal(last?.type, 'built');
    coll[k] = last.coll;
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}
const isGw = b => b.gw && b.ridge?.length >= 4;
const near = (b, r) => Math.hypot((b.ridge[0] + b.ridge[2]) / 2 - SX, (b.ridge[1] + b.ridge[3]) / 2 - SZ) < r;
const gwNo = coll.no.filter(isGw), gwHero = coll.hero.filter(isGw);
const nearNo = gwNo.filter(b => near(b, 60)).length, nearHero = gwHero.filter(b => near(b, 60)).length;
assert.ok(nearNo >= 3, `without heroes the worker would draw giwa hip roofs at the spot (${nearNo})`);
assert.equal(nearHero, 0, 'with the real hero list no worker giwa ridge box is drawn within 60 m of the shot spot');
// 자리를 덮는 히어로 배제 구역
const ex = D.SEOUL_HERO_LANDMARKS.map(l => [l.id, heroLandmarkExclusion(l, lo => (lo - O.lon) * O.kx, la => (O.lat - la) * O.kz)]);
const cover = ex.filter(([id, e]) => /^palace-kr-hanok-jeonju-/.test(id) && Math.hypot(e.x - SX, e.z - SZ) < e.r).map(([id]) => id);
assert.ok(cover.length >= 1, 'shot spot inside a Jeonju hanok hero exclusion');
// 남은 gw 지붕(히어로 밖) 전부 덮개: 한옥 구역 판정 없음
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, run: sp.run, mergeParts: sp.mergeParts };
const GR = (await import('../public/props/giwa-ridges.js')).make(L);
const covers = GR.place({ coll: coll.hero });
assert.equal(covers.length, gwHero.length, 'one giwa-ridges cover per worker giwa ridge box');
gwHero.forEach((b, i) => {
  const c = covers[i], [x0, z0, x1, z1] = b.ridge, l = Math.hypot(x1 - x0, z1 - z0);
  assert.ok(Math.hypot(c.x - (x0 + x1) / 2, c.z - (z0 + z1) / 2) < 1e-6, 'cover centred on the ridge');
  assert.ok(c.s[0] >= l + 0.3 + 0.01 && c.s[2] >= 0.3 + 0.01, 'cover longer and wider than the white box');
  assert.ok(c.y - c.s[1] / 2 <= b.top - 0.1 - 0.005 && c.y + c.s[1] / 2 >= b.top + 0.2 + 0.005, 'cover spans the white box height');
});
// 히어로 배제가 빼는 동은 히어로 판정과 같음(빠진 gw = 히어로 구역과 겹침)
const hx = ex.filter(([, e]) => Math.hypot(e.x - SX, e.z - SZ) < e.r + 800).map(([, e]) => e);
const gone = gwNo.filter(b => !gwHero.some(h => Math.abs(h.ridge[0] - b.ridge[0]) < 1e-3 && Math.abs(h.ridge[1] - b.ridge[1]) < 1e-3));
for (const b of gone.slice(0, 200)) {
  const P = b.pts, mx = P.filter((_, i) => i % 2 === 0).reduce((a, v) => a + v, 0) / (P.length / 2), mz = P.filter((_, i) => i % 2).reduce((a, v) => a + v, 0) / (P.length / 2);
  assert.ok(hx.some(e => overlapsHeroLandmark(e, mx, mz, P, b.x0, b.z0, b.x1, b.z1)), 'removed worker giwa roof overlaps a hero');
}

// 2. 한옥마을 GLB 색
execFileSync(process.execPath, ['scripts/darken-hanok-ridges.mjs', '--check'], { stdio: 'pipe' });
await MeshoptDecoder.ready;
const H = 'public/models/heroes/', count = async f => {
  const g = readGlb(fs.readFileSync(H + f));
  let w = 0, d = 0;
  for (const [, c, a] of await colorViews(g)) for (let i = 0; i < a.count; i++) {
    const o = (a.byteOffset || 0) + i * 4;
    if (isWhite(c, o)) w++;
    else if (c[o] === DARK[0] && c[o + 1] === DARK[1] && c[o + 2] === DARK[2]) d++;
  }
  return { w, d, g };
};
const hf = hanokFiles();
assert.equal(hf.length, 20, 'hanok village GLBs: jeonju 9, hahoe 6, hwangnam 3, gyochon 2');
let darkN = 0;
// Blocks built with the Bukchon kit (scripts/bukchon/jeonju.mjs) take every plain colour from a picture that has no white ridge: tests/jeonju-hanok-houses.mjs
const kit = g => g.json.materials.some(m => m.name === 'Bukchon_atlas');
for (const f of hf) { const { w, d, g } = await count(f); assert.equal(w, 0, `${f}: no white ridge vertices`); if (kit(g)) continue; assert.ok(d > 0, `${f}: dark ridge vertices`); darkN += d; }
// 자리를 덮는 GLB: 짙은 정점이 지붕 위쪽(그 GLB 높이 범위 상위 절반 이상)
for (const id of cover) {
  const { g } = await count(id + '.glb'), p = g.json.meshes[0].primitives[0]; if (kit(g)) continue;
  const pa = g.json.accessors[p.attributes.POSITION], pv = g.json.bufferViews[pa.bufferView].extensions.EXT_meshopt_compression;
  const pos = new Uint8Array(pv.count * pv.byteStride);
  MeshoptDecoder.decodeGltfBuffer(pos, pv.count, pv.byteStride, g.bin.subarray(pv.byteOffset, pv.byteOffset + pv.byteLength), pv.mode, pv.filter);
  const [[, col, ca]] = (await colorViews(g)).filter(([v]) => v === g.json.accessors[p.attributes.COLOR_0].bufferView);
  const dv = new DataView(pos.buffer), Y = i => pa.componentType === 5126 ? dv.getFloat32(i * pv.byteStride + 4, true) : pa.componentType === 5123 ? dv.getUint16(i * pv.byteStride + 2, true) : dv.getInt16(i * pv.byteStride + 2, true);
  let lo = Infinity, hi = -Infinity, dl = Infinity;
  for (let i = 0; i < pa.count; i++) { const y = Y(i); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  for (let i = 0; i < ca.count; i++) { const o = (ca.byteOffset || 0) + i * 4; if (col[o] === DARK[0] && col[o + 1] === DARK[1] && col[o + 2] === DARK[2]) dl = Math.min(dl, Y(i)); }
  assert.ok(dl > lo + (hi - lo) * 0.15, `${id}: recoloured vertices sit up on the roofs`);
}
// 3. 궁궐,사찰,경기전은 그대로
for (const f of ['palace-kr-gyeonggijeon.glb', 'palace-kr-bulguksa.glb']) assert.ok((await count(f)).w > 0, `${f} keeps its white ridges`);
{ // Gyeongbokgung ridges use a weathered lime tone, 0xc9c3b6, linear 149 139 119. They must not turn into hanok ridges either.
  let lime = 0;
  for (const [, c, a] of await colorViews(readGlb(fs.readFileSync(H + 'palace-gyeongbokgung.glb')))) for (let i = 0; i < a.count; i++) {
    const o = (a.byteOffset || 0) + i * 4;
    if ([149, 139, 119].every((v, k) => Math.abs(c[o + k] - v) <= 2)) lime++;
  }
  assert.ok(lime > 0, 'palace-gyeongbokgung.glb keeps its lime ridges');
}

console.log(`[PASS] regional-hanok-hero-ridges 35.8150 chunk: spot inside ${cover.join(', ')}, worker giwa roofs within 60 m ${nearNo} -> ${nearHero} (hero exclusion), all ${gwHero.length} remaining covered by giwa-ridges | hanok village GLBs ${hf.length}: white ridge vertices 0, dark ${darkN}; palaces keep white`);
