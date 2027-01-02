// Two branches that each add entries to one list merge without losing or changing anything.
import assert from 'node:assert/strict';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { encodeHLOD } from '../src/chunk-format.js';
import { encode } from '../scripts/build-han-park-trees.mjs';
import { alignShaderKeys, GENERATED, groupOf, isSharedList, keepParts, mergeEntries, mergeJsonText, mergeShared, recountRegistry, PARK_TREES, SKYLINE, TABLE } from '../scripts/lib/json-merge.mjs';

const merge = (base, main, branch) => mergeJsonText(...[base, main, branch].map(v => typeof v === 'string' ? v : JSON.stringify(v)));
const list = (...ids) => ({ meta: ids.map(id => ({ id, h: 1 })) });
assert.deepEqual(JSON.parse(merge(list('a'), list('a', 'b'), list('a', 'c')).text), list('a', 'b', 'c'));
assert.deepEqual(JSON.parse(merge(list('a', 'b'), list('b'), list('a', 'b', 'c')).text), list('b', 'c'), 'an entry removed on main stays removed');
assert.equal(merge('{"a":-0}', '{"a":-0,"b":1.50}', '{"a":-0,"c":2}').text, '{"a":-0,"b":1.50,"c":2}', 'numbers keep their digits');
assert.deepEqual(merge({ a: { x: 1, y: 1 } }, { a: { x: 2, y: 1 } }, { a: { x: 1, y: 3 } }).text, '{"a":{"x":2,"y":3}}');
assert.deepEqual(merge({ a: 1 }, { a: 2 }, { a: 3 }).conflicts, ['/a'], 'two answers stay a conflict');
assert.deepEqual(merge({ a: 1 }, {}, { a: 3 }).conflicts, ['/a'], 'removed here, changed there');
assert.deepEqual(merge({ p: [1, 2] }, { p: [1, 3] }, { p: [2, 2] }).conflicts, ['/p'], 'plain lists are one value');
assert.deepEqual(JSON.parse(merge({ circles: [[1, 2]] }, { circles: [[1, 2], [3, 4]] }, { circles: [[1, 2], [5, 6]] }).text).circles, [[1, 2], [3, 4], [5, 6]]);
const files = (...paths) => ({ totalAssets: paths.length, assets: paths.map(path => ({ path })) });
assert.deepEqual(JSON.parse(merge(files('a'), files('a', 'b'), files('a', 'c', 'd')).text), files('a', 'b', 'c', 'd'));
// Header deltas cannot distinguish two new models from two fixes of the same old count.
assert.deepEqual(JSON.parse(merge(files('a'), files('a', 'b'), files('a', 'c')).text), files('a', 'b', 'c'));
const registry = (...paths) => {
  const assets = paths.map(path => ({ path, mode: path.startsWith('u') ? 'layer1-unit-arch' : 'layer1+layer2' }));
  const unitArchAssets = assets.filter(a => a.mode === 'layer1-unit-arch').length;
  return { totalAssets: paths.length, layer2Assets: paths.length - unitArchAssets, unitArchAssets, assets };
};
const checked = (...args) => {
  const { conflicts, text } = merge(...args);
  assert.deepEqual(conflicts, []);
  return JSON.parse(text);
};
const stale = { ...registry('a', 'b', 'c', 'u1'), totalAssets: 2, layer2Assets: 1 };
assert.deepEqual(checked(stale, registry('a', 'b', 'c', 'd', 'u1'), registry('a', 'b', 'c', 'u1')), registry('a', 'b', 'c', 'd', 'u1'));
assert.deepEqual(checked(registry('a'), registry('a', 'b', 'u1'), registry('a', 'c', 'u1', 'u2')), registry('a', 'b', 'c', 'u1', 'u2'));
assert.deepEqual(checked(registry('a', 'b', 'c', 'u1'), registry('a', 'b', 'u1'), registry('b', 'c', 'u1')), registry('b', 'u1'));
const change = bytes => ({ ...registry('a'), assets: [{ path: 'a', bytes }] });
assert.deepEqual(merge(change(1), change(2), change(3)).conflicts, ['/assets/#a/bytes']);
const clean = '{"totalAssets":1,"assets":[{"path":"a","x":-0},{"path":"b","x":1.50}]}\n';
assert.equal(recountRegistry(clean), clean.replace('Assets":1', 'Assets":2'));
for (const input of ['{', clean.replace('"b"', '"a"'), clean.replace(',"assets"', ', "assets"')]) {
  assert.equal(recountRegistry(input), input, 'do not rewrite broken or unfamiliar input');
}
for (const file of ['data/asset-watermark-registry.json', 'public/data/landmark-tree-clear.json', 'public/data/landmarks-meta.json', 'public/data/world-static.json', 'public/i18n/en.json',
  'public/chunks/manifest.json', 'public/data/arch-map/index.json', 'public/data/twin/validation.json', 'public/data/korea-atlas.json', 'public/data/worker-tables.json', 'data/real-shops.json', 'audit/inventory.json']) {
  assert.ok(isSharedList(file), file);
  const text = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  assert.ok(mergeJsonText(text, text, text).text === text, `${file} must come back byte for byte`);
}

