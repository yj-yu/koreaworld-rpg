// 지방 관공서,병원 앞(public/props/civic-sites.js) 검사
//  1. 이름 규칙: 시청,군청,보건소,행정복지센터,면사무소 → 관공서, 병원,의료원,요양병원 → 병원, 음식,소매 분류('스타벅스 전주시청', '공구종합병원'),
//     동물,가축 병원, '시청점', 의원 → 없음
//  2. 청주 도심 지방 청크 5×5(워커 빌드)의 저장소 표지(Overture 의료 분류 병원 점): 병원 앞 2곳 이상, 게양대(받침,기둥,깃발),표지판(글자 '병원'), 주차장 칸
//     + 합성 이름 '○○면사무소'(병원 아닌 건물 하나): 관공서 표지판(짙은 판, 흰 글자 '면사무소'), 10m 기둥
//  3. 자리: 받침,표지판,주차장 판 격자가 건물 밖, 차도 밖, 앞마당 ≥ 4.5m, 글자 판은 정면 길 쪽을 봄, 주차 칸 3~16, 칸 선 = 칸 + 1, 건물마다 하나, 결정적
//  4. 런타임(streamer.korea.buildChunk 모의): manifest에 없는 청크 = 그림(상자,글자 수 = 배치), manifest에 있는 청크 = 0, dispose. 번들 URL 적재: civicProps.life.life.life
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
const [wx, wz] = toXZ(36.637, 127.489), TX = Math.floor(wx / CHUNK_SIZE), TZ = Math.floor(wz / CHUNK_SIZE);
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    assert.ok(!manifest.chunks[`${TX + dx},${TZ + dz}`]);
    const c = await kr.buildChunk(TX + dx, TZ + dz);
    raws.push({ tx: TX + dx, tz: TZ + dz, buf: c.raw, signs: c.signs });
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
    built.push({ ...r, coll: last.coll, roadSegs: last.roadSegs });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}
