// 7개 광역시,특별자치시 OSM 관공서,큰 병원 앞(public/props/civic-osm-data.js, public/props/civic-sites.js 앞마당 포장,현관 캐노피) 검사 (node tests/regional-civic-fronts.mjs)
//  1. 자료: 굽기 --check, 90곳 이상(관공서 35+, 병원 45+), 7개 시마다 관공서,병원 1곳 이상, 낱말은 일반 낱말(시청,군청,구청,도청,병원,의료원)만, 자료에 글(한글) 없음,
//     점마다 지방 청크(manifest에 없음) 건물 안(scripts/lib/korea-cells.mjs cellOf), 한 건물에 하나
//  2. 자리 청크마다 워커 빌드(길은 런타임처럼 3 × 3 청크) + 이름 표지 없이 OSM 자리만으로 placeSites: OSM 자리 85% 이상이 앞마당을 냄(길 60 m 안 변, 없으면 빈 땅 8 m+ 가장 긴 변), 결정적, 유한,
//     앞마당 포장 판 격자가 건물,차도 밖, 앞 주차장 앞에서 끝남, 게양대 받침,표지판 받침이 포장 위(포장 안이면 밑면 = 포장 윗면),
//     선로(고가 아님) 2 m 안 상자 없음, 현관 캐노피 밑면이 건물 높이 − 1.5 m 아래, 기둥이 건물,차도,앞 주차장 밖, 표지판 글자는 그 자리 낱말
//  3. 런타임: 이름 표지가 없어도(buildChunk signs []) OSM 자리가 그려짐(그린 수 = 배치), manifest에 있는 청크 = 0
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { cellOf, inPoly, railOf, segD } from '../scripts/lib/korea-cells.mjs';
import { CIVIC_OSM } from '../public/props/civic-osm-data.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
// 1. 자료
execFileSync(process.execPath, ['scripts/bake-civic-fronts.mjs', '--check'], { stdio: 'pipe' });
{
  const txt = fs.readFileSync('public/props/civic-osm-data.js', 'utf8'), data = txt.slice(txt.indexOf('export const'));
  assert.ok(!/[가-힣]/.test(data), 'no text in the data');
}
const offices = CIVIC_OSM.filter(e => e[2] === 1), hosps = CIVIC_OSM.filter(e => e[2] === 0);
assert.ok(CIVIC_OSM.length >= 90 && offices.length >= 35 && hosps.length >= 45, `sites ${CIVIC_OSM.length}: offices ${offices.length}, hospitals ${hosps.length}`);
assert.ok(offices.every(e => [0, 1, 2, 3].includes(e[3])) && hosps.every(e => [11, 12].includes(e[3])), 'generic words only');
const CITY = { busan: [35.18, 129.07], daegu: [35.87, 128.6], incheon: [37.46, 126.7], gwangju: [35.16, 126.85], daejeon: [36.35, 127.38], ulsan: [35.54, 129.31], sejong: [36.5, 127.27] };
const cityOf = (x, z) => { let best = null, bd = Infinity; for (const [k, [la, lo]] of Object.entries(CITY)) { const [cx, cz] = toXZ(la, lo), d = Math.hypot(x - cx, z - cz); if (d < bd) { bd = d; best = k; } } return bd < 45000 ? best : null; };
const per = {};
for (const e of CIVIC_OSM) { const c = cityOf(e[0], e[1]); assert.ok(c, 'site in one of the 7 cities'); per[c] ||= [0, 0]; per[c][e[2] ? 0 : 1]++; }
for (const c of Object.keys(CITY)) assert.ok(per[c]?.[0] >= 1 && per[c]?.[1] >= 1, `${c}: offices and hospitals ${JSON.stringify(per[c])}`);
const seenB = new Set();
for (const [x, z] of CIVIC_OSM) {
  const tx = Math.floor(x / 500), tz = Math.floor(z / 500);
  assert.ok(!manifest.chunks[`${tx},${tz}`], 'regional chunk');
  const i = cellOf(tx, tz).b.findIndex(P => inPoly(x, z, P));
  assert.ok(i >= 0, 'point inside a chunk building');
  assert.ok(!seenB.has(`${tx},${tz}#${i}`), 'one site per building'); seenB.add(`${tx},${tz}#${i}`);
}
// 2. 워커 빌드
// 자리 청크 + 이웃 1칸(런타임 길 색인은 3 × 3 청크 길)
const siteKeys = new Set(CIVIC_OSM.map(([x, z]) => `${Math.floor(x / 500)},${Math.floor(z / 500)}`));
const keys = [...new Set([...siteKeys].flatMap(k => { const [tx, tz] = k.split(',').map(Number), o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) o.push(`${tx + a},${tz + b}`); return o; }))].sort();
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const raws = [];
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (const k of keys) { const [tx, tz] = k.split(',').map(Number); raws.push({ tx, tz, buf: (await kr.buildChunk(tx, tz)).raw }); }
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
  for (const r of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.push({ ...r, coll: last.coll, roadSegs: last.roadSegs }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const { make, WORDS } = await import('../public/props/civic-sites.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg };
const CS = make(L);
let nOsm = 0, nSite = 0, nPave = 0, nCanopy = 0, nCols = 0, nFrontPark = 0;
const st = { office: 0, hosp: 0 };
const rail = new Map();
const onRail = (x, z, r) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const tx = Math.floor(x / 500) + a, tz = Math.floor(z / 500) + b, k = `${tx},${tz}`; if (!rail.has(k)) rail.set(k, railOf(tx, tz)); for (const [ax, az, bx, bz, st] of rail.get(k)) if (st !== 1 && segD(x, z, ax, az, bx, bz) < r) return true; } return false; };
const byKey = new Map(built.map(c => [`${c.tx},${c.tz}`, c]));
const roads3 = c => { const o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) o.push(...(byKey.get(`${c.tx + a},${c.tz + b}`)?.roadSegs || [])); return o; };
for (const c of built) {
  if (!siteKeys.has(`${c.tx},${c.tz}`)) continue;
  const osm = CS.osmOf(c.tx, c.tz), ox = c.tx * 500, oz = c.tz * 500;
  const H = (x, z) => 0.002 * (x - ox) - 0.0015 * (z - oz);
  const ctx = { coll: c.coll, rd: sp.run(sp.roadIndex(roads3(c), 9, undefined, 0.3)), H };
  nOsm += osm.length;
  const out = CS.placeSites({ ...ctx, signs: [], osm }), sites = CS.placeSites.sites;
  assert.deepEqual(CS.placeSites({ ...ctx, signs: [], osm }), out, 'deterministic');
  for (const it of out) assert.ok([it.x, it.y, it.z, it.yaw, ...it.s, ...it.col].every(Number.isFinite), 'finite');
  // 선로(전국 레일 타일, 고가 아닌 조각) 2 m 안 상자 없음: 포장 판은 네 모서리,가운데로
  for (const it of out) {
    const hx = it.s[0] / 2, hz = it.s[2] / 2, cy = Math.cos(it.yaw), sy = Math.sin(it.yaw);
    for (const [u, v] of [[0, 0], [hx, hz], [-hx, hz], [hx, -hz], [-hx, -hz]]) assert.ok(!onRail(it.x + u * cy + v * sy, it.z - u * sy + v * cy, 2), 'item off the track bed');
  }
  const inB = (x, z) => c.coll.some(o => sp.isBldg(o) && o.pts && x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && sp.pip(x, z, o.pts));
  for (const s of sites) {
    assert.ok(s.osm, 'only OSM sites without name signs');
    nSite++; st[s.office ? 'office' : 'hosp']++;
    const fr = s.front, at = (a, d) => [fr.mx + fr.ex * a + fr.nx * d, fr.mz + fr.ez * a + fr.nz * d];
    const e = osm.find(([x, z]) => sp.pip(x, z, s.b.pts));
    assert.ok(e && s.w === e[3] && s.office === !!e[2], 'site takes the OSM building and word');
    const fp = s.parking?.e === fr ? s.parking : null;
    if (fp) nFrontPark++;
    if (s.pave) {
      nPave++;
      const { a0, a1, dp, top } = s.pave;
      assert.ok(dp >= 3 && (!fp || dp <= fp.d0 - 0.2 + 1e-6), 'paving ends before the front parking');
      for (let a = a0; a <= a1 + 1e-6; a += (a1 - a0) / 6) for (let d = 0.4; d <= dp + 1e-6; d += (dp - 0.4) / 4) { const [x, z] = at(a, d); assert.ok(!inB(x, z) && !ctx.rd(x, z, 0, 6), 'paving clear of buildings and roads'); }
      // 게양대 받침(0.5 × 0.3)과 표지판 받침(3.6 × 0.4)이 포장 안이면 밑면 = 포장 윗면
      for (const it of out.filter(it => (near(it.s[0], 0.5) && near(it.s[1], 0.3)) || near(it.s[0], 3.6))) {
        const dx = it.x - fr.mx, dz = it.z - fr.mz, a = dx * fr.ex + dz * fr.ez, d = dx * fr.nx + dz * fr.nz;
        if (a < a0 - 0.5 || a > a1 + 0.5 || d < 0 || d > dp + 0.5) continue;
        const bottom = it.y - it.s[1] / 2;
        assert.ok(near(bottom, Math.max(H(it.x, it.z), d <= dp + 1e-6 ? top : -Infinity), 1e-4), 'base stands on the paving');
      }
    }
    if (s.canopy) {
      nCanopy++;
      const { cw, D, cols, cb } = s.canopy, [wx, wz] = at(0, 0.3), g0 = s.pave && 0.3 <= s.pave.dp ? Math.max(H(wx, wz), s.pave.top) : H(wx, wz);
      assert.ok(cw >= 4 && cw <= (s.office ? 10 : 14) && cw <= fr.l - 12.8 + 1e-6, 'canopy width between sign and poles');
      assert.ok(g0 + cb + 0.35 < s.b.top - (s.b.ridge ? s.b.ridge[4] : 0) - 1.5 + 0.35 + 1e-6, 'canopy below the eaves');
      if (cols) {
        nCols++;
        assert.ok(D >= 2.5 && D <= (s.office ? 3.2 : 7) + 1e-6, 'canopy depth');
        for (const sg of [-1, 1]) {
          const a = sg * (cw / 2 - 0.4), d = D - 0.35, [x, z] = at(a, d);
          assert.ok(!inB(x, z) && !ctx.rd(x, z, 0, 6), 'canopy column clear');
          if (fp) assert.ok(d < fp.d0, 'canopy column before the front parking');
        }
      } else assert.ok(D <= 1.8 + 1e-6, 'cantilever canopy without columns');
    }
    for (const it of out.filter(it => it.t === 1)) assert.ok([0, 1, 2, 3, 11, 12].includes(it.g), `generic sign word ${WORDS[it.g]}`);
  }
}
assert.ok(nSite >= 0.85 * nOsm, `OSM sites placed ${nSite}/${nOsm}`);
assert.ok(nPave >= 0.6 * nSite && nCanopy >= 0.5 * nSite && nCols >= 10, `paving ${nPave}, canopies ${nCanopy} (columns ${nCols}) of ${nSite}`);
// 3. 런타임
globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
const c0 = built.find(c => CS.osmOf(c.tx, c.tz).length), [px, pz] = CS.osmOf(c0.tx, c0.tz)[0];
const H0 = (x, z) => 0.002 * (x - c0.tx * 500) - 0.0015 * (z - c0.tz * 500);
function* ways(x, z) { const c = built.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roadSegs; }
async function runtime(chunks) {
  const shop = new THREE.MeshBasicMaterial(); shop.emissiveIntensity = 0.04;
  let calls = 0;
  const streamer = { root: { children: [] }, mats: { shop }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => { calls++; return { signs: [] }; } } };
  const scene = new THREE.Scene(), layer = CS.create({ scene, streamer, coll: cc, isLowSpec: () => false, heightAt: H0, manifest: { chunks } });
  const p = { x: px, y: 0, z: pz };
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  for (let f = 0; f < 20; f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  const res = { box: layer.meshes[0].count, txt: layer.meshes[1].count, calls, poi: [...layer.poi.values()].reduce((a, e) => a + (e.items?.length || 0), 0) };
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
const rk = await runtime({});
assert.ok(rk.box >= 5 && rk.box + rk.txt === rk.poi, `runtime OSM site drawn without name signs ${JSON.stringify(rk)}`);
const rs = await runtime(Object.fromEntries(built.map(c => [`${c.tx},${c.tz}`, { tx: c.tx, tz: c.tz }])));
assert.equal(rs.box + rs.txt + rs.calls, 0, 'Seoul-listed chunks: none');
delete globalThis.document;
console.log(`[PASS] regional-civic-fronts ${CIVIC_OSM.length} OSM sites (offices ${offices.length}, hospitals ${hosps.length}) ${JSON.stringify(per)} | placed ${nSite}/${nOsm} (offices ${st.office}, hospitals ${st.hosp}), paving ${nPave}, canopies ${nCanopy} (columns ${nCols}), front parking ${nFrontPark} | runtime ${rk.box} boxes ${rk.txt} signs`);
