import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { FOOD_DATA } from '../public/journey/food-data.js';
import { createCityCore } from '../public/journey/city-core.js';
import { CITY_DATA } from '../public/journey/city-data.js';
import { districtQuery } from '../public/journey/district-tour-core.js';
import { openDistrictTours } from '../public/journey/district-tour-directory.js';
import { openWalks } from '../public/journey/district-walk-directory.js';
import { loadWalks, nearbyWalkProvince } from '../public/journey/district-walk-core.js';
import { districtRows } from '../public/journey/district-tour-data.js';
import { walkRows } from '../public/journey/district-walk-data.js';
import { englishSite, nearestProvince, provinces } from '../public/journey/heritage-directory-core.js';
import { createTourCore, REACH_M } from '../public/journey/tour-core.js';
import { tourCatalog } from '../public/journey/tour-catalog.js';
import { resolveDistrict } from '../public/journey/district-tour-core.js';
import { firstCourses } from '../scripts/journey/district-walk-bake.mjs';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';

const cities = CITY_DATA.cities, first = firstCourses(), rows = walkRows();
const dict = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const context = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 },
  baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } },
  URL, fetch: () => win.__i18nDict });
vm.runInContext(readFileSync(new URL('../public/i18n/i18n.js', import.meta.url), 'utf8'), context);
await win.__i18n.enable();
const assertEnglish = text => assert.doesNotMatch(text, /[가-힣]/);
const requests = [];
globalThis.fetch = async url => {
  requests.push(url.pathname);
  return { ok: true, json: async () => JSON.parse(readFileSync(url)) };
};
const walks = [];
for (const [province] of provinces) {
  const local = rows.filter(([id]) => id.startsWith(province + ' '));
  walks.push(...await loadWalks(local, cities, toWorld));
}
const englishName = text => englishSite(text, win.__i18n);
const initialsOf = text => text.replace(/[가-힣]/g, ch =>
  'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[ch.normalize('NFD').charCodeAt(0) - 0x1100]);
const checkStops = (id, city, stops, names, translate) => {
  for (const name of names) {
    for (const query of [id + name, initialsOf(id + name), id + initialsOf(name),
      translate(id) + ' ' + translate(name), id + ' ' + translate(name)]) {
      assert.ok(districtQuery(query, translate)(id, city, stops), query);
    }
  }
};
for (const row of districtRows()) {
  const city = cities.find(c => c.id === row[0]);
  checkStops(city.id, city.name, row, row.slice(1).map(stop => stop[0]), win.__i18n.en);
}
for (const route of walks) {
  checkStops(route.district, route.city, route.stops, route.stops.map(stop => stop.name), englishName);
}
for (const route of walks) {
  for (const stop of route.stops) {
    assertEnglish(englishSite(stop.name, win.__i18n));
    const toast = '🏆 ' + route.city + ' 시티 투어 한 바퀴 완주! ' + stop.name +
      '까지 ' + route.stops.length + '곳 +30 XP, 1,000원';
    // Place-name fallback intentionally appends the original name in parentheses.
    const translated = win.__i18n.tr(toast);
    assert.match(translated, /city tour complete/i);
    assertEnglish(translated.replace(' (' + stop.name + ')', ''));
  }
}

class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.value = ''; }
  appendChild(el) { this.children.push(el); el.parent = this; }
  setAttribute(name, value) { this[name] = value; }
  querySelectorAll(tags) { return this.all().filter(el => tags.split(',').includes(el.tag)); }
  replaceChildren() { this.children = []; }
  showModal() { this.open = true; }
  close() { this.open = false; this.onclose(); }
  remove() { this.parent.children = this.parent.children.filter(e => e !== this); }
  all(tag) { return this.children.flatMap(c => [c, ...c.all()]).filter(e => !tag || tag === e.tag); }
}
const body = new Element('body');
globalThis.document = { body, getElementById: id => body.children.find(e => e.id === id),
  createElement: tag => new Element(tag) };
const clicked = [], marks = [], tick = () => new Promise(resolve => setImmediate(resolve));
const options = { cities, position: { x: 0, z: 0 }, toXZ: toWorld, beginCircuit: route => clicked.push(route),
  mark: (...args) => marks.push(args) };
const district = new Set(districtRows().map(row => row[0]));
const bases = [...first].filter(([id]) => !district.has(id)).map(([id, stops]) => ({ id, stops }));

const text = element => element.all().map(e => e.textContent).filter(Boolean).join(' ');
const core = createCityCore(CITY_DATA, toWorld, {}, FOOD_DATA);
const guess = p => nearestProvince(core.cities, p, core.cityAt);
const actual = p => nearbyWalkProvince(p) || guess(p);
globalThis.window = {};
// A city tour and its district circuit can both unlock the same walk.
// Test with the real catalogue because the fallback fixtures omit overlaps.
for (const paused of ['district', 'city', 'both', 'none']) {
  const id = '경기 고양시';
  const tour = createTourCore(tourCatalog(cities, toWorld), {});
  const circuit = resolveDistrict('district:' + id, cities, toWorld);
  const city = tour.byId(id);
  const pause = route => {
    tour.start(route.id, route);
    tour.step(route.stops[0].x, route.stops[0].z);
    tour.stop();
    assert.deepEqual(tour.progress(route.id), [route.stops[0].name]);
  };
  if (paused === 'district' || paused === 'both') pause(circuit);
  if (paused === 'city' || paused === 'both') pause(city);
  openWalks({ ...options, beginCircuit: r => tour.startIfIdle(r.id, r) }, { tour }, '경기');
  await tick();
  const dialog = body.children[0], query = dialog.all('input')[0];
  query.value = id;
  query.oninput();
  dialog.all('button').find(b => b.textContent === '첫 코스 시작').onclick();
  const expected = paused === 'district' ? circuit : city;
  assert.equal(tour.active.id, expected.id);
  assert.equal(tour.next().stop.name, expected.stops[paused === 'none' ? 0 : 1].name);
  if (paused === 'both') assert.deepEqual(tour.progress(circuit.id), [circuit.stops[0].name]);
}

