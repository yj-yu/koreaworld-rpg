import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shortStop } from '../public/traffic-ext/bus-net.js';
import { decode, tagPlaces } from '../public/traffic-ext/bus-terminals-core.js';
import { coachMatcher, coachWords } from '../public/traffic-ext/coach-picker.js';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path + '.json', import.meta.url), 'utf8'));
const terminals = read('data/bus-terminals/index').p.flatMap(([slug, prov]) =>
  decode(read('data/bus-terminals/' + slug), prov));
const index = read('bus/coach/index');
const rows = tagPlaces(index.s.map(([name, x, z]) => ({ name, x, z })), terminals);
const linked = new Set(index.r.flatMap(([, , calls]) => calls.length > 1 ? calls : []));
const districts = new Set();
let count = 0;
for (const i of linked) {
  const p = rows[i], t = p.terminal;
  if (!t?.county || t.prov === '서울') continue;
  const district = t.county.split(/\s+/)[0];
  districts.add(t.prov + ' ' + district);
  const short = shortStop(p.name);
  const text = coachWords({ ...p, kind: 'intercity' }, short, '시외버스', s => s);
  for (const query of [district + ' ' + short, short + '  ' + district, p.name.normalize('NFD'), t.name, ...t.also]) {
    assert.ok(coachMatcher(query)(text), JSON.stringify({ query, text }));
  }
  count++;
}
assert.ok(districts.size >= 150 && count >= 390);
console.log('Non-Seoul destination queries checked', districts.size, 'districts,', count, 'stops');

const jumunjin = coachWords({ name: '주문진', words: '강원 강릉시 주문진읍', kind: 'intercity' },
  'Jumunjin', 'Intercity bus', () => 'Gangneung-si');
for (const query of ['강릉시 ㅈㅁㅈ', '   ', 'ㅅㅇㅂㅅ 주문진', 'JUMUNJIN gangNeung', '강원 INTERCITY']) {
  assert.ok(coachMatcher(query)(jumunjin), query);
}
for (const query of ['주문진 고흥', '주문진 고속버스', 'ㄱㅇㅂㅅ', '.*', '[', '?']) {
  assert.ok(!coachMatcher(query)(jumunjin), query);
}
assert.ok(coachMatcher('진주(개양)')('진주(개양)'));
assert.ok(coachMatcher('ㄱㄲ')('깋까'));
assert.ok(!coachMatcher('ㄱㄱ')('깋까'));
assert.ok(coachMatcher('ㅍㅎ')('핗힣'));
