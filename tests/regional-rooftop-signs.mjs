// 지방 도심 옥상 광고판,세로 탑 간판,밤 네온(public/props/rooftop-signs.js) 검사 (node tests/regional-rooftop-signs.mjs)
//  1. 낱말은 일반 낱말 10개 그대로(상호 없음), 아틀라스는 그 낱말과 무늬만 그림(기록용 가짜 2D 문맥)
//     칸 글자 폭,높이(ext, uniform uWe): 가로 = 줄 높이 단위 글자 폭, 세로 글자는 열 너비 간격으로 가운데에 쌓임
//  2. 셰이더 고침: three Lambert 셰이더(원본과 빌드가 싣는 줄인 판 'void main(){' 둘 다)에서 #include만 찾아 바꾸고 선언은 맨 앞에 붙임,
//     void main에 기대지 않음, 선언이 main 앞, 펼친 셰이더 괄호 짝과 쓰는 이름 있음, 조각이 없으면 throw
//  3. 서면, 동성로, 충장로 가운데 청크(워커 + 상가 띠 면): 도심(면 150 이상), 광고판,탑 간판 있음. 읍면 청크(면 0) = 0
//     판,함,다리,발판 = 그 건물 지붕 안(꼭짓점), 판 앞면 = 상가 면 바깥 방향, 판 밑 ≥ 지붕 + 1, 판끼리 안 겹침,
//     판 인스턴스 색 = 낱말,색,모양 번호(0 ~ 11, 0 ~ 7, 0 ~ 3), 결정적
//  4. 런타임: 지방 그림(철골 수 + 판 수 = 배치), 판 메시 instanceColor 처음부터 있음, uGlow = 상가 재질 발광(낮 0.04, 밤 1.15, 최대 1.4),
//     서울 청크 0, dispose, 번들 URL 적재 rooftopProps.life.life.life.life.life(메시 rooftop-signs, rooftop-signs-panels), 용마루 덮개 경로 그대로
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { facesFromShop } from '../src/projecting-signs.js';

