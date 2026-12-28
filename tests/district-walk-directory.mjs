import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { CITY_DATA } from '../public/journey/city-data.js';
import { openDistrictTours } from '../public/journey/district-tour-directory.js';
import { openWalks } from '../public/journey/district-walk-directory.js';
import { loadWalks } from '../public/journey/district-walk-core.js';
import { districtRows } from '../public/journey/district-tour-data.js';
import { walkRows } from '../public/journey/district-walk-data.js';
import { englishSite, provinces } from '../public/journey/heritage-directory-core.js';
import { createTourCore } from '../public/journey/tour-core.js';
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
  await button(source, '숨은 산책 코스').onclick();
  await tick();
  assert.equal(body.children.length, 1);
  const directory = body.children[0];
  assert.equal(directory.id, 'district-walk-directory');
  assert.ok(requests.length > 0 && requests.length <= 2);
  const query = directory.all('input')[0];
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
  stale.close();
  assert.equal(body.children.length, 0);
}
console.log('[PASS] hidden walk directory, preview, labels, progress, navigation and stale buttons');
