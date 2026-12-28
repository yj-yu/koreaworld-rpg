import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import vm from 'node:vm';
import { treeProvinces, treeRows, treeSearch, treeWalk } from '../public/journey/tree-directory-core.js';
import { englishSite, provinceLoader } from '../public/journey/heritage-directory-core.js';
import { checkRegisterRow } from '../scripts/journey/tree-register.mjs';
import { toWorld, pointGrid } from '../scripts/heritage-kr/ground.mjs';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url), 'utf8');
const dict = JSON.parse(read('i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' },
  MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(read('i18n/i18n.js'), ctx);
await win.__i18n.enable();
for (const [, key] of read('journey/tree-directory.js').matchAll(/'([가-힣][^']+)'/g)) assert.ok(dict[key], key);

const probe = { province: '경상북도', county: '안동시', town: '풍산읍', village: '마을리',
  species: '느티나무', use: '정자목', age: '145', height_m: '20.1',
  girth_cm: '321', count: '1', lat: '36.57', lon: '128.57' };
assert.equal(checkRegisterRow(probe).district, '안동시');
for (const [why, change] of [
  ['category', { count: '2' }], ['category', { use: '희귀목' }], ['category', { species: '' }],
  ['region', { county: '포항시' }], ['region', { lon: '0' }], ['locality', { town: '' }],
  ['measure', { girth_cm: '1300' }], ['measure', { height_m: '0' }], ['measure', { age: 'NaN' }],
]) assert.equal(checkRegisterRow({ ...probe, ...change }), why);

const position = { x: 0, z: 0 };
const names = new Set(), districts = new Set(), species = new Set(), grid = pointGrid();
let starts = 0, largest = 0;
assert.equal(treeProvinces.length, 9);
for (const [province, , address] of treeProvinces) {
  const src = readFileSync(address);
  largest = Math.max(largest, gzipSync(src).length);
  assert.ok(src.length < 100000);
  const payload = JSON.parse(src);
  const decode = p => treeRows(p, province, position, toWorld);
  const rows = decode(payload);
  assert.throws(() => decode({ ...payload, province: '' }));
  assert.throws(() => decode({ ...payload, v: 2 }));
  assert.throws(() => decode({ ...payload, rows: [[...payload.rows[0].slice(0, 9), 0]] }));
  const search = treeSearch(rows, s => englishSite(s, win.__i18n));
  for (const [i, row] of rows.entries()) {
    assert.ok(!names.has(province + row.name), row.name);
    names.add(province + row.name);
    districts.add(province + row.district);
    species.add(row.species);
    assert.ok(dict[row.species], row.species);
    assert.ok(dict[row.use], row.use);
    assert.doesNotMatch(search.name(row), /[가-힣]/, row.name);
    assert.equal(grid.near(row.x, row.z, 100).length, 0, row.name);
    grid.add(row.x, row.z, row);
    assert.ok(!i || row.distance >= rows[i - 1].distance);
    const walk = treeWalk(row);
    assert.equal(walk[0].tree, row);
    assert.equal(walk[0].metres, 0);
    assert.equal(new Set(walk.map(step => step.tree)).size, walk.length);
    for (const step of walk.slice(1)) {
      assert.equal(step.tree.district, row.district);
      assert.ok(step.metres >= 100 && step.metres <= 1500);
    }
  }
  const nearby = search.find({ nearby: true });
  assert.ok(nearby.length && nearby.every(row => row.near.length));
  starts += nearby.length;
  const first = nearby[0];
  const criteria = { district: first.district, species: first.species, nearby: true };
  assert.ok(search.find({ ...criteria, query: first.locality }).includes(first));
  assert.ok(search.find({ ...criteria, query: search.name(first).toUpperCase() }).includes(first));
  for (const order of ['age', 'height', 'girth']) {
    const sorted = search.find({ order });
    assert.ok(sorted.every((row, i) => !i || row[order] <= sorted[i - 1][order]));
  }
}
assert.ok(largest <= 24576 && names.size >= 3200 && starts >= 1000 && districts.size >= 130 && species.size >= 18);

// Use the tree sources, ignore an obsolete late response and cancel on close.
const requests = [], results = [];
const controller = new AbortController();
const load = provinceLoader(controller.signal, (url, { signal }) =>
  new Promise(resolve => requests.push({ url, signal, finish: () => resolve({ ok: true, json: () => url }) })), treeProvinces);
const open = index => load(treeProvinces[index][0], url => results.push(url), assert.fail);
const a = open(0), b = open(1);
assert.ok(requests[0].signal.aborted);
requests[1].finish();
requests[0].finish();
await Promise.all([a, b]);
const c = open(2);
controller.abort();
assert.ok(requests[2].signal.aborted);
requests[2].finish();
await c;
assert.deepEqual(results, [treeProvinces[1][2]]);
console.log(names.size, 'trees,', starts, 'walk starts,', districts.size, 'municipalities,', largest, 'maximum gzip bytes');
