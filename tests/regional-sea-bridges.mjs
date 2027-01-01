// [BLDG-D] gpu-a shots-1214-a 광안리 1: 35.1530,129.1185에서 90°,180° 광안대교가 희미한 회색 탑 둘뿐(상판,케이블,불빛 없음)
//   public/props/sea-bridges.js(bridge-details.js가 같이 그림): 주탑 둘 사이 현수 구간 상판,케이블,행어,주탑 + 밤 LED 띠(Lambert 발광 × uGlow)
//  1. 주탑 자리 = 워커 OSM 주탑 건물(높이 100 m 넘는 건물 둘) 가운데 5 m 안, 주탑 높이 = 그 건물 높이 ± 3 m
//  1b. world-static heroLandmarks 'gwangan-bridge'(kr, est) 배제 외곽을 켠 전국 청크엔 주탑 건물 둘(창 있는 상자)이 없고, 다른 건물은 그대로
//  2. 모양: 모든 부품 유한, 케이블이 주탑 꼭대기 − 3 m, 주 경간 가운데 상판 + 4 m, 앵커에서 상판 + 1 m, 행어가 케이블과 상판 사이, 상판 띠 길이 = 상판 길이
//  3. 런타임: 해변 자리(35.1530,129.1185)에서 그룹이 장면에 있음(낮 LED 안 보임, 밤 보이고 발광 > 1), 울산(먼 곳)과 서울 청크에선 없음, dispose 뒤 장면 비움,
//     LED 띠가 해변에서 0.5 픽셀 넘게(시야 60°, 화면 높이 1080) 보임
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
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
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  const [ax, az] = toXZ(35.1495, 129.1245), [bx, bz] = toXZ(35.1420, 129.1320);
  for (let tx = Math.floor(ax / 500); tx <= Math.floor(bx / 500); tx++) for (let tz = Math.floor(az / 500); tz <= Math.floor(bz / 500); tz++) { const label = tx + ',' + tz, lat = 0, lon = 0;
    assert.ok(!manifest.chunks[`${tx},${tz}`], `${label} is not a Seoul chunk`);
    raws.push({ label, tx, tz, kr: true, buf: (await kr.buildChunk(tx, tz)).raw });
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
  globalThis.__wself = globalThis.self;
  for (const r of raws) {
    last = null;
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } });
    assert.equal(last?.type, 'built', `${r.label} build`);
    built.push({ ...r, ...last });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}