let corrected = 0;
for (const { district, stops } of walks) {
  const province = district.split(' ')[0];
  for (const stop of stops) {
    assert.equal(actual(stop), province, stop.name);
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      const point = r => ({ x: stop.x + r * Math.cos(angle), z: stop.z + r * Math.sin(angle) });
      assert.equal(actual(point(REACH_M - 0.01)), province, stop.name);
      const outside = point(REACH_M + 0.01);
      assert.equal(actual(outside), guess(outside), stop.name);
    }
    if (guess(stop) === province) continue;
    corrected++;
    // Verify the actual selector and pack fetch, including an explicit choice
    // from the parent district guide that differs from the current province.
    for (const selected of ['', guess(stop)]) {
      requests.length = 0;
      openWalks({ ...options, cities: core.cities, position: stop },
        { core, tour: createTourCore(bases, {}) }, selected);
      await tick();
      const view = body.children[0];
      const expected = selected || province;
      const pack = provinces.find(([p]) => p === expected)[2].pathname.split('/').at(-1);
      assert.equal(view.all('select')[0].value, expected);
      assert.equal(requests.length, 1);
      assert.ok(requests.every(path => path.endsWith('/walk-local/' + pack)));
      assert.ok(view.all('article').length);
      if (!selected && stop === stops[0]) assert.ok(text(view.all('article')[0]).includes(district));
      view.close();
    }
  }
}
assert.ok(corrected > 0, 'exercise border stops');
console.log('[PASS] local walk province selection', { corrected });

for (const english of [false, true]) {
  const fixture = walks.find(r => r.stops.length === 3 && district.has(r.district) === english);
  const province = fixture.district.split(' ')[0];
  const original = (english ? 'district:' : '') + fixture.district;
  globalThis.window = english ? win : {};
  const cd = { tour: createTourCore(bases, {}) };
  const label = s => english ? dict[s] : s;
  const button = (scope, name) => scope.all('button').find(e => e.textContent === label(name));
  requests.length = 0;
  openDistrictTours(options, cd);
  const source = body.children[0];
  assert.equal(requests.length, 0);
  source.all('select')[0].value = province;
  const oldSearch = source.all('input')[0];
  await button(source, '숨은 산책 코스').onclick();
  await tick();
  assert.equal(body.children.length, 1);
  assert.equal(oldSearch.oninput, null);
  assert.equal(source.children.length, 0);
  assert.equal(source.onclose, null);
  assert.equal(source.onkeydown, null);
  const directory = body.children[0];
  assert.equal(directory.id, 'district-walk-directory');
  assert.equal(requests.length, 1);
  const query = directory.all('input')[0];
  query.value = fixture.district + ' ' + fixture.stops[0].name;
  query.oninput();
  assert.equal(directory.all('article').length, 1);
  query.value = fixture.district;
  query.oninput();
  assert.equal(directory.all('article').length, 1);
  if (english) assertEnglish(text(directory));
  assert.ok(!button(directory, '산책 시작'));
  button(directory, '첫 코스 시작').onclick();
  assert.equal(clicked.at(-1).id, original);
  assert.equal(body.children.length, 0);
  cd.tour.saved.done[original] = 123;
  const open = async () => {
    openWalks(options, cd, province);
    await tick();
    const d = body.children[0];
    assert.ok(d.all('article').length <= 3);
    const search = d.all('input')[0];
    search.value = fixture.district;
    search.oninput();
    return d;
  };
  const ready = await open();
  button(ready, '산책 시작').onclick();
  assert.equal(clicked.at(-1).id, fixture.id);
  cd.tour.startIfIdle(fixture.id, fixture);
  cd.tour.step(fixture.stops[0].x, fixture.stops[0].z);
  cd.tour.stop();
  const paused = await open();
  assert.ok(button(paused, '산책 이어가기'));
  button(paused, '다음 지점 표시').onclick();
  assert.equal(marks.at(-1)[2], fixture.stops[1].name);
  // Reject an obsolete start button after another action completed the walk.
  const stale = await open();
  cd.tour.saved.done[fixture.id] = 456;
  button(stale, '산책 이어가기').onclick();
  assert.equal(stale.open, true);
  assert.ok(!button(stale, '산책 이어가기'));
  const oldControls = stale.querySelectorAll('button,input,select');
  assert.ok(oldControls.some(el => el.onclick));
  stale.close();
  assert.equal(stale.children.length, 0);
  assert.ok(oldControls.every(el => !el.onclick && !el.oninput && !el.onchange));
  assert.equal(body.children.length, 0);
}
console.log('[PASS] hidden walk directory, preview, labels, progress, navigation and stale buttons');