// A prop height fix follows the same fixture across a re-bake, never its old list index.
{
  const file = 'public/chunks/bake.json';
  assert.ok(isSharedList(file));
  assert.ok(!isSharedList('public/chunks/1_2/bake.json'));
  const road = '[11,-0,8.5,-528,0.89,"road"]', moved = road.replace('8.5', '10.2');
  const tree = '[149,-19192.3,20.2,-14090.7,-0.01,0.95,1,0.87]', lifted = tree.replace('20.2', '21');
  const old = '[22,1,2,3,0,"street"]', added = '[8,2.00,-0,4,0.10,1.50]';
  const list = (...rows) => Buffer.from('[' + rows.join(',') + ']');
  const base = list(road, old, tree), heights = list(moved, old, lifted);
  const check = (base, a, b, expected) => {
    for (const [main, branch] of [[a, b], [b, a]]) {
      const { conflicts, data } = mergeShared(file, base, main, branch);
      if (expected) {
        assert.deepEqual(conflicts, []);
        assert.deepEqual(data, expected);
      } else {
        assert.ok(conflicts.length);
        assert.equal(data, undefined);
      }
    }
  };
  check(base, heights, list(tree, added, road), list(lifted, added, moved));
  check(base, heights, list(added, lifted, road), list(added, lifted, moved));
  check(list(old, road, old), list(old, moved, old), list(added, old, old, road), list(added, old, old, moved));
  check(base, list(moved, old, tree), list(road, old, lifted), heights);
  check(base, heights, list(road, added)); // a missing target cancels every edit
  check(base, heights, list(tree, road, road.replace('-0', '0.0')));
  check(list(road, road, tree), list(moved, road, tree), list(added, road, tree));
  for (const changed of [road.replace('8.5', '9'), road.replace('0.89', '1'), road.replace('road', 'street')]) {
    check(base, heights, list(tree, changed));
  }
  check(base, heights, list(road, tree.replace('0.95', '0.96')));
  check(base, list(moved, tree), list(tree, added, road)); // neither side changed only heights
  check(base, list(road.replace('8.5', '8.50'), old, tree), list(tree, added, road));
  for (const bad of ['[1,2,3,4]', '[1,2,3,4,5,6,7,8,9]', '[1,2,3,4,5,"other"]', '[1,02,3,4,5]', '[1,2,3,4,null]', '']) {
    check(base, heights, list(road, tree, bad));
  }
  check(base, heights, Buffer.from(base + '\n'));
  check(list(road, 'null'), list(moved, 'null'), list(road));
  check('{}', '{"a":1}', '{"b":2}'); // no generic object merge on this path
}

