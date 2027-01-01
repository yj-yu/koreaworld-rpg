// 학교,운동장 지면 위성 분류(scripts/build-korea-school-grounds.py, public/korea/sg_*.bin)와 korea-stream 반영 점검.
// 청주 청석고,원봉중 운동장은 실제로 마사토 흙이므로 흙 점이 1 ha 넘게 있어야 하고, 목록의 모든 타일이 읽혀야 한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';

const atlas = JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8'));
const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin;
const st = atlas.sgTiles;
assert.ok(Array.isArray(st) && st.length >= 400 && st.length % 2 === 0, 'sgTiles listed');
const load = (gx, gz) => {
  const u8 = zlib.inflateRawSync(fs.readFileSync(`public/korea/sg_${gx}_${gz}.bin`));
  const dv = new DataView(u8.buffer, u8.byteOffset);
  assert.equal(dv.getUint32(0, true), 0x47534b53, 'magic SKSG');
  assert.equal(dv.getUint16(4, true), 1600); assert.equal(dv.getUint16(6, true), 10);
  assert.equal(u8.length, 8 + 1600 * 1600);
  return u8;
};
let bytes = 0;
for (let i = 0; i < st.length; i += 2) bytes += fs.statSync(`public/korea/sg_${st[i]}_${st[i + 1]}.bin`).size;
assert.ok(bytes < 14e6, `sg tiles total ${bytes} B`);
const files = fs.readdirSync('public/korea').filter(f => f.startsWith('sg_'));
assert.equal(files.length, st.length / 2, 'no unlisted sg tiles');

// 청석고,원봉중 (청주 상당구): 반경 350 m 안 흙(1) 점 수
const x = (127.5035 - O.lon) * O.kx, z = -(36.6145 - O.lat) * O.kz;
const counts = new Array(11).fill(0), cache = new Map();
for (let wz = Math.round((z - 350) / 10) * 10; wz <= z + 350; wz += 10) for (let wx = Math.round((x - 350) / 10) * 10; wx <= x + 350; wx += 10) {
  if (Math.hypot(wx - x, wz - z) > 350) continue;
  const gx = Math.floor(wx / 16000), gz = Math.floor(wz / 16000), k = gx + '_' + gz;
  if (!cache.has(k)) cache.set(k, load(gx, gz));
  counts[cache.get(k)[8 + ((wz - gz * 16000) / 10) * 1600 + (wx - gx * 16000) / 10]]++;
}
assert.ok(counts[1] >= 150, `Cheongseok/Wonbong dirt points ${counts}`);
assert.ok(counts[1] > counts[2] + counts[3], 'school fields there are mostly dirt, not green');

