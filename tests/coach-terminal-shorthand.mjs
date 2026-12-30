import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { coachMatcher, coachWords } from '../public/traffic-ext/coach-picker.js';
import { decode, provincesFor, tagPlaces } from '../public/traffic-ext/bus-terminals-core.js';
import { shortStop } from '../public/traffic-ext/bus-net.js';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path + '.json', import.meta.url)));
const index = read('data/bus-terminals/index');
const pages = new Map(index.p.map(([id, province]) => [id, decode(read('data/bus-terminals/' + id), province)]));
const { s, r } = read('bus/coach/index');
const destinations = new Set(r.flatMap(([, , calls]) => calls.slice(1)));
const rows = [...destinations].map(id => {
  const [name, x, z] = s[id], stop = { name, x, z, kind: 'intercity' };
  const [place] = tagPlaces([stop], provincesFor(index, [stop]).flatMap(page => pages.get(page)));
  const text = coachWords(place, shortStop(name), '시외버스', value => value);
  return { id, name, text, terminal: place.terminal };
});

// Probe every destination, including homonyms and distinct terminals of
// the same city. A new hit must be justified by that stop's own title.
const names = new Set(rows.map(p => p.name));
for (const suffix of ['터미널', '버스터미널']) {
  const found = new Set(), provinces = new Set(), areas = new Set();
  for (const name of names) {
    const query = name + suffix, match = coachMatcher(query);
    for (const p of rows) {
      if (p.text.includes(query)) { assert.ok(match(p.text)); continue; }
      if (!match(p.text)) continue;
      assert.equal(p.name, name, query + ' → ' + p.text);
      const t = p.terminal;
      assert.ok(t && [t.name, ...t.also].some(n => n.startsWith(name) && n.includes('터미널')), p.text);
      if (t.prov === '서울') continue;
      found.add(p.id);
      provinces.add(t.prov);
      areas.add(t.prov + ' ' + t.county.split(' ')[0]);
    }
  }
  const routes = r.filter(([, , calls]) => calls.slice(1).some(i => found.has(i)));
  assert.ok(found.size >= 180 && provinces.size >= 13 && areas.size >= 120 && routes.length >= 2300);
  console.log(suffix, { stops: found.size, provinces: provinces.size, districts: areas.size, routes: routes.length });
}

const gangneung = rows.find(p => p.name === '강릉').text;
for (const query of ['강릉터미널', '강릉버스터미널', '강원도 강릉터미널', '강릉터미널 ㄱㄹㅅ', '강릉터미널'.normalize('NFD')]) {
  assert.ok(coachMatcher(query)(gangneung), query);
}
for (const query of ['강릉터미널 경기도', '강원터미널', '강릉고속터미널', '강릉터미널 고속버스', '강릉.*터미널']) {
  assert.ok(!coachMatcher(query)(gangneung), query);
}
const match = coachMatcher('강릉터미널');
assert.ok(!match('강릉 시외버스 강원 강릉시'));
assert.ok(!match('강릉 시외버스 강릉북부터미널 강원 강릉시'));
assert.ok(!match('주문진 시외버스 주문진 버스 터미널 강원 강릉시'));
assert.ok(!match('강릉고속버스터미널 고속버스 강릉시외버스터미널 강원 강릉시'));
assert.ok(match('강릉 Gangneung 시외버스 Intercity bus 강릉시외버스터미널 강원 강릉시'));