// A new metro line and an independent refresh of the rest of the atlas, in either order.
{
  const file = 'public/data/regional-names.json', real = readFileSync(file);
  const join = (...sides) => mergeShared(file, ...sides.map(s => typeof s === 'string' ? s : JSON.stringify(s)));
  const refuse = (...sides) => { const out = join(...sides); assert.ok(out.conflicts.length); assert.equal(out.data, undefined); };
  assert.ok(isSharedList(file) && !groupOf(file));
  assert.ok(mergeShared(file, real, real, real).data.equals(real));
  const city = ['A', 'city', 1, 2], rail = ['B', 'rail', 3, 4], market = ['C', 'market', 5, 6];
  const stop = ['D역', 'metro', 7.1, 8, [0, 1]], extra = ['D역', 'metro', 9, 10, [2]];
  const old = ['E', 'bus', 11, 12], next = ['E', 'bus', 16011, 12];
  const base = { bounds: [0, 0, 32000, 16000], names: [city, rail, market, stop, old], bus: ['0_0'] };
  const metro = { ...base, names: [city, rail, market, stop, extra, old] };
  const moved = ['B', 'rail', 23, 4];
  const rest = { ...base, names: [city, moved, market, stop, old, next], bus: ['0_0', '1_0'] };
  const both = { ...rest, names: [city, moved, market, stop, extra, old, next] };
  for (const [a, b] of [[metro, rest], [rest, metro], [both, metro]])
    assert.ok(join(base, a, b).data.equals(Buffer.from(JSON.stringify(both))));
  refuse(base, metro, { ...base, names: [city, rail, market, extra, old] });
  refuse(base, rest, { ...base, bus: rest.bus }); // even a change to just the tile index belongs to the rest
  refuse(base, rest, { ...base, names: [city, moved, market, stop, old] });
  for (const bad of [
    { ...base, bounds: [0, 0, 16000, 16000] }, { ...base, version: 2 }, { names: base.names, bus: base.bus, bounds: base.bounds },
    { ...base, bus: [] }, { ...base, bus: ['00_0'] }, { ...base, bus: ['1_0', '0_0'] }, { ...base, bus: ['tile'] },
    { ...base, names: [city, rail, market, ['D', 'other', 7, 8], stop, old] }, { ...base, names: [city, rail, market, stop] },
    { ...base, names: [city, market, rail, stop, old] }, { ...base, names: [city, rail, market, stop, old, extra] },
    { ...base, names: [city, rail, market, old] }, { ...base, names: [city, rail, market, stop, [...old, 1]] },
    { ...base, names: [city, rail, market, stop.slice(0, 4), old] }, { ...base, names: [city, rail, market, [...stop.slice(0, 4), ['0']], old] },
    { ...base, names: [city, rail, market, stop, ['E', 'bus', '11', 12]] }, JSON.stringify(base) + '\n', '<<<<<<<',
    JSON.stringify(base).replace('7.1', '7.10'), JSON.stringify(base).replace('{', '{"bus":[],'),
  ]) {
    refuse(bad, metro, rest);
    refuse(base, bad, metro);
    refuse(base, metro, bad);
  }
}

