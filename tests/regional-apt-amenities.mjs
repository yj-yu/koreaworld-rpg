// 지방 아파트 단지 시설(public/props/apt-grounds.js 정자, 분리수거장, 문주, 놀이터 시소,스프링 말) 검사, 김해 도심 지방 청크(regional-apt-grounds와 같은 워커 빌드)
//  1. 정자: 동 2개+ 단지에만, 단지마다 많아야 하나, 마루 판 네 모서리,가운데가 건물,차도(0.5m) 밖, 주차 칸 중심이 정자 3.4m 사각 + 1.25m 안에 없음, 놀이터 판과 안 겹침, 마루 0.45m, 3단 지붕
//  2. 분리수거장: 동마다 많아야 하나, 바닥 판이 건물,차도 밖, 주차 칸,놀이터,정자와 안 겹침, 수거함 4색 + 뚜껑, 지붕 2.1m
//  3. 문주: 경비실마다 많아야 하나, 진입로 폭 10m 이하, 기둥 2가 진입로 가운데선에서 반폭 + 0.9m(양쪽), 건물,차도 밖, 가로보 밑 5.3m 이상, 빈 이름판 2(글자 없음: 그림 판 없음)
//  4. 놀이터마다 시소 1(기운 판), 스프링 말 2. 단지 수 대비 시설 수 하한, 결정적, 런타임 수 = 배치(풀 9000 안)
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
const origFetch = globalThis.fetch;
const raws = [];
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const [wx, wz] = toXZ(35.239, 128.868), TX = Math.floor(wx / CHUNK_SIZE), TZ = Math.floor(wz / CHUNK_SIZE);
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    assert.ok(!manifest.chunks[`${TX + dx},${TZ + dz}`]);
    raws.push({ tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw });
  }
} finally { globalThis.fetch = origFetch; }
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = [];
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const r of raws) {
    last = null;
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } });
    assert.equal(last?.type, 'built');
    built.push({ ...r, coll: last.coll, roads: last.roadSegs });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}
