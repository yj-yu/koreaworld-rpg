// Surveyed street trees outside Seoul: reading the files, the lines of a road they give a species to, the tiles and their way into the game.
// Run: node tests/regional-street-tree-survey.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { speciesClass } from '../scripts/lib/regional-trees/species.mjs';
import { TREE_ROWS, decode, gridPlace, records } from '../scripts/lib/regional-trees/survey.mjs';
import { packSquares, squares, unpackSquares } from '../scripts/lib/regional-trees/reduced.mjs';
import { NONE, REACH, roadTrees, treeField } from '../scripts/lib/regional-trees/lines.mjs';
import { createTiles } from '../scripts/lib/regional-trees/tiles.mjs';
import { LICENSE, SOURCES, pageOf } from '../scripts/lib/regional-trees/sources.mjs';
import { seoulChunk, xz } from '../scripts/lib/korea-cells.mjs';
import { TILE, decodeTrees, tileId } from '../public/props/regional-trees/codec.js';
import { createSurvey } from '../public/props/regional-trees/around.js';

// 1. Names as the councils write them
for (const [name, code] of Object.entries({
  은행나무: 1, '은행나무(암)': 1, 느티나무: 2, 이팝나무: 2, 구실잣밤나무: 2, 후피향나무: 2, 소나무: 3, 해송: 3, 메타쉐콰이어: 3, 메타세퀘이아: 3, 히말라야시다: 3,
  양버즘나무: 4, 플라타너스: 4, 왕벚나무: 5, 벗나무: 5, 철쭉: 0, 회양목: 0, 워싱턴야자: 0, 공분: 0, '': 0,
})) assert.equal(speciesClass(name), code, name);

// 2. Files: both encodings, a bare quote inside a field, short rows
const rows = [...records('\ufeffa,b\r\n1,"x, ""y"""\r\n2,19" wheel\r\n3\r\n4,z')];
assert.deepEqual(rows, [{ a: '1', b: 'x, "y"' }, { a: '2', b: '19" wheel' }, { a: '4', b: 'z' }]);
assert.equal(decode(Uint8Array.from([0xb0, 0xa1])), '가');
// The same avenue in Bupyeong is in the national grid, one in Andong in the central one. Numbers of neither are refused.
const close = (at, lat, lon, m) => { const [x, z] = xz(lon, lat); assert.ok(Math.hypot(at[0] - x, at[1] - z) < m, `${at} is not ${x}, ${z}`); };
close(gridPlace(1000000, 2000000), 38, 127.5, 1);
close(gridPlace(200000, 600000), 38, 127, 1);
for (const at of [[0, 0], [-5865414, 8297075], [213411, 1859473], [NaN, 1]]) assert.equal(gridPlace(...at), null);
const forest = { 지역X좌표: '352453.5026', 지역Y좌표: '441102.8091' };
assert.equal(TREE_ROWS.forest({ ...forest, 수종명: '은행나무' }).code, 1);
assert.equal(TREE_ROWS.forest({ ...forest, 수종명: '미분류' }), null, 'a tree of unknown species stays with the estimate');
const daegu = { 수목구분: '가로수', 수목유형: '교목', 수목경도: '128.5733283', 수목위도: '35.94735228', 수종: '중국단풍' };
assert.equal(TREE_ROWS.daegu(daegu).code, 2);
assert.equal(TREE_ROWS.daegu({ ...daegu, 수목유형: '관목' }), null);
assert.equal(TREE_ROWS.daegu({ ...daegu, 수목위도: '' }), null);

// 3. Reduced form: one tree listed twice counts once, and what is packed comes back
const listed = squares([{ x: 3, z: -4, code: 1 }, { x: 3.2, z: -4.1, code: 1 }, { x: 5, z: -6, code: 5 }, { x: 7, z: -7, code: 5 }, { x: 250012, z: 480007, code: 4 }]);
assert.equal(listed.trees, 4);
assert.deepEqual(unpackSquares(packSquares(listed.squares)), [{ x: 5, z: -5, code: 5 }, { x: 250015, z: 480005, code: 4 }]);

// 4. A road takes the species of the trees along each of its sides
const road = { half: 4, line: [0, 0, 200, 0], c: 3, bridge: 0 }, row = (z, x0, x1, code, step = 8) => { const out = []; for (let x = x0; x <= x1; x += step) out.push({ x, z, code }); return out; };
const wide = { ...road, half: 12 };
const both = roadTrees(wide, treeField([...row(14, 0, 200, 1), ...row(-14, 0, 200, 5)]));
assert.deepEqual(new Set(both.filter(p => p.z > 0).map(p => p.code)), new Set([1]));
assert.deepEqual(new Set(both.filter(p => p.z < 0).map(p => p.code)), new Set([5]));
assert.ok(both.every(p => Math.abs(p.z) > wide.half), 'no point on the carriageway');
const gap = roadTrees(wide, treeField([...row(14, 0, 80, 4), ...row(14, 140, 200, 4)]));
assert.ok(gap.some(p => p.code === NONE && p.x > 100 && p.x < 120), 'a gap in a surveyed row stays bare');
assert.ok(gap.every(p => p.z > 0), 'the other side was not surveyed');
assert.ok(!roadTrees(wide, treeField(row(14, 0, 40, 4))).some(p => p.code === NONE), 'a few trees do not make a road surveyed');
assert.deepEqual(roadTrees(wide, treeField(row(14 + REACH * 2, 0, 200, 1))), [], 'a row beyond reach belongs to another road');
for (const other of [{ bridge: 1 }, { c: 0 }, { c: 4 }]) assert.deepEqual(roadTrees({ ...wide, ...other }, treeField(row(14, 0, 200, 1))), []);