// The index of the chunks: totals and the fingerprint add up, entries without an id are compared whole, sorted tables stay sorted.
const hex = n => BigInt.asUintN(256, BigInt(n)).toString(16).padStart(64, '0');
const index = (n, sum, ...names) => ({ hlod: { blocks: n }, namedBuildings: names.map(name => [1, 2, 3, name]), stats: { signs: 10 * n }, playgroundsMeta: { inputSum: hex(sum) } });
assert.deepEqual(JSON.parse(merge(index(5, 7, 'a', 'b'), index(7, 9, 'a', 'm', 'b'), index(4, 3, 'a2', 'b', 'c')).text), index(6, 5, 'a2', 'm', 'b', 'c'));
assert.deepEqual(JSON.parse(merge(index(5, 7), index(5, 2), index(5, 3)).text), index(5, -2), 'the fingerprint wraps around');
assert.deepEqual(merge(index(5, 7, 'a'), index(5, 7, 'm'), index(5, 7, 'c')).conflicts, ['/namedBuildings'], 'both changed one entry');
assert.equal(merge({ k: { a: 1, d: 1 } }, { k: { a: 1, c: 1, d: 1 } }, { k: { a: 1, b: 1, d: 1 } }).text, '{"k":{"a":1,"b":1,"c":1,"d":1}}');
assert.equal(merge({ k: { d: 1, a: 1 } }, { k: { d: 1, a: 1, c: 1 } }, { k: { d: 1, a: 1, b: 1 } }).text, '{"k":{"d":1,"a":1,"c":1,"b":1}}');
const cover = (buildings, heightEstimated) => ({ coverage: { buildings, heightEstimated, heightSurveyedShare: Math.round((1 - heightEstimated / buildings) * 1e4) / 1e4 } });
assert.deepEqual(JSON.parse(merge(cover(100, 10), cover(110, 12), cover(90, 9)).text), cover(100, 11));
assert.equal(merge('[1,{"a":1}]', '[1,{"a":1,"b":2}]', '[1,{"a":3}]').text, '[1,{"a":3,"b":2}]', 'tables by place');
assert.deepEqual(mergeEntries(['x', 'x'], ['x', 'x', 'm'], ['x']), ['x', 'm'], 'equal entries are counted');

// The far skyline.
const block = (cx, h = 40) => ({ cx, cz: 0, w: 10, d: 10, h, r: 1, g: 2, b: 3, kind: 1, yaw: 0 });
const sky = (...blocks) => Buffer.from(encodeHLOD(blocks)), skyline = (...sides) => mergeShared(SKYLINE, ...sides);
const [a, b, c] = [block(0), block(100), block(200)];
const d = block(500);
assert.ok(skyline(sky(a, b, c, d), sky(a, block(100, 50), c, d, block(300)), sky(block(0, 60), b, d, block(400))).data.equals(sky(block(0, 60), block(100, 50), d, block(300), block(400))));
assert.equal(skyline(sky(a, b), sky(block(0, 50), b), sky(block(0, 60), b)).conflicts.length, 1, 'one block changed twice');
assert.equal(skyline(sky(a, b), sky(b), sky(block(0, 60), b)).conflicts.length, 1, 'removed here, changed there');
assert.equal(skyline(sky(a), sky(a, block(300)), sky(a, block(300.4, 60))).conflicts.length, 1, 'two new blocks on one spot');
assert.equal(skyline(sky(a), sky(a, b), sky(a, c).subarray(0, 50)).conflicts.length, 1, 'a damaged file');
const real = readFileSync(new URL('../' + SKYLINE, import.meta.url)), one = Buffer.from(real), two = Buffer.from(real);
one[12 + 24 * 9 + 20] ^= 1; two[12 + 24 * 20000 + 20] ^= 1;
const both = Buffer.from(one); both[12 + 24 * 20000 + 20] ^= 1;
assert.ok(skyline(real, one, two).data.equals(both), 'the real file, one colour changed on each side');

