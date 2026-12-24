// 안동 하회마을 민속 마을(gpu-a shots-1215-a 36.5390,128.5180): 집이 궁궐 전각(석간주 기둥, 살창, 장대석 기단과 계단)으로, 마을 땅이 도시 포장으로 보이던 것.
// 1. 히어로 GLB(palace-kr-hanok-hahoe-N, scripts/blender/gen_palaces.py minga): 궁궐 부속채 색(석간주,백골 기둥, 장대석, 계단돌, 난간, 회벽 판)이 없고
//    민가 색(흙벽, 회벽, 창호지, 칠 안 한 기둥, 볏짚 이엉)이 있음. 초가와 기와 민가가 섞임. 흰 용마루 없음(darken-hanok-ridges)
// 2. prepare_palaces.py FOLK_VILLAGE 와 gen_palaces.py minga 연결, apply_palace_meta.py 접두 모드
// 3. 지형 덮개(src/korea-stream.js folkGround): 하회 배제 구역 안 포장(0), 석재 광장(6)만 맨땅(12), 논밭,물,잔디, 다른 히어로, 구역 밖은 그대로
// 4. 골목(public/props/hanok-lanes.js): 하회는 흙길 색(DIRT_Q)
// 5. 메타: 하회 히어로 높이가 낮은 민가(15 m 미만), 배제 구역 그대로
// Run: node tests/regional-hahoe-folk.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readGlb, colorViews } from '../scripts/darken-hanok-ridges.mjs';

const rd = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const gen = rd('scripts/blender/gen_palaces.py'), prep = rd('scripts/palaces/prepare_palaces.py'), meta = rd('scripts/palaces/apply_palace_meta.py');
const C = n => { const m = gen.match(new RegExp(`^${n} = 0x([0-9a-f]{6})`, 'm')); assert.ok(m, n); return parseInt(m[1], 16); };
const lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).map(v => Math.round(v * 255));
const near = (d, o, c, tol = 2) => Math.abs(d[o] - c[0]) <= tol && Math.abs(d[o + 1] - c[1]) <= tol && Math.abs(d[o + 2] - c[2]) <= tol;

// 1. GLB 색
const PALACE = { C_COLUMN: C('C_COLUMN'), C_COLUMN_PLAIN: C('C_COLUMN_PLAIN'), C_STONE: C('C_STONE'), C_STONE_D: C('C_STONE_D'), C_RAIL_PLAIN: C('C_RAIL_PLAIN'), C_BASE: C('C_BASE'), plainWall: 0xd9c8b0 };
const FOLK = { C_EARTH_W: C('C_EARTH_W'), C_LIME_W: C('C_LIME_W'), C_PAPER: C('C_PAPER'), C_POST: C('C_POST'), C_PLINTH: C('C_PLINTH') };
const TH = lin(C('C_THATCH')), WHITE_RIDGE = lin(0xe9e5dc);
const isThatch = (d, o) => { const t = d[o] / TH[0]; return t > 0.8 && t < 1.1 && Math.abs(d[o + 1] - TH[1] * t) <= 3 && Math.abs(d[o + 2] - TH[2] * t) <= 3; };
const files = fs.readdirSync(new URL('../public/models/heroes/', import.meta.url)).filter(f => /^palace-kr-hanok-hahoe-\d+\.glb$/.test(f)).sort();
assert.equal(files.length, 6, files.join());
const tot = { thatch: 0, tile: 0 };
for (const f of files) {
  const g = readGlb(fs.readFileSync(new URL('../public/models/heroes/' + f, import.meta.url)));
  // 재질: 궁궐 GLB 와 같은 이름(한 Blender 세션에서 여러 구역을 구우면 .001 등이 붙음, 원래 GLB 도 같음)
  assert.ok(g.json.materials.length === 2 && g.json.materials.every(m => /^Palace_(?:Atlas|Giwa)(?:\.\d+)?$/.test(m.name)), f + ' ' + g.json.materials.map(m => m.name));
  for (const im of g.json.images || []) assert.ok(im.uri?.startsWith('tex/'), `${f} ${im.name} shared texture`);
  const cnt = Object.fromEntries([...Object.keys(PALACE), ...Object.keys(FOLK), 'thatch', 'white'].map(k => [k, 0]));
  for (const [, d, a] of await colorViews(g)) for (let i = 0; i < a.count; i++) {
    const o = (a.byteOffset || 0) + i * 4;
    for (const [k, h] of Object.entries({ ...PALACE, ...FOLK })) if (near(d, o, lin(h))) cnt[k]++;
    if (isThatch(d, o)) cnt.thatch++;
    if (near(d, o, WHITE_RIDGE)) cnt.white++;
  }
  for (const k of Object.keys(PALACE)) assert.equal(cnt[k], 0, `${f}: palace colour ${k} ${JSON.stringify(cnt)}`);
  assert.equal(cnt.white, 0, `${f}: white ridge`);
  assert.ok(cnt.C_PAPER > 0 && cnt.C_POST > 0 && cnt.C_PLINTH > 0 && cnt.C_EARTH_W + cnt.C_LIME_W > 0, `${f} ${JSON.stringify(cnt)}`);
  tot.thatch += cnt.thatch; tot.tile += g.json.meshes.some(m => m.primitives.some(p => /^Palace_Giwa/.test(g.json.materials[p.material]?.name))) ? 1 : 0;
}
assert.ok(tot.thatch > 2000 && tot.tile >= 4, JSON.stringify(tot));