// 5. Tiles: encode, decode, a side road's gap does not hide a tree, corners of the grid
const made = createTiles();
for (const p of [{ x: -1, z: -1, code: 3 }, { x: 0, z: 0, code: 1 }, { x: 1, z: 1, code: NONE }, { x: 1, z: 2, code: NONE }, { x: 15999, z: 15999, code: 5 }, { x: 900, z: 40, code: NONE }]) made.add(p);
const packed = made.pack(), buffer = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
assert.deepEqual([...packed.keys()], ['-1_-1', '0_0']);
const at = decodeTrees(buffer(packed.get('0_0')));
assert.deepEqual([at(10, 10), at(15990, 15990), at(901, 41), at(4000, 4000)], [1, 5, 0, -1]);
assert.equal(decodeTrees(buffer(packed.get('-1_-1')))(-20, -3), 3);
assert.equal(decodeTrees(new ArrayBuffer(4)), null);
const later = Buffer.from(packed.get('0_0')); later.writeUInt16LE(9, 4);
assert.equal(decodeTrees(buffer(later)), null, 'a tile of another version is not read');

// 6. In the game: nothing before the place, one request per file, let go behind the player, a failure is tried again later
{
  const asked = [], fail = new Set(); let changes = 0;
  const survey = createSurvey({ changed: () => changes++, read: async f => { asked.push(f); if (fail.has(f)) throw Error('offline'); return f === 'index.json' ? { tiles: ['0_0', '3_0'] } : buffer(packed.get('0_0')); } });
  const settle = () => new Promise(r => setTimeout(r));
  assert.equal(asked.length, 0);
  survey.follow(8000, 8000, 0, false); await settle();
  assert.equal(asked.length, 0, 'a player in Seoul asks for nothing');
  survey.follow(8300, 8000); await settle();
  assert.deepEqual(asked, ['index.json', '0_0.bin']); assert.equal(changes, 1);
  assert.equal(survey.at(10, 10), 1); assert.equal(survey.at(40000, 10), -1);
  survey.follow(15500, 8000); await settle();
  assert.equal(asked.length, 2, 'no request for a tile the index does not name');
  survey.follow(16500, 8000); assert.deepEqual(survey.held(), ['0_0'], 'kept just across the edge');
  survey.follow(24000, 8000); assert.deepEqual(survey.held(), []);
  fail.add('3_0.bin'); survey.follow(56000, 8000); await settle(); await settle();
  survey.follow(56000, 8000, 1); await settle(); assert.equal(asked.filter(f => f === '3_0.bin').length, 1);
  fail.clear(); survey.follow(56000, 8000, 30); await settle(); assert.equal(asked.filter(f => f === '3_0.bin').length, 2);
  assert.deepEqual(survey.held(), ['3_0']);
  survey.dispose(); assert.deepEqual(survey.held(), []);
}

// 7. The files that ship: sources named, small, readable, no ground of the Seoul grid
const dir = 'public/data/regional-street-trees/', index = JSON.parse(readFileSync(dir + 'index.json'));
assert.deepEqual(index.sources, SOURCES.map(s => ({ name: s.name, page: pageOf(s), license: LICENSE, release: s.release })));
assert.deepEqual(readdirSync(dir).sort(), [...index.tiles.map(t => t + '.bin'), 'index.json'].sort());
let total = 0;
for (const id of index.tiles) {
  const size = statSync(dir + id + '.bin').size; total += size;
  assert.ok(size < 64 * 1024, id + ' ' + size);
  const code = decodeTrees(buffer(readFileSync(dir + id + '.bin'))), [gx, gz] = id.split('_').map(Number);
  // Check the file once per occupied 500 m chunk, still decoding every square.
  const checked = new Set();
  let known = 0;
  for (let i = 0; i < 640; i++) for (let j = 0; j < 640; j++) {
    const x = gx * TILE + i * 25 + 12, z = gz * TILE + j * 25 + 12, c = code(x, z);
    if (c < 0) continue;
    known++; assert.ok(c <= 5); assert.equal(tileId(x, z), id);
    const tx = Math.floor(x / 500), tz = Math.floor(z / 500), key = tx + ',' + tz;
    if (!checked.has(key)) {
      assert.ok(!seoulChunk(tx, tz), 'Seoul keeps its own grid: ' + key);
      checked.add(key);
    }
  }
  assert.ok(known > 0, id + ' is empty');
}
assert.ok(total < 1024 * 1024 && statSync(dir + 'index.json').size < 4096);
console.log(`[PASS] regional-street-tree-survey | ${index.tiles.length} tiles, ${total} B`);