const sp = await import('../src/street-props.js');
const { make, WORDS } = await import('../public/props/civic-sites.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg };
const CS = make(L);
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;

// 1. 이름
const K = (n, c = 2) => CS.kindOf(n, c);
for (const [n, w] of [['김제시청', '시청'], ['화순군청', '군청'], ['홍성군보건소', '보건소'], ['중앙동 행정복지센터', '행정복지센터'], ['금산면사무소 (임시)', '면사무소']]) assert.deepEqual(K(n, 3), { office: true, w: WORDS.indexOf(w) }, n);
for (const [n, w] of [['청주탑병원', '병원'], ['충청남도홍성의료원', '의료원'], ['전주선요양병원', '요양병원']]) assert.deepEqual(K(n), { office: false, w: WORDS.indexOf(w) }, n);
for (const [n, c] of [['스타벅스 전주시청', 0], ['공구종합병원', 1], ['숲속동물병원', 2], ['동진가축약품.병원', 2], ['씨유청주시청 후문점', 1], ['롯데리아전주 시청점', 0], ['박종균치과의원', 2], ['약손한의원', 2], ['시청앞 정류장', 5]]) assert.equal(K(n, c), null, n);

// 2,3. 청주 저장소 표지 + 합성 관공서
const all = [], sites = [];
const ctxOf = c => ({ coll: c.coll, rd: sp.run(sp.roadIndex(c.roadSegs, 9, undefined, 0.3)), H: (x, z) => 0.002 * (x - wx) - 0.0015 * (z - wz) });
let office = null;
for (const c of built) {
  const ctx = ctxOf(c), out = CS.placeSites({ ...ctx, signs: c.signs });
  assert.deepEqual(CS.placeSites({ ...ctx, signs: c.signs }), out, 'deterministic');
  all.push(...out); sites.push(...CS.placeSites.sites.map(s => ({ ...s, ctx })));
}
const hosp = sites.filter(s => !s.office);
assert.ok(hosp.length >= 2, `hospital sites from repo Overture names ${hosp.length}`);
// 합성 관공서: 병원이 아닌 건물 중 자리가 나는 첫 건물
for (const c of built) {
  if (office) break;
  const ctx = ctxOf(c), cand = c.coll.filter(b => sp.isBldg(b) && b.pts?.length >= 8 && b.k !== 3 && (b.x1 - b.x0) * (b.z1 - b.z0) > 600 && !sites.some(s => s.b === b));
  for (const b of cand.slice(0, 80)) {
    const [cx, cz] = sp.ring(b.pts, () => 0), out = CS.placeSites({ ...ctx, signs: [[cx, cz, 0, 3, '청주시 ○○면사무소'], [cx + 1, cz, 0, 3, '면사무소 주차장 입구 행정복지센터'], [cx, cz, 0, 0, '스타벅스 청주시청']] });
    const st = CS.placeSites.sites;
    if (st.length && st[0].parts.includes('sign') && st[0].parking) { office = { ...st[0], ctx, out }; break; }
  }
}
assert.ok(office, 'a building that takes a synthetic office');
assert.equal(CS.placeSites.sites.length, 1, 'one site per building (second office name on the same building adds nothing)');
all.push(...office.out); sites.push(office);
assert.ok(office.office && office.w === WORDS.indexOf('면사무소'));
const txt = all.filter(it => it.t === 1);
assert.ok(txt.some(t => t.g === WORDS.indexOf('면사무소') && t.col[0] > 0.8), 'office sign: white word 면사무소');
assert.ok(txt.some(t => WORDS[t.g].endsWith('병원') || WORDS[t.g] === '의료원'), 'hospital sign word');
for (const s of sites) {
  const items = s === office ? office.out : null;
  const { front: fr, F, ctx } = s;
  assert.ok(F >= 4.5, 'forecourt ≥ 4.5m');
  const inB = (x, z) => ctx.coll.some(o => sp.isBldg(o) && o.pts && sp.pip(x, z, o.pts));
  assert.ok(s.parts.filter(p => p === 'pole').length >= 2, 'flagpoles');
  if (s.parking) {
    const { e, am, w, d0, d1, nst } = s.parking;
    assert.ok(nst >= 3 && nst <= 16 && near(w, nst * 2.5));
    for (let a = am - w / 2; a <= am + w / 2 + 1e-6; a += w / 6) for (let d = d0; d <= d1 + 1e-6; d += (d1 - d0) / 4) {
      const x = e.mx + e.ex * a + e.nx * d, z = e.mz + e.ez * a + e.nz * d;
      assert.ok(!inB(x, z), 'parking clear of buildings'); assert.ok(!ctx.rd(x, z, 0, 6), 'parking clear of roads');
    }
  }
  if (items) {
    const t = items.find(it => it.t === 1);
    assert.ok(near(t.yaw, Math.atan2(fr.nx, fr.nz)), 'sign text faces the road side');
    const poles = items.filter(it => near(it.s[1], 10));
    assert.ok(poles.length >= 2, '10m office flagpoles');
    for (const p of items.filter(it => near(it.s[1], 0.3) && near(it.s[0], 0.5))) { assert.ok(!inB(p.x, p.z) && !ctx.rd(p.x, p.z, 0, 9), 'pole base clear'); }
    const lines = items.filter(it => near(it.s[2], 5) && near(it.s[1], 0.02));
    assert.equal(lines.length, office.parking.nst + 1, 'stall lines = stalls + 1');
  }
}
const bases = all.filter(it => it.t === 0 && near(it.s[0], 3.6));
assert.equal(bases.length, txt.length, 'one text plate per sign base');
// 4. 런타임
globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) }; // 글자 아틀라스 캔버스
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
const H0 = (x, z) => 0.002 * (x - wx) - 0.0015 * (z - wz);
const offC = built.find(c => c.coll.includes(office.b));
const signsOf = (tx, tz) => { const c = built.find(c => c.tx === tx && c.tz === tz); return c ? [...c.signs, ...(c === offC ? [[...sp.ring(office.b.pts, () => 0).slice(0, 2), 0, 3, '청주시 ○○면사무소']] : [])] : []; };
// 청크 길(워커 roadSegs): 프레임워크가 청크 가운데 점으로 그 청크 길을 물음
function* ways(x, z) { const c = built.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roadSegs; }
async function runtime(chunks) {
  const shop = new THREE.MeshBasicMaterial(); shop.emissiveIntensity = 0.04;
  let calls = 0;
  const streamer = { root: { children: [] }, mats: { shop }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async (tx, tz) => { calls++; return { signs: signsOf(tx, tz) }; } } };
  const scene = new THREE.Scene(), layer = CS.create({ scene, streamer, coll: cc, isLowSpec: () => false, heightAt: H0, manifest: { chunks } });
  const p = { x: office.b.x0, y: 0, z: office.b.z0 }; // 합성 관공서 건물 곁(병원 둘은 5×5 바깥 줄일 수 있음)
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  for (let f = 0; f < 20; f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  const res = { box: layer.meshes[0].count, txt: layer.meshes[1].count, calls, poi: [...layer.poi.values()].reduce((a, e) => a + (e.items?.length || 0), 0) };
  for (const m of layer.meshes) if (m.count) {
    for (const a of [m.instanceMatrix, m.instanceColor]) if (a) {
      assert.deepEqual(a.updateRanges, m.count < a.count ? [{ start: 0, count: m.count * a.itemSize }] : [], m.name);
    }
  }
  assert.equal(scene.children.length, 2, 'two meshes');
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
const rk = await runtime({});
assert.ok(rk.calls >= 1 && rk.txt >= 1 && rk.box >= 10, `runtime draws ${rk.box} boxes ${rk.txt} signs`);
assert.equal(rk.box + rk.txt, rk.poi, 'all placed items drawn');
const rs = await runtime(Object.fromEntries(built.map(c => [`${c.tx},${c.tz}`, { tx: c.tx, tz: c.tz }])));
assert.equal(rs.box + rs.txt + rs.calls, 0, 'Seoul-listed chunks: none, no POI reads');
{
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const shop = new THREE.MeshBasicMaterial(); shop.emissiveIntensity = 0.04;
    const streamer = { root: { children: [] }, mats: { shop, road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async (tx, tz) => ({ signs: signsOf(tx, tz) }) } };
    const game = {}, scene = new THREE.Scene(), layers = createAllStreetProps({ scene, streamer, coll: cc, isLowSpec: () => false, heightAt: H0, manifest }, game);
    const p = { x: office.b.x0, y: 0, z: office.b.z0 }; // 합성 관공서 건물 곁(병원 둘은 5×5 바깥 줄일 수 있음)
    let m;
    for (let f = 0; f < 5000 && !(m = game.civicProps.life.life.life)?.items?.length; f++) { for (const a of layers) a.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
    assert.ok(m?.items?.some(it => it.t === 1), 'civic-sites.js loaded from public/props through the bundle (civicProps.life.life.life)');
    assert.ok(game.civicProps.life.life.items !== undefined, 'school-yards still at civicProps.life.life');
    layers.forEach(a => a.dispose());
  } finally { delete globalThis.document; }
}
console.log(`[PASS] regional-civic-sites names ok | Cheongju hospitals ${hosp.length} + synthetic office (${office.parts.join(',')}, parking ${office.parking.nst}) | runtime ${rk.box} boxes ${rk.txt} signs | Seoul 0`);