// Terrain: cells of both sides are kept, one cell changed in two ways is a conflict. The real files.
for (const [file, head] of [['public/chunks/height_4_3.bin', 16], ['public/chunks/terrain_overview.bin', 20]]) {
  assert.ok(isSharedList(file));
  const real = readFileSync(new URL('../' + file, import.meta.url));
  const cells = head === 16 ? real.readUInt16LE(12) ** 2 : real.readUInt16LE(16) * real.readUInt16LE(18);
  const end = head + 3 * cells;
  assert.ok(end <= real.length);
  if (end < real.length) {
    const altered = Buffer.from(real);
    altered[end + 6] ^= 1;
    assert.ok(mergeShared(file, real, real, altered).conflicts.length, 'never silently combine different surveys');
    const broken = real.subarray(0, -1);
    assert.ok(mergeShared(file, broken, broken, broken).conflicts.length, 'identical truncated detail is invalid');
  }
  const change = (...places) => { const b = Buffer.from(real); for (const [at, by = 1] of places) b[at] ^= by; return b; };
  const height = i => head + 2 * i, cover = i => head + 2 * cells + i;
  const land = (main, branch) => mergeShared(file, real, change(...main), change(...branch));
  assert.ok(land([[height(3)], [cover(9)]], [[height(4) + 1], [cover(8)]]).data.equals(change([height(3)], [cover(9)], [height(4) + 1], [cover(8)])));
  assert.ok(land([[height(3)]], [[height(3)], [cover(3)]]).data.equals(change([height(3)], [cover(3)])), 'the same answer twice');
  assert.deepEqual(land([[height(3)]], [[height(3) + 1]]).conflicts, ['(height of cell 3)'], 'both bytes belong to one height');
  assert.deepEqual(land([[cover(5)]], [[cover(5), 2]]).conflicts, ['(cover of cell 5)']);
  assert.equal(land([[6]], [[height(1)]]).conflicts.length, 1, 'another place or grid');
  assert.equal(mergeShared(file, real, real, real.subarray(0, -1)).conflicts.length, 1, 'a damaged file');
}

// Park trees: whole tiles, in the order of the script.
{
  const grove = (...tiles) => encode(tiles.map(([i, j, ...xs]) => ({ i, j, trees: xs.map(x => [i * 250 + x, 1, j * 250 + 5, 0, 4]) }))), trees = (...sides) => mergeShared(PARK_TREES, ...sides);
  const base = grove([-2, 1, 3], [0, 0, 1, 2], [4, 4, 9]);
  assert.ok(isSharedList(PARK_TREES));
  assert.ok(trees(base, grove([-3, 7, 1], [-2, 1, 3], [0, 0, 1], [4, 4, 9]), grove([-2, 1, 3, 8], [0, 0, 1, 2], [2, 1, 6])).data.equals(grove([-3, 7, 1], [-2, 1, 3, 8], [0, 0, 1], [2, 1, 6])));
  assert.deepEqual(trees(base, grove([-2, 1, 3], [0, 0, 1], [4, 4, 9]), grove([-2, 1, 3], [0, 0, 2], [4, 4, 9])).conflicts, ['(tile 0,0)']);
  assert.equal(trees(base, base, base.subarray(0, 20)).conflicts.length, 1, 'a damaged file');
  const real = readFileSync(new URL('../' + PARK_TREES, import.meta.url));
  assert.ok(trees(grove(), real, grove()).data.equals(real), 'the real file is read and written as it is');
}