const SB = await import('../public/props/sea-bridges.js'), sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, run: sp.run, mergeParts: sp.mergeParts };
const M = SB.make(L), [b] = SB.SEA_BRIDGES, res = {};
// 1
const towers = [];
for (const c of built) for (const q of c.coll) { if (!(q.top > 100) || !q.pts || q.bx || q.ledge || q.tank) continue; const cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2; if (!towers.some(t => Math.hypot(t[0] - cx, t[1] - cz) < 10)) towers.push([cx, cz, q.top]); }
assert.equal(towers.length, 2, `two OSM pylon buildings (${towers.length})`);
for (const P of [b[1], b[2]]) { const [x, z] = toXZ(...P), t = towers.find(t => Math.hypot(t[0] - x, t[1] - z) < 5); assert.ok(t && Math.abs(t[2] - b[3]) <= 3, `pylon ${P} on an OSM pylon (${JSON.stringify(towers)})`); }
// 1b: 배제 외곽(서울 밖 히어로 배제와 같은 판정, src/korea-stream.js heroEx)
{
  const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8')), D = await import('../src/districts.js');
  const h = ws.heroLandmarks.find(l => l.id === 'gwangan-bridge');
  assert.ok(h && h.kr === 1 && h.est === 1 && h.exclusionPoly?.length === 4, 'gwangan-bridge hero entry');
  D.setSeoulHeroLandmarks(ws.heroLandmarks);
  const f0 = globalThis.fetch; globalThis.fetch = async url => { const s = String(url);
    if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
    if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
    const i = s.indexOf('korea/'); if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
    return new Response(null, { status: 404 }); };
  let tall = 0, n0 = 0, n1 = 0;
  try {
    const kr2 = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr2.readyP;
    globalThis.self = globalThis.__wself;
    for (const r of raws) {
      const buf = (await kr2.buildChunk(r.tx, r.tz)).raw;
      last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: buf.slice(0) } });
      const c0 = built.find(c => c.tx === r.tx && c.tz === r.tz), bl = q => q.coll.filter(o => o.pts && !o.bx && !o.ledge && !o.tank);
      tall += bl(last).filter(o => o.top > 100).length; n0 += bl(c0).length; n1 += bl(last).length;
    }
  } finally { globalThis.fetch = f0; delete globalThis.self; delete globalThis.__wself; D.setSeoulHeroLandmarks([]); }
  assert.equal(tall, 0, 'pylon buildings excluded');
  assert.equal(n0 - n1, 2, `only the two pylon buildings go (${n0} -> ${n1})`);
}
// 2
const g = M.build(b, O, 0), all = [...g.parts, ...g.cable, ...g.deck];
assert.ok(all.every(it => [it.x, it.y, it.z, it.yaw, it.p, ...it.s, ...it.col].every(Number.isFinite) && it.s.every(v => v > 0)), 'finite');
const [ax, az] = toXZ(...b[1]), [bx, bz] = toXZ(...b[2]);
assert.ok(Math.abs(g.span - Math.hypot(bx - ax, bz - az)) < 1e-6 && g.span > 400 && g.span < 600, `main span ${g.span.toFixed(0)} m`);
const ux = (bx - ax) / g.span, uz = (bz - az) / g.span, along = it => (it.x - g.c[0]) * ux + (it.z - g.c[1]) * uz;
const cab = g.parts.filter(it => it.s[1] === 0.8 && it.s[2] === 0.8), yAt = a => { const it = cab.reduce((m, it) => Math.abs(along(it) - a) < Math.abs(along(m) - a) ? it : m); return it.y; };
assert.ok(Math.abs(yAt(0) - (b[4] + 4)) < 1.5 && Math.abs(yAt(g.span / 2 - 3) - (b[3] - 3)) < 3 && Math.abs(yAt(g.anchors - 3) - (b[4] + 1)) < 3, `cable sag ${yAt(0).toFixed(1)} ${yAt(g.span / 2 - 3).toFixed(1)} ${yAt(g.anchors - 3).toFixed(1)}`);
const hang = g.parts.filter(it => it.s[0] === 0.25);
assert.ok(hang.length >= 60 && hang.every(it => it.y - it.s[1] / 2 > b[4] - 0.01 && it.y + it.s[1] / 2 < b[3]), `hangers ${hang.length}`);
const deckLen = g.parts.filter(it => it.s[1] === 3 && it.s[2] === 2 * SB.CW + 3).reduce((a, it) => a + it.s[0] - 0.2, 0), ledLen = g.deck.reduce((a, it) => a + it.s[0] - it.s[1] * 0.5, 0) / 2;
assert.ok(Math.abs(deckLen - ledLen) < 1, `deck LED strip covers the deck (${deckLen.toFixed(0)} / ${ledLen.toFixed(0)})`);
// 3
const runtime = async (p, chunks) => {
  const scene = new THREE.Scene(), uGlow = { value: 0 }, src = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.ShaderMaterial({ uniforms: { uGlow } }));
  src.name = 'streetlight-pools'; scene.add(src);
  const layer = M.create({ scene, heightAt: () => 0, manifest: { origin: O, chunks } });
  layer.update(p);
  const r = { on: !!layer.mesh, parts: layer.mesh?.count || 0 };
  if (layer.mesh) {
    r.dayLed = layer.cableLeds.visible || layer.deckLeds.visible;
    uGlow.value = 1; layer.update(p);
    r.nightLed = layer.cableLeds.visible && layer.deckLeds.visible && layer.cableLeds.material.emissiveIntensity > 1;
    r.leds = layer.cableLeds.count + layer.deckLeds.count;
    r.plainLambert = [layer.mesh, layer.cableLeds, layer.deckLeds].every(m => m.material instanceof THREE.MeshLambertMaterial && !m.material.onBeforeCompile.toString().includes('replace'));
  }
  layer.dispose(); scene.remove(src);
  r.clean = scene.children.length === 0;
  return r;
};
const [px, pz] = toXZ(35.1530, 129.1185), beach = await runtime({ x: px, y: 1.7, z: pz }, {});
assert.ok(beach.on && beach.parts > 300 && !beach.dayLed && beach.nightLed && beach.plainLambert && beach.clean, `beach ${JSON.stringify(beach)}`);
const [ux2, uz2] = toXZ(35.5372, 129.3370), far = await runtime({ x: ux2, y: 1.7, z: uz2 }, {});
assert.ok(!far.on && far.clean, 'far away: none');
const seoul = await runtime({ x: px, y: 1.7, z: pz }, { [`${Math.floor(px / 500)},${Math.floor(pz / 500)}`]: {} });
assert.ok(!seoul.on && seoul.clean, 'Seoul-listed chunk: none');
const dist = Math.hypot(g.c[0] - px, g.c[1] - pz), px1 = SB.LED_W / dist / (Math.PI / 3 / 1080);
assert.ok(px1 > 0.5, `LED strip ${px1.toFixed(2)} px wide from the beach (${dist.toFixed(0)} m)`);
Object.assign(res, { span: +g.span.toFixed(0), parts: beach.parts, leds: beach.leds, beachDist: +dist.toFixed(0), ledPx: +px1.toFixed(2), towers: towers.map(t => +t[2].toFixed(0)) });
console.log('[PASS] regional-sea-bridges', JSON.stringify(res));
process.exit(0);