// korea-stream: 위성 분류가 지도 학교,운동장 구역 뒤에 덮어쓰고, 흙은 cover 4(마사토)로 그린다
const src = fs.readFileSync('public/app-ext/korea-stream.js', 'utf8');
assert.match(src, /const SG_COV = \[0, 4, 2, 5, 0, 13, 14, 6, 2, 12, 15\]/);
const cf = fs.readFileSync('src/chunk-format.js', 'utf8');
assert.match(cf, /\/\/ 13 육상 트랙/); assert.match(cf, /\/\/ 14 노천 주차장/);
assert.match(src, /korea\/sg_\$\{mk\}\.bin/);
assert.match(src, /if \(!mvts\.length\) sgApply\(\)/);
assert.match(src, /if \(v >= 20\) cover\[q\] = v - 4; else if \(v !== 8 && v !== 10\) cover\[q\] = SG_COV\[v\]; else if \(!cover\[q\]\) \{ cover\[q\] = SG_COV\[v\]; sgG\[q\] = 1; \}/);
assert.match(src, /if \(sgG\[q\]\) \{/, 'built-up green kept off roads');
console.log('korea-school-grounds ok', counts, (bytes / 1e6).toFixed(2) + ' MB');

// 주차 칸 방향 색: 물 판정(b - max(r, g) >= 0.004, 지터 1.08배 포함)에 안 걸리고, 아스팔트 표지(어둡고 b >= r)는 유지
const { COVER_COL } = await import('../src/chunk-format.js');
assert.equal(COVER_COL.length, 35); assert.deepEqual(COVER_COL[32], COVER_COL[2], "estate lawn (scripts/paint-estate-green.mjs) looks like park lawn");
for (let c = 14; c < 32; c++) if (c !== 15) {
  const [r, g, b] = COVER_COL[c].map(v => v * 1.08);
  assert.ok(b - Math.max(r, g) < 0.004, `cover ${c} not water`); assert.ok(b >= r && Math.max(r, g, b) < 0.152 * 1.08 + 0.01, `cover ${c} asphalt marker`);
}
// The source, not the built pack: public/data/streamer-shaders.json may be left over from another commit.
const sh = fs.readFileSync('data/shaders/streamer-shaders/terrain.1.glsl', 'utf8');
assert.ok(sh.includes('pT=clamp(floor((pR-1.001)*750.+.5)/16.,0.,1.)') && sh.includes('step(1.0005,pR)'), 'stall direction decode matches COVER_COL and the 16 steps of a quarter turn in the data');

// Railway ballast (cover 33) is told apart by r / b in terrain.1.glsl, apart from asphalt (b >= r) and from tidal flats (r / b above 1.36).
{
  const [r, g, b] = COVER_COL[33];
  assert.ok(r / b > 1.18 && r / b < 1.29 && Math.max(r, g, b) < .16 && COVER_COL[9][0] / COVER_COL[9][2] > 1.36, 'ballast marker');
}
// Railway yards, car parks and building sites of Seoul stay painted into the terrain tiles.
const yards = (await import('node:child_process')).spawnSync(process.execPath, ['scripts/paint-yards-seoul.mjs', '--check'], { encoding: 'utf8' });
assert.equal(yards.status, 0, yards.stdout + yards.stderr);
// Yards that only the satellite shows stay soil, and the shader gives them an edge: its scale from paving (0) to soil (1) fits the two colours.
const soil = (await import('node:child_process')).spawnSync(process.execPath, ['scripts/paint-school-yards-seoul.mjs', '--check'], { encoding: 'utf8' });
assert.equal(soil.status, 0, soil.stdout + soil.stderr);
{
  const [, off, span] = sh.match(/yardMix=\(vColor\.r-vColor\.b-([\d.]+)\)\/([\d.]+)/).map(Number), [, g0, g1] = sh.match(/vColor\.g-([\d.]+)-([\d.]+)\*yardMix/).map(Number);
  const way = c => (c[0] - c[2] - off) / span, miss = c => Math.abs(c[1] - g0 - g1 * way(c));
  assert.ok(Math.abs(way(COVER_COL[0])) < .05 && Math.abs(way(COVER_COL[4]) - 1) < .05, 'paving 0, school soil 1');
  assert.ok(miss(COVER_COL[0]) < .01 && miss(COVER_COL[4]) < .01, 'both lie on the line');
  for (const c of [8, 13]) assert.ok(miss(COVER_COL[c]) > .065, `cover ${c} is no school soil`);
}
// Seoul's squares stay paved, and their colour is the only one that carries the shader's marker (green 1.2 % above red).
const squares = (await import('node:child_process')).spawnSync(process.execPath, ['scripts/paint-squares-seoul.mjs', '--check'], { encoding: 'utf8' });
assert.equal(squares.status, 0, squares.stdout + squares.stderr);
{
  const mark = c => c[1] / Math.max(c[0], c[2]), paved = COVER_COL.map((c, i) => [i, mark(c)]).filter(([, k]) => k > 1.003 && k < 1.05);
  assert.deepEqual(paved.map(p => p[0]), [6], 'only squares carry the marker');
  assert.ok(mark(COVER_COL[6]) > 1.009, 'the marker clears the shader threshold');
}