// Files that scripts make from the lists: every made part is found in the real files, and only those parts are replaced.
for (const group of GENERATED) {
  for (const file of group.whole) assert.equal(groupOf(file), group);
  for (const [file, patterns] of Object.entries(group.parts)) {
    const text = readFileSync(file, 'utf8');
    assert.equal(keepParts(text, text, patterns), text, file);
    const other = text.replace(/(const cols = )\d+/, (_, a) => a + 7).replace(/( data-atlas-count>)\d+/g, (_, a) => a + 7).replace(/(atlas\.js\?v=)[a-f0-9]+/, (_, a) => a + 'abc').replace('const names = english ? [', 'const names = english ? ["x",');
    assert.notEqual(other, text, file);
    assert.equal(keepParts(other + '\nby hand', text, patterns), text + '\nby hand', file);
    assert.equal(keepParts('nothing made here', text, patterns), null, file);
  }
}
assert.ok(isSharedList('public/data/landmarks-meta.json') && !isSharedList('public/chunks/c_0_0.bin') && !groupOf('public/project/img/city-bus.png'));
// A base that git merged itself can carry conflict marks. That is a conflict, not a crash, whichever side it is.
{
  const good = '{\n  "a": 1\n}\n', bad = '<<<<<<<<< Temporary merge branch 1\n{\n  "a": 1\n}\n=========\n';
  for (const sides of [[bad, good, good], [good, bad, good], [good, good, bad]]) {
    const result = mergeJsonText(...sides);
    assert.equal(result.conflicts.length, 1);
    assert.equal(result.text, undefined);
  }
}
// Shader names line up with main's before a merge by lines; a file without one, or with one more or less, is left alone.
{
  const key = n => `x\nm.customProgramCacheKey = () => 'box-surface-${n}';\ny\n`;
  assert.deepEqual(alignShaderKeys(key(9), key(8), key(12)), [key(9), key(9), key(9)]);
  assert.deepEqual(alignShaderKeys(key(9), key(8), key(12).replace('x', 'z')), [key(9), key(9), key(9).replace('x', 'z')]);
  assert.equal(alignShaderKeys('x\n', 'x\n', 'y\n'), null);
  assert.equal(alignShaderKeys(key(9), key(8), key(12) + key(1)), null);
  assert.equal(alignShaderKeys(key(9), 'x\n', key(12)), null);
  assert.deepEqual(alignShaderKeys(key(9), key(8), key(12)), [key(9), key(9), key(9)], 'the same answer when asked again');
}
// The table of tests: neighbouring lines and new entries of both sides are kept, the same line changed twice is a conflict.
{
  const table = (...lines) => ['const t = [', ...lines.map(l => `  ${l},`), '];', 'run();', ''].join('\n'), merge = (...sides) => mergeShared(TABLE, ...sides);
  const base = table('a', 'b', 'c');
  assert.ok(isSharedList(TABLE));
  assert.equal(String(merge(base, table('a', 'b2', 'c'), table('a', 'b', 'c2')).data), table('a', 'b2', 'c2'));
  assert.equal(String(merge(base, table('a', 'b', 'c', 'd'), table('a', 'b', 'c', 'e')).data), table('a', 'b', 'c', 'd', 'e'));
  assert.equal(String(merge(base, table('a', 'b', 'c', 'd'), table('a', 'b', 'c', 'd', 'e')).data), table('a', 'b', 'c', 'd', 'e'), 'the same entry once');
  assert.equal(String(merge(base, table('a', 'c'), table('a', 'b', 'c', 'd')).data), table('a', 'c', 'd'), 'an entry that one side took out');
  assert.equal(merge(base, table('a', 'b2', 'c'), table('a', 'b3', 'c')).conflicts.length, 1);
  assert.ok(merge(base, base.replace('run();', 'one();\nrun();'), base.replace('run();', 'two();\nrun();')).conflicts.length, 'statements are not entries');
  const real = readFileSync(new URL('../' + TABLE, import.meta.url), 'utf8');
  assert.equal(String(merge(real, real, real).data), real);
  assert.equal(String(merge(real, real, real + '// end\n').data), real + '// end\n');
}
// Two northern survey pins interleave with existing rows. The browser
// search file appends the catalogue of sights and uses a trailing newline.
{
  const start = ['해안', 'Coast', 39, 128, 'p'], end = ['호수', 'Lake', 40, 127, 'p'];
  const a = ['농장', 'Farm', 40.581, 125, 'l'], b = ['부두', 'Pier', 38.7, 126, 'l'];
  const c = ['온실', 'Greenhouse', 40.582, 125, 'l'], site = ['정원', 'Garden', 41, 129, 'l', '청진시'];
  const old = [start, end], left = [start, a, c, end], right = [b, start, end];
  const pages = [['1234567890abcdef', 0, 1, -2, 318]];
  const next = [['00abcdef12345678', 0, 1, -2, 420]];
  const other = [['abcdef0123456789', 0, 1, -2, 621]];
  for (const file of ['public/north/atlas.bin', 'public/data/peninsula.json']) {
    const packed = file.endsWith('.bin');
    assert.ok(isSharedList(file));
    const pack = s => packed ? deflateRawSync(s) : Buffer.from(s + '\n');
    const encode = (places, extra = {}) => pack(JSON.stringify(packed ?
      { country: 'KP', places, pages, sites: [site], ...extra } :
      { cities: [], places: places.concat([site]), outline: 'M0 0', ...extra }).replace('40.581', '40.581000'));
    const decode = data => String(packed ? inflateRawSync(data) : data);
    const merge = (a, b) => mergeShared(file, encode(old), a, b);
    const take = (one, two, want) => {
      for (const [u, v] of [[one, two], [two, one]]) {
        const result = merge(u, v);
        assert.deepEqual(result.conflicts, []);
        assert.equal(decode(result.data), decode(want));
      }
    };
    const reject = (one, two) => {
      const result = merge(one, two);
      assert.ok(result.conflicts.length);
      assert.equal(result.data, undefined);
    };
    take(encode(left), encode(right), encode([b, start, a, c, end]));
    take(encode(left), encode([...old, b]), encode([...left, b]));
    for (const rows of [[start, b, end], [end, start], [end], [b, end], [a, ...old],
      [['농장', 'Yard', 41, 128, 'l'], ...old], [['림', 'Farm', 41, 128, 'l'], ...old],
      [['림', 'Grove', 40.581, 125, 'l'], ...old]]) reject(encode(left), encode(rows));
    reject(encode(left), encode(right, { cities: [1] }));
    reject(encode(left), Buffer.from('bad input'));
    reject(encode(left), Buffer.concat([encode(old), Buffer.from([0])]));
    reject(encode(left), pack('{"places":[],"places":[]}'));
    if (packed) {
      take(encode(left), encode(old, { pages: next }), encode(left, { pages: next }));
      reject(encode(left), encode(old, { country: 'KR' }));
      reject(encode(left), deflateRawSync(Buffer.alloc((4 << 20) + 1, 32)));
      reject(encode(left, { pages: next }), encode(right, { pages: other }));
      // Each page has its own file. An offset may change the size of the
      // first record without changing the order or the keys of later ones.
      const p = pages[0], r = next[0], q = ['deadbeef12345678', 3, -3, -2, 120, 1, -1, -6, 248];
      const s = ['d0dec0de12345678', 3, -3, -2, 116, 1, -1, -6, 244];
      const encodePages = (places, pages) => encode(places, { pages });
      const join = (l, r, original = [p, q]) =>
        mergeShared(file, encodePages(old, original), encodePages(left, l), encodePages(right, r));
      for (const [one, two] of [[[r, q], [p, s]], [[p, s], [r, q]]]) {
        const result = join(one, two);
        assert.deepEqual(result.conflicts, []);
        assert.equal(decode(result.data), decode(encodePages([b, start, a, c, end], [r, s])));
      }
      const refuse = (...sides) => {
        const result = join(...sides);
        assert.deepEqual(result.conflicts, ['/pages']);
        assert.equal(result.data, undefined);
      };
      refuse([r, q], [other[0], s]);
      refuse([r, q], [s, p]);
      refuse([r, q], [p]);
      refuse([r, q], [p, s, other[0]]);
      refuse([r, q], [p, [r[0], ...s.slice(1)]]);
      refuse([r, q], [p, [q[0], ...s.slice(1)]]);
      refuse([r, q], [p, [p[0], ...s.slice(1)]]);
      refuse([r, q], [p, [s[0], ...s.slice(5), ...s.slice(1, 5)]]);
      refuse([r, q], [p, [s[0], ...s.slice(1, 5)]]);
      for (const [index, value] of [[0, 'bad'], [0, 9], [1, 2], [2, 7], [3, -1], [4, 0],
        [4, 246], [4, 244], [4, 1.2], [6, '-1'], [7, null], [8, 2 ** 54]]) {
        const broken = s.slice();
        broken[index] = value;
        refuse([r, q], [p, broken]);
      }
      const duplicate = [q[0], ...p.slice(1)];
      refuse([r, duplicate], [p, [s[0], ...p.slice(1)]], [p, duplicate]);
    } else {
      reject(encode(left), encode(old, { places: [...old, site, b] }));
    }
  }
  assert.ok(!isSharedList('public/north/p_1234567890abcdef.bin'));
}
console.log('[PASS] json merge');
