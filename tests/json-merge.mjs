// Two branches that each add entries to one list merge without losing or changing anything.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GENERATED, groupOf, isSharedList, keepParts, mergeJsonText } from '../scripts/lib/json-merge.mjs';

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
for (const file of ['data/asset-watermark-registry.json', 'public/data/landmark-tree-clear.json', 'public/data/landmarks-meta.json', 'public/data/world-static.json', 'public/i18n/en.json']) {
  const text = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  assert.ok(mergeJsonText(text, text, text).text === text, `${file} must come back byte for byte`);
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
assert.ok(isSharedList('public/data/landmarks-meta.json') && !isSharedList('public/chunks/manifest.json') && !groupOf('public/project/img/city-bus.png'));
// A base that git merged itself can carry conflict marks. That is a conflict, not a crash, whichever side it is.
{
  const good = '{\n  "a": 1\n}\n', bad = '<<<<<<<<< Temporary merge branch 1\n{\n  "a": 1\n}\n=========\n';
  for (const sides of [[bad, good, good], [good, bad, good], [good, good, bad]]) {
    const result = mergeJsonText(...sides);
    assert.equal(result.conflicts.length, 1);
    assert.equal(result.text, undefined);
  }
}
console.log('[PASS] json merge');
