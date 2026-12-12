// 지방 관공서,병원 앞 모양 검사(gpu-a shots-1212-u 3절: 베이지 포장 이음매, 거리에서 안 보이는 깃발, 불투명 검정 문 판, 긴 정면 끝으로 간 게양대,표지판) (node tests/regional-civic-fronts-look.mjs)
//  OSM 자리 청크마다 워커 빌드(길 3 × 3) + placeSites(이름 표지 없이), 모든 자리:
//  1. 앞마당 포장 색 = 지형 기본 도시 지면 COVER_COL[0](둘레 광장과 같은 회색)
//  2. 게양대마다 깃발 하나: 기둥 끝 아래, 폭 1.5 m 이상(바꾸기 전 1.5 m), 2:3, 이웃 게양대에 안 닿음, 짙은 색 둘(파랑,초록) + 흰색
//  3. 게양대,표지판이 현관 가까이: |a| ≤ min(l/2, 캐노피 폭/2 + 9)(긴 정면에서 끝으로 가지 않음), 포장이 있으면 포장 앞쪽(d ≥ 포장 깊이 − 1.5), 받침이 캐노피,표지판과 겹치지 않음
//  4. 문: 밝은 유리 판(선형 휘도 0.15 이상, 파랑 쪽) 뒤에 짙은 틀, 판은 캐노피 아래
//  5. 배치 수: 자리 85% 이상, 그중 게양대 3 + 표지판 92% 이상(바꾸기 전 121이었으나 9곳은 표지판이 게양대와 겹침), 캐노피 75% 이상(바꾸기 전 101/126)
//  6. 부산시청(35.17994, 129.07521),대전시청(36.35042, 127.38503): 게양대 3 + 표지판, 입구 가운데에서 18 m 안
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE, COVER_COL } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { CIVIC_OSM } from '../public/props/civic-osm-data.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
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
const byKey = new Map(built.map(c => [`${c.tx},${c.tz}`, c]));
const roads3 = c => { const o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) o.push(...(byKey.get(`${c.tx + a},${c.tz + b}`)?.roadSegs || [])); return o; };
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
let nOsm = 0, nSite = 0, nFull = 0, nCan = 0, nFlag = 0;
const halls = { busan: toXZ(35.17994, 129.07521), daejeon: toXZ(36.35042, 127.38503) }, hallSeen = {};
for (const c of built) {
  if (!siteKeys.has(`${c.tx},${c.tz}`)) continue;
  const osm = CS.osmOf(c.tx, c.tz), ox = c.tx * 500, oz = c.tz * 500;
  const H = (x, z) => 0.002 * (x - ox) - 0.0015 * (z - oz);
  const out = CS.placeSites({ coll: c.coll, rd: sp.run(sp.roadIndex(roads3(c), 9, undefined, 0.3)), H, signs: [], osm }), sites = CS.placeSites.sites;
  nOsm += osm.length;
  for (const s of sites) {
    nSite++;
    const fr = s.front, ad = it => { const dx = it.x - fr.mx, dz = it.z - fr.mz; return [dx * fr.ex + dz * fr.ez, dx * fr.nx + dz * fr.nz]; };
    const mine = out.filter(it => it.t === 0 && Math.abs(it.yaw - Math.atan2(fr.nx, fr.nz)) < 1e-9 && (() => { const [a, d] = ad(it); return Math.abs(a) <= fr.l / 2 + 2 && d > -0.5 && d < s.F + 1; })());
    const cw = s.canopy?.cw || 0, lim = Math.min(fr.l / 2, Math.max(cw, 4) / 2 + 9) + 1e-6;
    // 1
    if (s.pave) { const p = mine.find(it => near(it.s[2], s.pave.dp) && near(it.s[0], s.pave.a1 - s.pave.a0)); assert.ok(p, 'paving slab'); assert.deepEqual(p.col, COVER_COL[0], 'paving tone = default urban ground'); }
    // 2, 3
    const poles = s.poles || [];
    for (const [a, d] of poles) {
      const pole = mine.find(it => near(it.s[0], 0.1) && near(it.s[2], 0.1) && it.s[1] >= 8 && near(ad(it)[0], a, 1e-4) && near(ad(it)[1], d, 1e-4));
      assert.ok(pole, 'pole');
      const top = pole.y + pole.s[1] / 2;
      const flag = mine.find(it => near(it.s[2], 0.03) && near(ad(it)[1], d, 1e-4) && Math.abs(ad(it)[0] - a - it.s[0] / 2 - 0.05) < 1e-4);
      assert.ok(flag, `flag on the pole (${s.office ? 'office' : 'hospital'})`);
      nFlag++;
      assert.ok(flag.s[0] >= 1.5 && near(flag.s[1], flag.s[0] * 2 / 3, 1e-6) && flag.y + flag.s[1] / 2 <= top - 0.1 + 1e-6 && flag.y + flag.s[1] / 2 >= top - 0.2 - 1e-6, 'flag size and height');
      for (const [b] of poles) if (b !== a) assert.ok(!(b > a && b < a + 0.05 + flag.s[0] + 0.15), 'flag clear of the next pole');
      assert.ok(Math.abs(a) + 0.25 <= lim, `pole near the entrance |a| ${Math.abs(a).toFixed(1)} <= ${lim.toFixed(1)}`);
      if (s.pave) assert.ok(d >= s.pave.dp - 1.5 - 1e-6, 'pole at the front of the forecourt');
      if (s.canopy) assert.ok(Math.abs(a) - 0.25 >= cw / 2 + 0.3 - 1e-6, 'pole base clear of the canopy');
      if (s.sign) assert.ok(Math.abs(a - s.sign[0]) > 1.8 + 0.25, 'pole clear of the sign');
    }
    if (poles.length === 3) { const cols = poles.map(([a, d]) => mine.find(it => near(it.s[2], 0.03) && near(ad(it)[1], d, 1e-4) && Math.abs(ad(it)[0] - a - it.s[0] / 2 - 0.05) < 1e-4).col); assert.equal(cols.filter(c => lum(c) < 0.25 && Math.max(...c) > 2 * Math.min(...c)).length, 2, 'two deep flag colours'); }
    if (s.sign) {
      const [a, d] = s.sign;
      assert.ok(s.canopy ? Math.abs(a) + 1.8 <= lim : Math.abs(a) - 1.8 <= lim, 'sign near the entrance (no canopy: overlaps the front span)');
      if (s.pave) assert.ok(d >= s.pave.dp - 1.2 - 1e-6, 'sign at the front of the forecourt');
      if (s.canopy) assert.ok(Math.abs(a) - 1.8 >= cw / 2, 'sign clear of the canopy');
    }
    if (poles.length === 3 && s.sign) nFull++;
    // 4
    if (s.canopy) {
      nCan++;
      const dw = Math.min(4.8, cw - 2), glass = mine.find(it => near(it.s[0], dw) && near(it.s[1], 2.5) && near(ad(it)[0], 0, 1e-4)), frame = mine.find(it => near(it.s[0], dw + 0.24) && near(it.s[1], 2.8));
      assert.ok(glass && frame, 'door pane and frame');
      assert.ok(lum(glass.col) >= 0.15 && glass.col[2] > glass.col[0] && lum(frame.col) < 0.06, `glass-like door tone ${lum(glass.col).toFixed(3)}`);
      assert.ok(ad(glass)[1] > ad(frame)[1] && glass.y + 1.25 < glass.y + 2.5 && glass.y + glass.s[1] / 2 <= frame.y + frame.s[1] / 2, 'pane in front of the frame');
      const can = mine.find(it => near(it.s[0], cw) && near(it.s[1], 0.35));
      assert.ok(can && glass.y + glass.s[1] / 2 < can.y - 0.175, 'door under the canopy');
    }
    // 6
    for (const [k, [hx, hz]] of Object.entries(halls)) if (sp.pip(hx, hz, s.b.pts)) {
      hallSeen[k] = 1;
      assert.ok(poles.length === 3 && s.sign, `${k} city hall: 3 poles and the sign`);
      for (const [a, d] of [...poles, s.sign]) assert.ok(Math.hypot(a, d) <= 18, `${k} city hall: within 18 m of the entrance (${a.toFixed(1)}, ${d.toFixed(1)})`);
    }
  }
}
assert.deepEqual(Object.keys(hallSeen).sort(), ['busan', 'daejeon'], 'both city halls placed');
assert.ok(nSite >= 0.85 * nOsm && nFull >= 0.92 * nSite && nCan >= 0.75 * nSite, `sites ${nSite}/${nOsm}, poles + sign ${nFull}, canopies ${nCan}`);
console.log(`[PASS] regional-civic-fronts-look sites ${nSite}/${nOsm}: 3 poles + sign ${nFull}, flags ${nFlag}, canopies with glass doors ${nCan} | paving = COVER_COL[0] | Busan and Daejeon city halls: poles and sign within 18 m of the entrance`);
