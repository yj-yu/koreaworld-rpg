import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { romanizeKo } from '../src/road-name-roman.js';
import { districtKey, kinds, queryPlan } from '../public/app-ext/nature-query.js';
import { selectNature, lookupNature } from '../public/app-ext/nature-search.js';

const plan = s => queryPlan(s, romanizeKo);
const opts = { romanizeKo, xz:(lat,lon) => [lon,lat], distance:() => 0 };
const root = new URL('../public/data/nature-search/', import.meta.url);
const examples = new Set(), errors = [];
// Exercise cold district lookup without ES2022 methods on older WebViews.
const { hasOwn } = Object, arrayAt = Array.prototype.at, stringAt = String.prototype.at;
let english, korean;
try {
  Object.hasOwn = Array.prototype.at = String.prototype.at = undefined;
  english = search('peaks in Goseong County, Gangwon-do');
  korean = search('강원 고성군산봉우리');
} finally {
  Object.hasOwn = hasOwn;
  Array.prototype.at = arrayAt;
  String.prototype.at = stringAt;
}
assert.ok(english.length > 0);
assert.deepEqual(english, korean);

let places = 0;
for (const file of readdirSync(root)) {
  const page = JSON.parse(readFileSync(new URL(file,root)));
  for (const [key, group] of Object.entries(page[1])) {
    if (!key.includes('/')) continue;
    const entries = JSON.parse(group);
    places += entries.length;
    for (const [,,area,kind] of entries) {
      const district = page[0][area].split(' ').at(-1);
      const label = kinds[kind];
      const ambiguous = district.length === 2 && label.length === 1;
      const query = (ambiguous ? page[0][area].split(' ')[0] + ' ' : '') + district + label;
      if (examples.has(query)) continue;
      examples.add(query);
      const spaced = plan(district + ' ' + kinds[kind]);
      if (plan(query)?.key !== key) errors.push(query);
      if (district.endsWith('군') || district.endsWith('시')) {
        const stem = districtKey(district, romanizeKo);
        const suffix = district.endsWith('군') ? ' County' : ' City';
        if (plan(stem + suffix + ' ' + kind)?.key !== key) errors.push(stem + suffix + ' ' + kind);
      }
      assert.equal(spaced.key, key);
    }
  }
}
assert.deepEqual(errors, []);
assert.ok(places > 33000 && examples.size > 1200);
for (const name of ['동구산', '동구섬']) assert.equal(plan(name).key, '동구');

// The same district name exists on both coasts. An explicit province
// must constrain the result, including in reverse-order English searches.
function search(query) {
  const p = plan(query);
  const page = JSON.parse(readFileSync(new URL(p.page + '.json',root)));
  return selectNature(page, p, opts);
}
for (const [ko, en] of [['강원', 'Gangwon-do'], ['경남', 'Gyeongsangnam-do']]) {
  const expected = search(ko + ' 고성군 산');
  assert.ok(expected.length > 0);
  for (const query of [ko + ' 고성군산봉우리', en + ' Goseong County peaks',
    'peaks in Goseong County, ' + en, 'Goseong-gun peaks ' + en]) {
    assert.deepEqual(search(query), expected, query);
  }
}
assert.notDeepEqual(search('강원 고성군산'), search('경남 고성군산'));
assert.equal(search('경남 고성군해수욕장').length, 0);
assert.deepEqual(search('Jeju City beaches'), search('제주시 해변'));
assert.deepEqual(search('islands in Sinan County'), search('신안군 섬'));
for (const q of ['가평군캠핑', '양구군고개입구', '고성해변', '미등록군저수지', 'Jeju County beaches',
  'Goseong City peaks', 'Goseong County beach club', 'beaches near Goseong County']) {
  assert.ok(!plan(q)?.kind, q);
}
const realFetch = globalThis.fetch;
try {
  const requests = [];
  globalThis.fetch = async url => {
    requests.push(url);
    return new Response(readFileSync(new URL(url.split('/').pop(),root)));
  };
  const result = await lookupNature('islands in Sinan County, Jeonnam', opts);
  assert.deepEqual(result, search('전남 신안군 섬'));
  assert.ok(result.length > 0);
  assert.deepEqual(requests, ['data/nature-search/' + plan('전남 신안군 섬').page + '.json']);
} finally {
  globalThis.fetch = realFetch;
}
console.log({places, categories:examples.size});