const sp = await import('../src/street-props.js');
const rp = await import('../src/rooftop-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring, insideWithMargin: rp.insideWithMargin, facesFromShop };
const RS = (await import('../public/props/rooftop-signs.js')).make(L);
// 1
assert.deepEqual(RS.WORDS, ['노래방', '약국', '병원', '치과', '호프', '당구장', '학원', '사우나', '안경', '한의원'], 'generic words only');
{
  const texts = [], at = [], calls = { arc: 0, stroke: 0 };
  const g = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'fillText' ? ((s, x, y) => { texts.push(s); at.push([s, x, y]); }) : k === 'measureText' ? (s => ({ width: s.length * 60 })) : k in calls ? (() => calls[k]++) : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
  const ext = RS.drawAtlas(g);
  assert.equal(ext.length, RS.NW, 'one extent per cell');
  RS.WORDS.forEach((w, i) => {
    assert.ok(Math.abs(ext[i][0] - Math.min(w.length * 60, 1024 * 0.9) / (1024 / 12)) < 1e-9, `${w}: horizontal width in row units`);
    // 세로 칸 글자: 열 너비(85 px) 간격으로 가운데(512)에 쌓임, 위아래 범위 = ext 세로
    const ys = at.filter(([s, x]) => s.length === 1 && w.includes(s) && x >= 1024 + i * (1024 / 12) && x < 1024 + (i + 1) * (1024 / 12)).map(a => a[2]);
    assert.equal(ys.length, w.length, `${w}: vertical letters`);
    assert.ok(ys.every(y => Math.abs(y - 512) <= ext[i][1] / 2 * (1024 / 12)) && Math.abs(ys[1] - ys[0] - 1.08 * 1024 / 12) < 1e-6, `${w}: letters stacked at column pitch around the centre`);
  });
  assert.deepEqual(RS.EXT0.map(e => e[1]), ext.map(e => e[1]), 'default vertical extents match the atlas');
  const allowed = new Set(RS.WORDS.flatMap(w => [w, ...w]));
  assert.ok(texts.length > 0 && texts.every(s => allowed.has(s)), 'atlas draws only the generic words (and their letters)');
  for (const w of RS.WORDS) assert.ok(texts.includes(w), `atlas has ${w}`);
  assert.ok(calls.arc >= 6 && calls.stroke >= 4, 'abstract shapes drawn');
}
// 2
{
  // 빌드가 싣는 셰이더 글: scripts/vite-three-shader-assets.mjs shippedText와 같은 길(minifyGLSLInCode로 템플릿 글 하나씩 줄임)
  const { minifyGLSLInCode } = await import('../scripts/vite-glsl-minify.mjs');
  const shipped = t => { const o = minifyGLSLInCode('export default \x60' + t + '\x60;'); return o ? o.slice(o.indexOf('\x60') + 1, o.lastIndexOf('\x60')) : t; };
  const lam = THREE.ShaderLib.lambert, minV = shipped(lam.vertexShader), minF = shipped(lam.fragmentShader);
  assert.ok(minF.includes('void main(){') && !minF.includes('void main() {') && minV.includes('void main(){'), 'shipped (minified) Lambert shaders have no "void main() {" (the 1212-i failure)');
  // #include 펼치기(ShaderChunk, 줄인 판이면 chunk도 줄임)
  const expand = (t, mini) => t.replace(/#include\s*<(\w+)>/g, (_, n) => expand(mini ? shipped(THREE.ShaderChunk[n]) : THREE.ShaderChunk[n], mini));
  for (const [tag, v0, f0, mini] of [['source', lam.vertexShader, lam.fragmentShader, false], ['minified', minV, minF, true]]) {
    const sh = { uniforms: {}, vertexShader: v0, fragmentShader: f0 };
    const U = { uGlow: { value: 0 }, uPal: { value: [] }, uWe: { value: new Float32Array(RS.NW * 2) } };
    RS.patch(sh, U);
    assert.ok(sh.uniforms.uGlow === U.uGlow && sh.uniforms.uPal === U.uPal && sh.uniforms.uWe === U.uWe, tag);
    for (const c of ['color_fragment', 'map_fragment', 'emissivemap_fragment']) assert.ok(!new RegExp('#include\\s*<' + c + '>').test(sh.fragmentShader), `${tag}: ${c} replaced`);
    assert.ok(/#include\s*<begin_vertex>\nvSu = uv;/.test(sh.vertexShader) && sh.vertexShader.includes('vSa = length(instanceMatrix[0].xyz)'), `${tag}: vertex sets vSu, vSa after begin_vertex`);
    // 선언이 main 앞(셰이더 맨 앞), 쓰는 이름이 모두 선언됨, 괄호 짝
    const fm = sh.fragmentShader.search(/void\s+main\s*\(\s*\)\s*\{/), vm = sh.vertexShader.search(/void\s+main\s*\(\s*\)\s*\{/);
    assert.ok(fm > 0 && vm > 0, `${tag}: main kept`);
    for (const d of ['uniform float uGlow;', 'uniform vec3 uPal[8];', `uniform vec2 uWe[${RS.NW}];`, 'varying vec2 vSu;', 'varying float vSa;', 'vec3 sPc, sBg, sFg;', 'float sInk, sNeon;']) assert.ok(sh.fragmentShader.indexOf(d) >= 0 && sh.fragmentShader.indexOf(d) < fm, `${tag}: fragment declares ${d} before main`);
    for (const d of ['varying vec2 vSu;', 'varying float vSa;']) assert.ok(sh.vertexShader.indexOf(d) >= 0 && sh.vertexShader.indexOf(d) < vm, `${tag}: vertex declares ${d} before main`);
    for (const t of [expand(sh.fragmentShader, mini), expand(sh.vertexShader, mini)]) {
      assert.equal((t.match(/\{/g) || []).length, (t.match(/\}/g) || []).length, `${tag}: braces balanced`);
      assert.ok(!/#include/.test(t), `${tag}: all includes resolve`);
    }
    // 바꾼 몸통은 map, vColor(인스턴스 색), totalEmissiveRadiance, diffuseColor를 씀 = 펼친 Lambert에 있는 이름
    const ef = expand(sh.fragmentShader, mini);
    assert.ok(/uniform sampler2D map;/.test(ef) && /varying vec[34]\s+vColor\s*;/.test(ef) && /vec3 totalEmissiveRadiance/.test(ef) && /vec4 diffuseColor/.test(ef), `${tag}: names the patch uses exist`);
    assert.ok(ef.indexOf('totalEmissiveRadiance = (sFg') > ef.search(/vec3 totalEmissiveRadiance/), `${tag}: emissive written after its declaration`);
  }
  assert.ok(!/void main/.test(RS.patch.toString()), 'patch does not anchor on void main');
  {
    const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
    RS.patch(sh, {});
    assert.ok(/^[\x00-\x7f]*$/.test(sh.fragmentShader) && /^[\x00-\x7f]*$/.test(sh.vertexShader), 'patched shaders are ASCII only');
  }
  assert.throws(() => RS.patch({ uniforms: {}, vertexShader: 'void main(){}', fragmentShader: 'void main(){}' }, { uGlow: {} }), /missing #include/);
}
// 3
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const SITES = [['seomyeon', 35.1577, 129.0596], ['dongseongro', 35.8694, 128.596], ['chungjangro', 35.1479, 126.917], ['town', 35.0, 127.0]].map(([id, la, lo]) => {
  const [x, z] = toXZ(la, lo);
  return { id, x, z, tx: Math.floor(x / CHUNK_SIZE), tz: Math.floor(z / CHUNK_SIZE) };
});
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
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
  for (const st of SITES) { assert.ok(!manifest.chunks[`${st.tx},${st.tz}`]); st.raw = (await kr.buildChunk(st.tx, st.tz)).raw; }
} finally { globalThis.fetch = origFetch; }
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const st of SITES) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: st.raw.slice(0) } }); assert.equal(last?.type, 'built'); st.built = { coll: last.coll, roads: last.roadSegs, shop: last.shop }; }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const makeGeo = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.norm, 3)); g.setAttribute('color', new THREE.BufferAttribute(p.col, 3)); return g; };
const H = () => 0;
const corners = it => { const c = Math.cos(it.yaw), s = Math.sin(it.yaw); return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const lx = a * it.s[0] / 2, lz = b * (it.t ? 0 : it.s[2] / 2); return [it.x + lx * c + lz * s, it.z - lx * s + lz * c]; }); };
for (const st of SITES) {
  const coll = st.built.coll, shop = st.built.shop ? makeGeo(st.built.shop) : null, blds = coll.filter(sp.isBldg);
  const bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const ctx = { tx: st.tx, tz: st.tz, coll, shop, H, bAt }, items = RS.place(ctx), stt = { ...RS.placeSteps.last };
  assert.deepEqual(RS.place(ctx), items, 'deterministic');
  st.stt = stt;
  if (st.id === 'town') { assert.ok(stt.faces < 150 && items.length === 0, `town: none ${JSON.stringify(stt)}`); continue; }
  assert.ok(stt.downtown === 1 && stt.boards >= 15 && stt.towers >= 3, `${st.id}: ${JSON.stringify(stt)}`);
  const faces = facesFromShop(shop);
  const roofOf = it => coll[it.bi];
  const panels = items.filter(i => i.t === 1), frames = items.filter(i => i.t === 0);
  for (const it of items) {
    const b = roofOf(it);
    assert.ok(b && !b.ridge, 'on a flat roof');
    for (const [x, z] of corners(it)) assert.ok(sp.pip(x, z, b.pts), 'inside the roof outline');
    assert.ok(it.y - it.s[1] / 2 >= b.top - 1e-6, 'above the roof');
  }
  for (const p of panels) {
    const b = roofOf(p);
    assert.ok(Number.isInteger(p.w) && p.w >= 0 && p.w < 12 && Number.isInteger(p.c) && p.c >= 0 && p.c < 8 && [0, 1, 2, 3].includes(p.m), 'panel code');
    // 판 앞(+z)으로 3m 가면 그 건물 밖 또는 같은 지붕 위 다른 쪽이 아님: 가로판은 상가 면 바깥 방향
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    if (p.m < 2) {
      assert.ok(!sp.pip(p.x + fx * 1.6, p.z + fz * 1.6, b.pts), 'billboard faces out over the street');
      assert.ok(p.y - p.s[1] / 2 >= b.top + 1, 'billboard on legs');
      assert.ok(faces.some(f => f.nx * fx + f.nz * fz > 0.99 && Math.hypot((f.ax + f.bx) / 2 - p.x, (f.az + f.bz) / 2 - p.z) < 12), 'billboard faces the same way as its shop front');
    }
  }
  for (let i = 0; i < panels.length; i++) for (let j = i + 1; j < panels.length; j++) {
    const a = panels[i], b = panels[j];
    if (a.m >= 2 && b.m >= 2 && Math.hypot(a.x - b.x, a.z - b.z) < 0.6) continue;
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.5 || Math.abs(a.y - b.y) > (a.s[1] + b.s[1]) / 2, 'panels do not overlap');
  }
  assert.ok(frames.length > panels.length, 'every panel has a frame');
}
// A Seoul start and a pass without panels never allocate the 2048 by 1024 canvas.
// A short step across the range boundary keeps it. A departure and disposal release it.
{
  const made = [];
  const saved = [globalThis.document, globalThis.__game];
  globalThis.document = { createElement() {
    const cv = { getContext: () => new Proxy({}, { get: () => () => {} }) };
    made.push(cv); return cv;
  } };
  globalThis.__game = { renderer: { isWebGLRenderer: true } };
  try {
    let layer;
    const factory = (await import('../public/props/rooftop-signs.js')).make({ ...L, createStreetProps(opts) {
      layer = opts;
      return { mesh: new THREE.InstancedMesh(opts.geometry, new THREE.MeshBasicMaterial(), 1), update() {}, dispose() { opts.onDispose(); } };
    } });
    const test = factory.create({ scene: new THREE.Scene(), streamer: { mats: {} } });
    const show = () => layer.onRebuild([{ t: 1, x: 0, y: 8, z: 0, yaw: 0, s: [4, 1, 1], w: 0, c: 0, m: 0 }]);
    const standby = test.panelMat.map;
    layer.onRebuild([]); test.update(5);
    assert.equal(made.length, 0, 'no regional canvas until a panel is placed');
    show();
    const first = test.panelMat.map;
    let drops = 0;
    first.addEventListener('dispose', () => drops++);
    assert.equal(first.format, THREE.RedFormat);
    assert.deepEqual([first.image.width, first.image.height], [2048, 1024]);
    layer.onRebuild([]); test.update(1); show();
    assert.equal(test.panelMat.map, first);
    layer.onRebuild([]); test.update(3);
    assert.equal(test.panelMat.map, standby);
    assert.equal(test.atlas, null);
    assert.equal(made[0].width, 1);
    assert.equal(drops, 1);
    globalThis.__game.renderer = { isWebGPURenderer: true };
    show();
    assert.equal(test.panelMat.map.format, THREE.RGBAFormat);
    assert.equal(made.length, 2);
    test.panelMat.map.addEventListener('dispose', () => drops++);
    test.dispose();
    assert.equal(made[1].height, 1);
    assert.equal(drops, 2);
  } finally {
    if (saved[0]) globalThis.document = saved[0]; else delete globalThis.document;
    if (saved[1]) globalThis.__game = saved[1]; else delete globalThis.__game;
  }
}
// 4
const st = SITES[0], cc = new ChunkCollider();
cc.setChunk(`${st.tx},${st.tz}`, st.built.coll);
const shopGeo = makeGeo(st.built.shop); shopGeo.computeBoundingSphere();
const shopMat = new THREE.MeshBasicMaterial(), grp = new THREE.Group();
grp.add(new THREE.Mesh(shopGeo, shopMat));
function* ways(x, z, r) { if (x - r < (st.tx + 1) * CHUNK_SIZE && x + r > st.tx * CHUNK_SIZE && z - r < (st.tz + 1) * CHUNK_SIZE && z + r > st.tz * CHUNK_SIZE) yield* st.built.roads; }
const streamerOf = () => ({ root: { children: [grp] }, mats: { shop: shopMat, road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
async function runtime(chunksM) {
  const scene = new THREE.Scene(), api = RS.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest: { origin: O, chunks: chunksM } });
  assert.ok(api.meshes[1].instanceColor, 'panel instanceColor exists before the first compile');
  const pp = { x: st.tx * CHUNK_SIZE + 250, y: 0, z: st.tz * CHUNK_SIZE + 250 };
  const before = scene.onBeforeRender, panel = api.meshes[1].onBeforeRender;
  api.mesh.onBeforeRender(); // complete warm-up before the placements arrive
  shopMat.emissiveIntensity = 0.04;
  for (let f = 0; f < 3000 && (f < 10 || api.busy); f++) { api.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
  const res = { frames: api.meshes[0].count, panels: api.meshes[1].count, items: api.items.length, day: api.uniforms.uGlow.value };
  assert.ok(api.uniforms.uWe.value instanceof Float32Array && api.uniforms.uWe.value.length === RS.NW * 2 && api.uniforms.uWe.value.every(Number.isFinite), 'uWe = flat vec2 per cell');
  assert.equal(api.panelMat.customProgramCacheKey(), 'rooftop-signs-2');
  shopMat.emissiveIntensity = 1.15; api.update(1 / 60, pp); res.night = api.uniforms.uGlow.value;
  shopMat.emissiveIntensity = 3; api.update(1 / 60, pp); res.cap = api.uniforms.uGlow.value;
  assert.equal(api.mesh.name, 'rooftop-signs'); assert.equal(api.meshes[1].name, 'rooftop-signs-panels');
  if (res.frames) assert.notEqual(scene.onBeforeRender, before, 'frame culling installed after warm-up');
  assert.equal(api.meshes[1].onBeforeRender, panel, 'atlas panels keep their own render hook');
  api.dispose();
  assert.equal(scene.onBeforeRender, before, 'release frame culling');
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
const rk = await runtime({});
assert.ok(rk.panels > 15 && rk.frames + rk.panels === rk.items, `runtime ${JSON.stringify(rk)}`);
assert.ok(rk.day === 0.04 && rk.night === 1.15 && rk.cap === 1.4, `glow follows the shop material ${JSON.stringify(rk)}`);
const rs = await runtime({ [`${st.tx},${st.tz}`]: { tx: st.tx, tz: st.tz } });
assert.ok(rs.frames === 0 && rs.panels === 0, 'Seoul-listed chunk: none');
{
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
  globalThis.fetch = async url => { const s = String(url); if (s.startsWith('file:') && /\.json$/.test(s)) return { ok: false, json: async () => null }; return origFetch(url); };
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const scene = new THREE.Scene(), game = {}, layers = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest }, game);
    const p = { x: st.tx * CHUNK_SIZE + 250, y: 0, z: st.tz * CHUNK_SIZE + 250 };
    let m;
    for (let f = 0; f < 5000 && !(m = game.rooftopProps?.life?.life?.life?.life?.life)?.items?.length; f++) { for (const a of layers) a.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
    assert.ok(m?.items?.length > 0, 'rooftop-signs.js loaded through the bundle (rooftopProps.life.life.life.life.life)');
    assert.ok(scene.getObjectByName('rooftop-signs') && scene.getObjectByName('rooftop-signs-panels'), 'mesh names');
    assert.ok(game.rooftopProps.life.life.life.life.items !== undefined, 'giwa ridges still at rooftopProps.life.life.life.life');
    for (const a of layers) a.dispose();
  } finally { delete globalThis.document; globalThis.fetch = origFetch; }
}
console.log(`[PASS] regional-rooftop-signs | ${SITES.map(s => `${s.id}: faces ${s.stt.faces}, roofs ${s.stt.cand}, billboards ${s.stt.boards}, towers ${s.stt.towers}`).join(' | ')} | runtime frames ${rk.frames} panels ${rk.panels}, glow day ${rk.day} night ${rk.night} | Seoul 0`);
