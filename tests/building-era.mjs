// 준공연도 연대별 외벽(src/building-era.js, WORKER_TABLES[18] ERA_WALL, public/data/bldg-era.bin) 검사
//  1. 연도,구조 분류와 사이드카 코덱 왕복, 건물 수가 다른 청크 행은 버림
//  2. 팔레트가 벽 셰이더 무늬 규칙(rb 기울기)에서 뜻한 재질이 됨: 아파트는 벽돌 아님, 1970~96 주택은 벽돌이 대부분, 2010 이후 주택은 벽돌 없음, 조적조는 모두 벽돌
//  3. 실제 청크를 워커로 구울 때 연대 표가 있으면 외벽색이 바뀌고, 없거나 건물 수가 다르면 예전과 똑같음
//  4. public/data/bldg-era.bin 이 있으면 형식이 맞고 각 행 건물 수가 청크와 같음
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WORKER_TABLES, ERA_WALL } from '../src/worker-tables.js';
import { decodeChunk } from '../src/chunk-decode.js';
import { eraOfYear, structOf, packEra, unpackEra, encodeEraTable, decodeEraTable, eraRows, eraPalette, eraNoCurtain, STRUCT } from '../src/building-era.js';

// 1
assert.deepEqual([1950, 1969, 1970, 1984, 1985, 1996, 1997, 2009, 2010, 2026, 0, 1800].map(eraOfYear), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 0, 0]);
assert.equal(structOf('벽돌구조'), STRUCT.masonry);
assert.equal(structOf('블록구조'), STRUCT.masonry);
assert.equal(structOf('철근콘크리트구조'), STRUCT.rc);
assert.equal(structOf('철골철근콘크리트구조'), STRUCT.steel);
assert.equal(structOf('일반철골구조'), STRUCT.steel);
assert.equal(structOf('일반목구조'), STRUCT.wood);
assert.equal(structOf('11'), STRUCT.masonry);
assert.equal(structOf('21'), STRUCT.rc);
assert.equal(structOf('41'), STRUCT.steel);
assert.equal(structOf('51'), STRUCT.wood);
assert.equal(structOf(''), 0);
assert.deepEqual(unpackEra(packEra(3, 1)), [3, 1]);
const rowsIn = [{ tx: 0, tz: 0, codes: Uint8Array.from([1, 2, 3]) }, { tx: -22, tz: 14, codes: Uint8Array.from([packEra(5, 2), 0]) }];
const tbl = decodeEraTable(encodeEraTable(rowsIn));
assert.equal(tbl.size, 2);
assert.deepEqual([...tbl.get('-22,14')], [packEra(5, 2), 0]);
assert.ok(eraRows(tbl, 0, 0, 3));
assert.equal(eraRows(tbl, 0, 0, 4), null, 'stale row (building count changed) is ignored');
assert.equal(decodeEraTable(new ArrayBuffer(4)).size, 0);
assert.equal(decodeEraTable(null).size, 0);
const full = encodeEraTable(rowsIn);
for (const length of [12, 19, full.byteLength - 1]) {
  assert.equal(decodeEraTable(full.slice(0, length)).size, 0, 'truncated table uses default facades');
}
assert.equal(WORKER_TABLES[18], ERA_WALL, 'ERA_WALL is worker table 18');