const sp = await import('../src/street-props.js');
const { make } = await import('../public/props/apt-grounds.js');
const AG = make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring });
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
const get = (tx, tz) => built.find(c => c.tx === tx && c.tz === tz);
const H = (x, z) => 0.003 * (x - wx) - 0.002 * (z - wz);
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const roadD = (roads, x, z, lo, hi) => { let d = Infinity, w = 0; for (const r of roads) if (r.c >= lo && r.c <= hi) for (let i = 1; i < r.pts.length; i++) { const v = segD(x, z, ...r.pts[i - 1], ...r.pts[i]); if (v < d) { d = v; w = r.w; } } return [d, w]; };
const box2 = (it, m = 0) => { const c = Math.cos(it.yaw), s = Math.sin(it.yaw), hx = it.s[0] / 2 + m, hz = it.s[2] / 2 + m; return [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([p, q]) => [it.x + c * p * hx + s * q * hz, it.z - s * p * hx + c * q * hz]); };
const inRect = (it, x, z, m = 0) => { const c = Math.cos(it.yaw), s = Math.sin(it.yaw), dx = x - it.x, dz = z - it.z, lx = c * dx - s * dz, lz = s * dx + c * dz; return Math.abs(lx) <= it.s[0] / 2 + m && Math.abs(lz) <= it.s[2] / 2 + m; };
const N = { cx2: 0, bl: 0, gz: 0, rec: 0, gate: 0, bo: 0, pg: 0, it: 0 }, runtimeChunks = [];
for (const c of built.filter(c => Math.abs(c.tx - TX) <= 1 && Math.abs(c.tz - TZ) <= 1)) {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(get(c.tx + dx, c.tz + dz));
  const blds = nb.flatMap(n => n.coll.filter(b => sp.isBldg(b)).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const ctx = { coll: c.coll, H, roads, rd, bAt }, items = AG.place(ctx), Lr = AG.placeSteps.last;
  assert.deepEqual(AG.place(ctx), items, 'deterministic');
  for (const it of items) assert.ok([it.x, it.y, it.z, it.yaw, it.p, it.r, ...it.s, ...it.col].every(Number.isFinite), 'finite');
  const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  const cxOf = b => Lr.complexes.find(cx => cx.some(a => a.b === b));
  const pgPads = items.filter(it => near(it.s[0], 12) && near(it.s[2], 9));
  N.cx2 += Lr.complexes.filter(x => x.length >= 2).length; N.bl += Lr.complexes.reduce((n, x) => n + x.length, 0); N.bo += Lr.booths.length; N.pg += Lr.playgrounds.length; N.it += items.length;
  // 1
  const decks = items.filter(it => near(it.s[0], 3.4) && near(it.s[2], 3.4)), caps = items.filter(it => near(it.s[0], 0.5) && near(it.s[1], 0.24) && near(it.s[2], 0.5));
  assert.equal(decks.length, Lr.gazebos.length); assert.equal(caps.length, Lr.gazebos.length, 'one roof cap per gazebo');
  for (const g of Lr.gazebos) {
    assert.ok(g.cx.length >= 2 && Lr.complexes.includes(g.cx), 'gazebo in a complex of 2+ blocks');
    assert.equal(Lr.gazebos.filter(q => q.cx === g.cx).length, 1, 'one gazebo per complex');
    const d = decks.find(it => near(it.x, g.x) && near(it.z, g.z));
    assert.ok(d, 'gazebo deck');
    for (const [x, z] of box2(d)) assert.ok(!inB(x, z) && !rd(x, z, 0.5, 6), 'gazebo deck clear of buildings and roads');
    for (const s of Lr.stalls) assert.ok(!inRect(d, s.x, s.z, 1.25), 'gazebo keeps off stalls');
    for (const p of pgPads) for (const [x, z] of box2(d)) assert.ok(!inRect(p, x, z), 'gazebo off the playground pad');
    assert.ok(near(d.y + d.s[1] / 2 - Math.max(...box2(d).map(([x, z]) => H(x, z))), 0.45, 0.02), 'deck 0.45 m above ground');
    const tiers = items.filter(it => Math.hypot(it.x - g.x, it.z - g.z) < 1e-6 && it.y > d.y + 2);
    assert.equal(tiers.length, 4, 'three roof tiers and a cap');
  }
  // 2
  const pads = items.filter(it => near(it.s[0], 4.2) && near(it.s[2], 1.8)), bins = items.filter(it => near(it.s[0], 0.8) && near(it.s[1], 1) && near(it.s[2], 0.9)), lids = items.filter(it => near(it.s[0], 0.84) && near(it.s[2], 0.94));
  assert.equal(pads.length, Lr.recycling.length); assert.equal(bins.length, 4 * Lr.recycling.length, 'four bins per station'); assert.equal(lids.length, bins.length, 'a lid per bin');
  for (const r of Lr.recycling) {
    assert.equal(Lr.recycling.filter(q => q.b === r.b).length, 1, 'one station per block');
    assert.ok(cxOf(r.b), 'station belongs to a complex block');
    const p = pads.find(it => near(it.x, r.x) && near(it.z, r.z));
    for (const [x, z] of box2(p)) assert.ok(!inB(x, z) && !rd(x, z, 0.3, 6), 'station clear of buildings and roads');
    for (const s of Lr.stalls) assert.ok(!inRect(p, s.x, s.z, 1.15), 'station keeps off stalls');
    for (const q of [...pgPads, ...decks]) for (const [x, z] of box2(p)) assert.ok(!inRect(q, x, z), 'station off playground and gazebo');
    const my = bins.filter(it => inRect(p, it.x, it.z));
    assert.equal(new Set(my.map(it => it.col.join())).size, 4, 'four bin colours');
    const roof = items.find(it => near(it.p, 0.06) && inRect(p, it.x, it.z));
    assert.ok(roof && near(roof.y - (p.y + p.s[1] / 2), 2.1, 1e-6), 'shed roof at 2.1 m');
  }
  // 3
  for (const gt of Lr.gates) {
    const bo = gt.bo;
    assert.ok(Lr.booths.includes(bo) && bo.rw <= 10, 'gate at a booth on a narrow access road');
    assert.equal(Lr.gates.filter(q => q.bo === bo).length, 1, 'one gate per booth');
    const pil = items.filter(it => near(it.s[0], 0.8) && near(it.s[2], 0.8) && Math.hypot(it.x - gt.x, it.z - gt.z) < gt.span);
    assert.equal(pil.length, 2, 'two pillars');
    const cxo = bo.x + bo.nx * (bo.rw / 2 + 2), czo = bo.z + bo.nz * (bo.rw / 2 + 2);
    for (const p of pil) {
      const d = Math.abs((p.x - cxo) * bo.nx + (p.z - czo) * bo.nz);
      assert.ok(near(d, bo.rw / 2 + 0.9, 1e-4), `pillar ${d.toFixed(2)} m off the access road centre`);
      for (const [x, z] of box2(p)) assert.ok(!inB(x, z) && !rd(x, z, 0.3, 6), 'pillar clear of buildings and roads');
      assert.ok(p.y + p.s[1] / 2 >= gt.g + 6 - 1e-6, 'pillar reaches the beam');
    }
    const beam = items.find(it => near(it.x, gt.x) && near(it.z, gt.z) && near(it.s[1], 0.7));
    assert.ok(beam && beam.y - 0.35 >= gt.g + 5.3 - 1e-6 && beam.y - 0.35 >= Math.max(...pil.map(p => H(p.x, p.z))) + 4.3, 'beam clearance');
    assert.equal(items.filter(it => near(it.s[1], 0.46) && Math.hypot(it.x - gt.x, it.z - gt.z) < 0.5).length, 2, 'blank name panels front and back');
  }
  N.gz += Lr.gazebos.length; N.rec += Lr.recycling.length; N.gate += Lr.gates.length;
  assert.ok(Lr.gates.length <= Lr.booths.length);
  // 4
  const planks = items.filter(it => near(it.s[0], 2.8) && near(Math.abs(it.r), 0.15)), riders = items.filter(it => near(it.s[0], 0.55) && near(it.s[1], 0.3));
  assert.equal(planks.length, Lr.playgrounds.length, 'a seesaw per playground'); assert.equal(riders.length, 2 * Lr.playgrounds.length, 'two spring riders per playground');
  for (const q of [...planks, ...riders]) assert.ok(pgPads.some(p => inRect(p, q.x, q.z)), 'playground extras on the pad');
  if (items.length) runtimeChunks.push(c);
}
assert.ok(N.gz >= Math.ceil(N.cx2 * 0.6) && N.rec >= Math.ceil(N.bl * 0.8) && N.gate >= 1 && N.gate >= N.bo - 2, `gazebos ${N.gz}/${N.cx2}, stations ${N.rec}/${N.bl}, gates ${N.gate}/${N.bo}`);
// 런타임
{
  function* ways(x, z) { const c = get(Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
  const streamer = { root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways };
  const scene = new THREE.Scene(), layer = AG.create({ scene, streamer, coll: cc, isLowSpec: () => false, heightAt: H, manifest: { chunks: {} } });
  const pp = { x: wx, y: 0, z: wz };
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
  var rn = layer.mesh.count;
  assert.ok(rn > 200 && rn === layer.items.length && rn < layer.mesh.instanceMatrix.count, `runtime draws ${rn} of pool ${layer.mesh.instanceMatrix.count}`);
  assert.equal(layer.mesh.instanceMatrix.count, 9000, 'pool 9000');
  layer.dispose();
}
console.log(`[PASS] regional-apt-amenities Gimhae 3x3: gazebos ${N.gz}/${N.cx2} complexes, recycling ${N.rec}/${N.bl} blocks, gates ${N.gate}/${N.bo} booths, playgrounds ${N.pg} | boxes ${N.it} | runtime ${rn}`);
