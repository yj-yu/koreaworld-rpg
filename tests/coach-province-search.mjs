import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decode, provincesFor, tagPlaces } from '../public/traffic-ext/bus-terminals-core.js';
import { coachMatcher, coachWords } from '../public/traffic-ext/coach-picker.js';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path + '.json', import.meta.url)));
const directory = read('data/bus-terminals/index');
const pages = new Map(directory.p.map(([slug, province]) =>
  [slug, decode(read('data/bus-terminals/' + slug), province)]));
const { s, r } = read('bus/coach/index');
const linked = new Set(r.flatMap(([, , calls]) => calls.length > 1 ? calls : []));
const formal = {
  부산: '부산광역시', 대구: '대구광역시', 인천: '인천광역시', 광주: '광주광역시',
  대전: '대전광역시', 울산: '울산광역시', 세종: '세종특별자치시', 경기: '경기도',
  강원: '강원특별자치도', 충북: '충청북도', 충남: '충청남도', 전북: '전북특별자치도',
  전남: '전라남도', 경북: '경상북도', 경남: '경상남도', 제주: '제주특별자치도',
};
const matchers = Object.entries(formal).map(([p, full]) => [p, coachMatcher(full)]);
let count = 0, addresses = 0;
const areas = new Set();
for (const id of linked) {
  // A stop can only use the provinces its own location requested.
  const [name, x, z] = s[id];
  const at = { name, x, z, kind: 'intercity' };
  const terminals = provincesFor(directory, [at]).flatMap(slug => pages.get(slug));
  const [place] = tagPlaces([at], terminals);
  if (!place.words) continue;
  const t = place.terminal;
  let [province, county] = t ? [t.prov, t.county.split(' ')[0]] : place.words.split(' ');
  if (province === '전남광주') province = county.endsWith('구') ? '광주' : '전남';
  if (province === '세종시') [province, county] = ['세종', '세종시'];
  if (!formal[province] || !county) continue;
  const text = coachWords(place, name, '시외버스', value => value);
  const full = formal[province];
  const address = t?.county || place.words.split(' ').slice(1).join(' ');
  if (address.includes(' ')) {
    const compact = address.replaceAll(' ', '');
    for (const query of [compact, province + compact, full + compact, full + ' ' + compact, compact + ' 시외버스']) {
      assert.ok(coachMatcher(query)(text), query + ' → ' + text);
    }
    addresses++;
  }
  for (const query of [full + ' ' + county, full + county, province + county]) {
    assert.ok(coachMatcher(query)(text), query + ' → ' + text);
  }
  for (const [p, matches] of matchers) assert.equal(matches(text), p === province, p + ' → ' + text);
  areas.add(province + county);
  count++;
}
assert.ok(count >= 600 && areas.size >= 170);
assert.ok(addresses >= 300);
console.log('[PASS] Provincial coach search', { count, districts: areas.size, addresses });

const query = (words, name = '정류소') => coachWords({ name, words, kind: 'intercity' }, name, '시외버스', s => s);
assert.ok(!coachMatcher('광주')(query('전남광주 나주시')));
assert.ok(!coachMatcher('전남')(query('전남광주 서구')));
assert.ok(!coachMatcher('광주광역시')(query('경기 광주시')));
assert.ok(coachMatcher('전라북도전주')(query('전북 전주시')));
assert.ok(coachMatcher('강원도 강릉시')(query('강원 강릉시')));
assert.ok(coachMatcher('경기도청')(query('', '경기도청')));
const jumunjin = query('강원 강릉시 주문진읍', '주문진');
assert.ok(coachMatcher('강원특별자치도강릉시주문진읍')(jumunjin));
assert.ok(!coachMatcher('경북강릉시주문진읍')(jumunjin));
assert.ok(!coachMatcher('강릉시주문진읍 고속버스')(jumunjin));
assert.ok(!coachMatcher('강릉시주문진읍')(query('강원 강릉시 교1동', '주문진읍')));
assert.ok(!coachMatcher('충주시칠금.금릉동')(query('충북 충주시 칠금X금릉동')));
assert.ok(coachMatcher('광주시경안동')(query('경기 광주시 경안동')));
assert.ok(!coachMatcher('광주광역시경안동')(query('경기 광주시 경안동')));