// 2. GLSL 무늬 규칙 그대로(tests/facade-pbr-textures.mjs 6과 같은 식)
const lin = c => c.map(v => v ** 2.2);
const arch = c => { const [r, g, b] = lin(c), rb = (r - b) / Math.max(r + g + b, 1e-4); return rb < -.055 ? 0 : rb < .018 ? 5 : rb < .048 ? 3 : rb < .088 ? 1 : rb < .125 ? 2 : 4; };
const brickShare = p => p.map(arch).filter(a => a === 4).length / p.length;
for (let e = 1; e <= 5; e++) {
  assert.equal(ERA_WALL[e - 1].length, 4);
  assert.equal(ERA_WALL[6].length, 8);
  assert.equal(brickShare(eraPalette(ERA_WALL, packEra(e, 0), 1)), 0, `era ${e} apartments never brick`);
  assert.equal(eraPalette(ERA_WALL, packEra(e, 0), 6), null, 'factories keep the use palette');
  assert.equal(eraPalette(ERA_WALL, packEra(e, 0), 5), null, 'religious buildings keep the use palette');
}
assert.ok(brickShare(eraPalette(ERA_WALL, packEra(2, 0), 2)) >= .6, '1970~84 houses mostly red brick');
assert.ok(brickShare(eraPalette(ERA_WALL, packEra(3, 0), 2)) >= .6, '1985~96 multi-family houses mostly red brick');
assert.ok(brickShare(eraPalette(ERA_WALL, packEra(4, 0), 2)) <= .25, '1997~2009 villas mostly stone or render');
assert.equal(brickShare(eraPalette(ERA_WALL, packEra(5, 0), 2)), 0, '2010+ villas no red brick');
assert.equal(brickShare(eraPalette(ERA_WALL, packEra(5, STRUCT.masonry), 2)), 1, 'masonry structure is brick whatever the era');
assert.equal(brickShare(eraPalette(ERA_WALL, packEra(0, STRUCT.masonry), 3)), 1, 'masonry without a date is still brick');
assert.notEqual(eraPalette(ERA_WALL, packEra(2, STRUCT.masonry), 1), ERA_WALL[5], 'masonry apartments keep the era palette');
assert.equal(eraPalette(ERA_WALL, 0, 2), null);
assert.equal(eraPalette(undefined, packEra(3, 0), 2), null, 'stale worker-tables.json without table 18 falls back');
assert.ok(eraNoCurtain(packEra(2, 0)) && !eraNoCurtain(packEra(3, 0)) && !eraNoCurtain(0));

// 3. 실제 청크를 워커로 굽기
let last = null, readyR;
const ready = new Promise(r => { readyR = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') readyR(); } };
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
await import('../src/chunk-worker.js');
const grid = { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 };
const TX = 7, TZ = 12, bin = fs.readFileSync(`public/chunks/c_${TX}_${TZ}.bin`), ab = () => bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength);
const nB = decodeChunk(ab()).buildings.length;
const build = bldgEra => {
  self.onmessage({ data: { type: 'init', grid, tables: WORKER_TABLES, bldgEra: bldgEra && decodeEraTable(bldgEra) } });
  last = null;
  self.onmessage({ data: { type: 'build', lod: 'near', buffer: ab() } });
  assert.equal(last?.type, 'built', last?.message);
  return { wall: last.wall, glass: last.glass };
};
self.onmessage({ data: { type: 'init', grid, tables: WORKER_TABLES } });
await ready;
const bufSum = o => { let s = 0; const walk = v => { if (ArrayBuffer.isView(v)) { for (let i = 0; i < v.length; i += 7) s = (s * 31 + Math.round(v[i] * 1e4)) % 1e9; } else if (v && typeof v === 'object') for (const x of Object.values(v)) walk(x); }; walk(o); return s; };
const base = build(null);
const same = build(encodeEraTable([{ tx: TX, tz: TZ, codes: new Uint8Array(nB + 1).fill(packEra(2, STRUCT.masonry)) }]));
assert.equal(bufSum(same.wall), bufSum(base.wall), 'row with wrong building count changes nothing');
const brick = build(encodeEraTable([{ tx: TX, tz: TZ, codes: new Uint8Array(nB).fill(packEra(2, STRUCT.masonry)) }]));
assert.notEqual(bufSum(brick.wall), bufSum(base.wall), 'era table recolours the chunk walls');
assert.ok(bufSum(brick.glass) !== bufSum(base.glass) || !base.glass, 'pre-1985 rows drop procedural curtain walls');

// 4
const P = 'public/data/bldg-era.bin';
if (fs.existsSync(P)) {
  const b = fs.readFileSync(P), M = decodeEraTable(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  assert.ok(M.size > 0, 'bldg-era.bin decodes');
  let rows = 0, fresh = 0;
  for (const [k, codes] of M) {
    const [tx, tz] = k.split(',').map(Number), f = `public/chunks/c_${tx}_${tz}.bin`;
    rows++;
    if (!fs.existsSync(f)) continue;
    const cb = fs.readFileSync(f);
    if (decodeChunk(cb.buffer.slice(cb.byteOffset, cb.byteOffset + cb.length)).buildings.length === codes.length) fresh++;
    for (const v of codes) assert.ok((v & 7) <= 5 && (v >> 3 & 7) <= 5 && v < 64, `valid code ${v} in ${k}`);
  }
  assert.ok(fresh / rows >= .95, `bldg-era.bin rows match current chunks (${fresh}/${rows}); rerun node scripts/bake-building-eras.mjs`);
  console.log(`bldg-era.bin: ${rows} chunk rows, ${fresh} fresh`);
}
console.log('building-era: ok');