// 2. 연결
assert.ok(/^FOLK_VILLAGE = \('kr-hanok-hahoe',\)/m.test(prep) && /for r in out: r\['folk'\] = True/.test(prep), 'prepare FOLK_VILLAGE');
assert.ok(/top = max\(top, minga\(b, r\) if b\.get\('folk'\) else building\(b, r, len\(rects\)(?:, royal_tomb=is_royal)?\)\)/.test(gen) && /^def minga\(b, r\):/m.test(gen) && /^def thatch_roof\(/m.test(gen), 'gen minga');
assert.ok(/^ONLY = tuple\(/m.test(meta), 'apply_palace_meta prefix mode');

// 3. 지형 덮개
const { folkGround, FOLK_GROUND } = await import('../src/korea-stream.js');
const { heroLandmarkExclusion } = await import('../src/districts.js');
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toX = lo => (lo - O.lon) * O.kx, toZ = la => (O.lat - la) * O.kz;
const ws = JSON.parse(rd('public/data/world-static.json')), H = ws.heroLandmarks;
const hah = H.filter(h => FOLK_GROUND.test(h.id));
assert.equal(hah.length, 6);
const exs = H.filter(h => h.kr && (h.exclusionPoly || h.exclusionOutline)).map(h => heroLandmarkExclusion(h, toX, toZ));
const { pointInPoly } = await import('../src/streamer.js');
// 하회 둘레 1 km 타일(10 m 칸, 105): 포장 0, 광장 6, 논밭 11, 물 3, 잔디 2 를 섞어 깔기
const ex1 = exs.find(e => e.id === 'palace-kr-hanok-hahoe-4'), n = 105, cell = 10, x0 = Math.floor(ex1.x / 1000) * 1000 - 20, z0 = Math.floor(ex1.z / 1000) * 1000 - 20;
const kinds = [0, 6, 11, 3, 2, 0, 0], cover = new Uint8Array(n * n).map((_, q) => kinds[q % 7]), before = cover.slice();
const k = folkGround(n, cell, x0, z0, cover, exs);
let inPaved = 0, other = 0;
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
  const q = j * n + i, x = x0 + i * cell, z = z0 + j * cell, inF = exs.some(e => FOLK_GROUND.test(e.id) && e.poly && pointInPoly(x, z, e.poly));
  if (inF && (before[q] === 0 || before[q] === 6)) { assert.equal(cover[q], 12, `${x},${z}`); inPaved++; }
  else { assert.equal(cover[q], before[q], `${x},${z} kept`); other++; }
}
assert.ok(k === inPaved && k > 300 && other > k, `${k} ${inPaved} ${other}`);
// 다른 kr 히어로(도산서원, 전주 한옥마을)는 그대로
for (const id of ['palace-kr-dosanseowon', 'palace-kr-hanok-jeonju-1']) {
  const e = exs.find(x => x.id === id); assert.ok(e, id);
  const ox = Math.floor(e.x / 1000) * 1000 - 20, oz = Math.floor(e.z / 1000) * 1000 - 20, c2 = new Uint8Array(n * n);
  assert.equal(folkGround(n, cell, ox, oz, c2, exs), 0, id);
}
const ks = rd('public/app-ext/korea-stream.js');
assert.ok(/shoreSand\(n, cover, heights, inlandW, lakeYG, bltM, lcW\);\n(?:(?!    folkGround).*\n){0,2}    folkGround\(n, cell, x0, z0, cover, folkEx\(\)\);/.test(ks), 'folkGround after shoreSand');

// 4. 골목
const { DIRT_Q, QUARTERS } = await import('../public/props/hanok-lanes.js');
assert.ok(DIRT_Q.has('hahoe') && QUARTERS.some(q => q[0] === 'hahoe') && !DIRT_Q.has('gyochon'));
assert.ok(rd('public/props/hanok-lanes.js').includes("(DIRT_Q.has(q.id) ? DIRT : q.id === 'jeonju' ? SETT : GRAVEL).map(v => v * t)"));

// 5. 메타
const lm = JSON.parse(rd('public/data/landmarks-meta.json'));
for (const h of hah) {
  assert.ok(h.h < 15 && h.exclusionPoly.length >= 3 && h.kr === 1, `${h.id} h ${h.h}`);
  const m = lm.meta.find(x => x.id === h.id); assert.ok(m?.coll?.length > 5 && m.glb === `models/heroes/${h.id}.glb`, h.id);
}
for (const s of [gen, prep, meta, ks, rd('public/props/hanok-lanes.js'), rd('tests/regional-hahoe-folk.mjs')]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

console.log(`[PASS] Hahoe folk village: 6 hero GLBs carry folk-house colours only (earth/lime walls, paper, bare posts, rubble plinths, ${tot.thatch} thatch vertices, tiled houses in ${tot.tile} zones; no cinnabar or plain palace columns, ashlar, stone steps, rails or white ridges), prepare FOLK_VILLAGE -> gen minga wired, apply_palace_meta prefix mode; terrain folkGround turns ${k} paved/plaza cells inside the Hahoe exclusions to bare earth and keeps fields, water, grass, other heroes and outside cells; Hahoe lanes dirt-coloured; hero heights under 15 m`);
