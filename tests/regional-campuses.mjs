// 지방 국립대 캠퍼스(public/props/regional-campuses.js, public/props/campus-data.js, regional-trees campusTrees, school-yards 건너뜀) 검사 (node tests/regional-campuses.mjs)
//  1. 자료: 4곳(knu, pnu, jnu, cnu), 지방 청크, 윤곽 20점+, 운동장 3+, 캠퍼스 안길 30+, 정문 = 길 위(캠퍼스 안길이나 전국 타일 길 가운데선 반폭 안), 자료 안 글(한글,영문 이름) 없음
//  2. 캠퍼스마다 덮는 청크(+ 이웃 1칸, 워커 빌드)에서 배치: 정문 1(탑 2가 건물,차도 밖, 길 양쪽, 가로보 밑 6.2 m 이상), 운동장 판이 윤곽 안, 길 조각 = 캠퍼스 안길 위(가운데선 0.01 m 안)이고 건물,전국 차도 위 아님,
//     기울기 = 양끝 지반 차, 강의동 처마 띠는 윤곽 안 건물 변에, 현관 캐노피는 차도,다른 건물 밖. 결정적, 유한, 선로(public/korea/rw_*) 바닥 위 상자 0
//  3. school-yards: 캠퍼스 윤곽 안에 운동장,학교 동 상자 없음
//  4. 캠퍼스 가로수(regional-trees campusTrees, 배치 반경 360 m): 캠퍼스마다 40 ~ 600, 생성기 판 = 같은 결과(한 걸음 8 ms 안), 모두 윤곽 안, 건물 밖, 길(전국 타일 + 캠퍼스 안길) 가장자리 1 m 밖, 운동장 밖, 서로 4 m+, 정문 10 m 밖. remap = 원래 목록 + 캠퍼스 나무, 캠퍼스 먼 곳은 그대로
//  5. 런타임: 지방 = 그림(수 = 배치), 서울 청크 = 0, dispose, 번들 URL 적재 civicProps.life × 7, 항만은 그대로 × 6
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { cellOf, railOf, segD } from '../scripts/lib/korea-cells.mjs';
import { CAMPUSES } from '../public/props/campus-data.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
// 1
assert.deepEqual(CAMPUSES.map(c => c.id), ['knu', 'pnu', 'jnu', 'cnu']);
{
  const txt = fs.readFileSync('public/props/campus-data.js', 'utf8'), data = txt.slice(txt.indexOf('export const'));
  assert.ok(!/[가-힣]/.test(data) && !/[A-Za-z]{4,}/.test(data.replace(/export const CAMPUSES|"(id|poly|gate|fields|roads|knu|pnu|jnu|cnu)"/g, '')), 'no names or text in the campus data');
}
const bbox = c => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < c.poly.length; i += 2) { x0 = Math.min(x0, c.poly[i]); x1 = Math.max(x1, c.poly[i]); z0 = Math.min(z0, c.poly[i + 1]); z1 = Math.max(z1, c.poly[i + 1]); } return [x0, z0, x1, z1]; };
const sp = await import('../src/street-props.js');
const roadPts = r => { const p = []; for (let i = 3; i < r.length; i += 2) p.push([r[i], r[i + 1]]); return p; };
const onLine = (x, z, P, d) => P.some((p, i) => i && segD(x, z, P[i - 1][0], P[i - 1][1], p[0], p[1]) < d);
for (const c of CAMPUSES) {
  const [x0, z0, x1, z1] = bbox(c);
  for (const [x, z] of [[x0, z0], [x1, z1]]) assert.ok(!manifest.chunks[`${Math.floor(x / 500)},${Math.floor(z / 500)}`], `${c.id} regional`);
  assert.ok(c.poly.length / 2 >= 20 && c.fields.length >= 3 && c.roads.length >= 30, `${c.id}: outline ${c.poly.length / 2}, fields ${c.fields.length}, roads ${c.roads.length}`);
  assert.ok(c.gate, `${c.id} gate`);
  const [gx, gz] = c.gate;
  const tileOn = (() => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [hw, L, cl] of cellOf(Math.floor(gx / 500) + a, Math.floor(gz / 500) + b).r) if (cl <= 6) for (let k = 0; k + 3 < L.length; k += 2) if (segD(gx, gz, L[k], L[k + 1], L[k + 2], L[k + 3]) < hw) return true; return false; })();
  assert.ok(tileOn || c.roads.some(r => onLine(gx, gz, roadPts(r), r[0] / 2)), `${c.id}: gate on a road`);
}
// 2 워커 빌드
const need = new Map();
for (const c of CAMPUSES) { const [x0, z0, x1, z1] = bbox(c); for (let a = Math.floor(x0 / 500) - 1; a <= Math.floor(x1 / 500) + 1; a++) for (let b = Math.floor(z0 / 500) - 1; b <= Math.floor(z1 / 500) + 1; b++) need.set(`${a},${b}`, [a, b]); }
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const bufs = new Map();
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (const [k, [tx, tz]] of need) bufs.set(k, (await kr.buildChunk(tx, tz)).raw);
} finally { globalThis.fetch = origFetch; }
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = new Map();
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const [k, buf] of bufs) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: buf.slice(0) } }); assert.equal(last?.type, 'built', k); built.set(k, { coll: last.coll, roads: last.roadSegs }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const rp = await import('../src/rooftop-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, rnd: rp.rnd, lin: rp.lin };
const RC = (await import('../public/props/regional-campuses.js')).make(L), SY = (await import('../public/props/school-yards.js')).make(L), RT = (await import('../public/props/regional-trees.js')).make(L);
const cc = new ChunkCollider();
for (const [k, c] of built) cc.setChunk(k, c.coll);
// 배치 판정은 평지(워커 충돌체 top이 평지 기준), 길 조각 지형 따라가기만 경사 지형 HS로 따로
const H = () => 0, HS = (x, z) => 0.004 * x - 0.003 * z + 2 * Math.sin(x * 0.01) * Math.cos(z * 0.013);
let drapeChecked = 0;
const rail = new Map();
const onRail = (x, z, r) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = `${Math.floor(x / 500) + a},${Math.floor(z / 500) + b}`; if (!rail.has(k)) rail.set(k, railOf(Math.floor(x / 500) + a, Math.floor(z / 500) + b)); for (const [ax, az, bx, bz, s] of rail.get(k)) if (s !== 1 && segD(x, z, ax, az, bx, bz) < r) return true; } return false; };
const res = {}, ctxOf = new Map();
for (const c of CAMPUSES) {
  const [x0, z0, x1, z1] = bbox(c), R = res[c.id] = { gates: 0, fields: 0, roadPieces: 0, halls: 0, porticos: 0, items: 0, schoolInside: 0, trees: 0 };
  for (let tx = Math.floor(x0 / 500); tx <= Math.floor(x1 / 500); tx++) for (let tz = Math.floor(z0 / 500); tz <= Math.floor(z1 / 500); tz++) {
    const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) nb.push(built.get(`${tx + a},${tz + b}`));
    const own = built.get(`${tx},${tz}`), blds = nb.flatMap(n => n.coll.filter(b => sp.isBldg(b)).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
    const ctx = { tx, tz, coll: own.coll, roads, rd: sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), H };
    ctxOf.set(`${tx},${tz}`, ctx);
    const inB = (x, z, not) => ctx.bAt(x, z).some(o => o !== not && sp.isBldg(o) && sp.pip(x, z, o.pts));
    const items = RC.place(ctx), st = RC.placeSteps.last;
    assert.deepEqual(RC.place(ctx), items, 'deterministic');
    R.items += items.length; R.gates += st.gates; R.fields += st.fields.length; R.roadPieces += st.roadPieces; R.halls += st.halls; R.porticos += st.porticos;
    for (const it of items) {
      assert.ok([it.x, it.y, it.z, it.yaw, it.p || 0, ...it.s, ...it.col].every(Number.isFinite), 'finite');
      assert.ok(!onRail(it.x, it.z, 2), `${c.id}: item on a track bed`);
    }
    // 정문
    if (st.gates) {
      const [, , ux, uz, w] = c.gate, [gx, gz] = st.gate, nx = -uz, nz = ux;
      assert.ok(Math.abs((gx - c.gate[0]) * nx + (gz - c.gate[1]) * nz) < 1e-6 && Math.hypot(gx - c.gate[0], gz - c.gate[1]) <= 12 + 1e-6, `${c.id}: gate slid at most 12 m along its road`);
      const towers = items.filter(it => near(it.s[0], 1.8) && near(it.s[2], 1.8) && Math.hypot(it.x - gx, it.z - gz) < w / 2 + 4.5);
      assert.equal(towers.length, 2, `${c.id}: two gate towers`);
      const side = towers.map(t => Math.sign((t.x - gx) * nx + (t.z - gz) * nz));
      assert.ok(side[0] === -side[1], `${c.id}: towers on both sides of the road`);
      for (const t of towers) for (const [a, b] of [[0, 0], [0.9, 0.9], [-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9]]) assert.ok(!inB(t.x + a, t.z + b) && !ctx.rd(t.x + a, t.z + b, 0.2, 6, 0, 1), `${c.id}: tower clear`);
      const beam = items.find(it => near(it.x, gx) && near(it.z, gz) && near(it.s[1], 1));
      assert.ok(beam && beam.y - 0.5 >= Math.min(...towers.map(t => H(t.x, t.z))) + 6.2 - 1e-6, `${c.id}: beam clearance`);
      assert.equal(items.filter(it => near(it.s[1], 0.62)).length, 2, `${c.id}: two blank plates`);
    }
    // 운동장 판: 가운데가 윤곽 안
    for (const [kind, fx, fz] of st.fields) assert.ok(sp.pip(fx, fz, c.poly) && [0, 1, 2, 3].includes(kind), `${c.id}: field inside the campus`);
    // 길 조각(평지) = 아스팔트(0.33)/포장(0.64) 색 판: 캠퍼스 안길 위, 건물,전국 차도 위 아님
    for (const it of items.filter(it => near(it.s[1], 0.3) && (near(it.col[0], 0.33 ** 2.2) || near(it.col[0], 0.64 ** 2.2)))) {
      const r = c.roads.find(r => near(r[0], it.s[0]) && onLine(it.x, it.z, roadPts(r), 0.01));
      assert.ok(r, `${c.id}: road piece on a campus road`);
      assert.ok(!inB(it.x, it.z) && !ctx.rd(it.x, it.z, 0, 6, 0, 1), `${c.id}: road piece off buildings and tile roads`);
    }
    // 경사 지형 HS에서 같은 청크(길 조각이 있는 청크를 40 조각이 될 때까지): 조각 기울기 = 양끝 지반 차, 높이 = 양끝 평균
    if (drapeChecked < 40 && st.roadPieces) for (const it of RC.place({ ...ctx, H: HS }).filter(it => near(it.s[1], 0.3) && (near(it.col[0], 0.33 ** 2.2) || near(it.col[0], 0.64 ** 2.2)))) {
      drapeChecked++;
      const H = HS, L2 = it.s[2] - 0.3, ux = Math.sin(it.yaw), uz = Math.cos(it.yaw), w = it.s[0], nx = -uz, nz = ux;
      const top = (x, z) => Math.max(H(x, z), H(x + nx * w / 2, z + nz * w / 2), H(x - nx * w / 2, z - nz * w / 2)) + 0.06;
      const y0 = top(it.x - ux * L2 / 2, it.z - uz * L2 / 2), y1 = top(it.x + ux * L2 / 2, it.z + uz * L2 / 2);
      assert.ok(near(it.p || 0, -Math.atan2(y1 - y0, L2), 1e-6) && near(it.y + 0.15, (y0 + y1) / 2, 1e-6), `${c.id}: road piece drapes the ground`);
    }
    // 현관 캐노피(3.2 m 깊이 판): 바깥 끝이 차도,다른 건물 밖
    for (const it of items.filter(it => near(it.s[1], 0.3) && near(it.s[2], 3.2))) {
      const ox = it.x + Math.sin(it.yaw) * 1.6, oz = it.z + Math.cos(it.yaw) * 1.6;
      assert.ok(!ctx.rd(ox, oz, -0.2, 6, 0, 1), `${c.id}: portico off the carriageway`);
    }
    // 3 school-yards
    for (const it of SY.place(ctx)) if (sp.pip(it.x, it.z, c.poly)) R.schoolInside++;
  }
  assert.equal(R.gates, 1, `${c.id}: one gate`);
  assert.ok(R.fields >= 3 && R.roadPieces >= 100 && R.halls >= 10 && R.porticos >= 3, `${c.id}: ${JSON.stringify(R)}`);
  assert.equal(R.schoolInside, 0, `${c.id}: no school yard pieces inside the campus`);
  // 4 가로수
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2], roads = [], blds = [];
  for (const [k, b] of built) { const [tx, tz] = k.split(',').map(Number); if (Math.abs(tx * 500 + 250 - cx) < 1300 && Math.abs(tz * 500 + 250 - cz) < 1300) { roads.push(...b.roads); blds.push(...b.coll.filter(o => sp.isBldg(o))); } }
  const args = { roads, blds, cx, cz, R: 360, heightAt: H };
  const tctx = { manifest, regions: [], macroCoverAt: () => 0 };
  const base = [{ x: cx + 5000, z: cz, y: 0, c: 2, k: 1, h: 9, rot: 0 }];
  const out = RT.remap(base, args, tctx), T = out.slice(1);
  assert.equal(out[0], base[0], 'non-campus tree untouched');
  assert.ok(T.length >= 40 && T.length <= RT.CAMPUS_MAX && T.every(t => t.campus === c.id), `${c.id}: ${T.length} campus trees`);
  // 생성기 판(래퍼 steps): 같은 결과, 한 걸음 최장 시간
  // Longest step over three runs, keeping the best run: a garbage collection pause or a busy CI runner can land on any one step
  // (19.1 ms once on CI for a 1.7 ms step), but a step that really does too much work is long in every run.
  let ms = Infinity, steps = 0, r;
  const w = RT.wrap(() => base, tctx);
  for (let run = 0; run < 3 && ms >= 8; run++) {
    const g = w.steps(args); let m = 0; steps = 0;
    for (;;) { const t0 = performance.now(); r = g.next(); m = Math.max(m, performance.now() - t0); if (r.done) break; steps++; }
    ms = Math.min(ms, m);
  }
  assert.deepEqual(r.value, out, `${c.id}: steps = remap`);
  assert.ok(steps > 20 && ms < 8, `${c.id}: ${steps} steps, longest ${ms.toFixed(1)} ms`);
  const CR = c.roads.map(r => ({ w: r[0], pts: roadPts(r) }));
  for (let i = 0; i < T.length; i++) {
    const t = T[i];
    assert.ok(sp.pip(t.x, t.z, c.poly), 'tree inside the campus');
    assert.ok(!blds.some(b => sp.pip(t.x, t.z, b.pts)), 'tree outside buildings');
    assert.ok(![...roads.filter(r => r.c <= 7), ...CR].some(r => onLine(t.x, t.z, r.pts, r.w / 2 + 1 - 1e-6)), 'tree off roads');
    assert.ok(!c.fields.some(([fx, fz, ux, uz, hl, hw]) => Math.abs((t.x - fx) * ux + (t.z - fz) * uz) < hl + 2 && Math.abs(-(t.x - fx) * uz + (t.z - fz) * ux) < hw + 2), 'tree off fields');
    assert.ok(Math.hypot(t.x - c.gate[0], t.z - c.gate[1]) >= 10, 'tree off the gate');
    assert.ok([0, 1].includes(t.k) && t.h >= 8.5 && t.h <= 11 && near(t.y, H(t.x, t.z)), 'species, height, ground');
    for (let j = i + 1; j < T.length; j++) assert.ok(Math.hypot(T[j].x - t.x, T[j].z - t.z) >= 4 - 1e-6, 'trees 4 m apart');
  }
  assert.equal(RT.remap.last.campus, T.length);
  R.trees = T.length; R.treeStepMs = +ms.toFixed(1);
}
// 5 런타임(경북대 정문 청크)
async function runtime(chunks) {
  const c = CAMPUSES[0], tx = Math.floor(c.gate[0] / 500), tz = Math.floor(c.gate[1] / 500), ctx = ctxOf.get(`${tx},${tz}`);
  function* ways(x, z, r) { for (const [k, b] of built) { const [a, d] = k.split(',').map(Number); if (Math.abs(a * 500 + 250 - x) < r + 250 && Math.abs(d * 500 + 250 - z) < r + 250) yield* b.roads; } }
  const streamer = { root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways };
  const scene = new THREE.Scene(), layer = RC.create({ scene, streamer, coll: cc, isLowSpec: () => false, heightAt: H, manifest: { chunks } });
  const p = { x: c.gate[0], y: 0, z: c.gate[1] };
  for (let f = 0; f < 4000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  const n = layer.mesh.count, items = layer.items.length, name = layer.mesh.name, exp = RC.place(ctx).length;
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return { n, items, name, exp };
}
const rk = await runtime({});
assert.ok(drapeChecked >= 40, `drape checked on ${drapeChecked} pieces`);
assert.ok(rk.n > 0 && rk.n === rk.items && rk.items >= rk.exp && rk.name === 'regional-campuses', `runtime ${JSON.stringify(rk)}`);
const c0 = CAMPUSES[0], k0 = `${Math.floor(c0.gate[0] / 500)},${Math.floor(c0.gate[1] / 500)}`;
const rs = await runtime(Object.fromEntries([...built.keys()].map(k => [k, {}])));
assert.equal(rs.n, 0, 'Seoul-listed chunks: none');
void k0;
{
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    function* ways(x, z, r) { for (const [k, b] of built) { const [a, d] = k.split(',').map(Number); if (Math.abs(a * 500 + 250 - x) < r + 250 && Math.abs(d * 500 + 250 - z) < r + 250) yield* b.roads; } }
    const streamer = { root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } };
    const game = {}, scene = new THREE.Scene(), all = createAllStreetProps({ scene, streamer, coll: cc, isLowSpec: () => false, heightAt: H, manifest }, game);
    const p = { x: c0.gate[0], y: 0, z: c0.gate[1] };
    let m;
    for (let f = 0; f < 6000 && !(m = game.civicProps.life.life.life.life.life.life.life)?.items?.length; f++) { for (const a of all) a.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
    assert.ok(m?.items?.length > 0, 'regional-campuses.js loaded through the bundle (civicProps.life x7)');
    assert.ok(game.civicProps.life.life.life.life.life.life.items !== undefined, 'ports still at civicProps.life x6');
    all.forEach(a => a.dispose());
  } finally { delete globalThis.document; }
}
console.log(`[PASS] regional-campuses ${JSON.stringify(res)} | runtime ${rk.n}`);
