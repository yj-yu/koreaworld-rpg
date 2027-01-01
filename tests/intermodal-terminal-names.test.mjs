import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import test from 'node:test';
import { stationList, picker } from '../public/phone/intermodal/views.js';
import { terminalNames } from '../tools/intermodal/terminal-names.mjs';
import { O } from '../scripts/lib/korea-cells.mjs';

globalThis.document = { baseURI: 'https://offline.invalid/' };
const { match } = await import('../public/phone/phone.js');
delete globalThis.document;
const data = JSON.parse(readFileSync(new URL('../public/data/intermodal/directory.json', import.meta.url)));
const ui = {
  match, norm: s => s.toLowerCase().replace(/\s+/g, ''), nm: s => s,
  P: { x: 147706, z: 232593 }, esc: String, note: String
};
const list = stationList(data, ui);
const ids = html => Array.from(html.matchAll(/data-stop="(\d+)"/g), m => Number(m[1]));
const search = (text, from = -1, count = 12) => picker(list, { text, from, count, pick: 'to' }, ui, data.coachNames);
const station = (name, x) => list.find(s => s.name === name && s.x === x).id;

test('Muan and Gangjin: match the right kerb even when a namesake is closer', () => {
  const jeonnam = station('무안', -44079), miryang = station('무안', 147706);
  assert.deepEqual(ids(search('무안 여객자동차 터미널')), [jeonnam]);
  assert.deepEqual(ids(search('무안터미널')), [jeonnam]);
  assert.deepEqual(ids(search('무안여객자동차터미널', jeonnam)), []);
  assert.equal(ids(search('무안'))[0], miryang);
  assert.ok(ids(search('무안')).includes(jeonnam));
  assert.equal(list[ids(search('강진공용버스터미널'))[0]].name, '전북강진');
  assert.equal(list[ids(search('강진버스여객터미널'))[0]].name, '강진');
  assert.equal(list[ids(search('중마버스터미널'))[0]].name, '동광양');
  assert.deepEqual(ids(search('안양시의 시외버스')), []);
  assert.deepEqual(ids(search('무안고속버스터미널')), []);
});

test('every packed facility name reopens its original ID without adding stations', () => {
  const { forms, codes } = data.coachNames;
  assert.equal(codes.length, data.modes[0].size);
  let total = 0;
  for (let i = 0; i < codes.length; i++) {
    const form = forms[codes.charCodeAt(i) - 64];
    assert.equal(typeof form, 'string');
    if (!form) continue;
    total++;
    const full = form.startsWith('+') ? list[i].name + form.slice(1) : form;
    assert.ok(ids(search(full)).includes(i), full);
    assert.ok(!ids(search(full, i)).includes(i), full + ' as origin');
  }
  assert.ok(total >= 290);
  assert.ok(gzipSync(JSON.stringify(data.coachNames)).length < 1100);
  assert.equal(list.length, data.stops.length);
});

test('nearby register, unambiguous source code and exact short label are required', () => {
  const point = [['시골', 0, 0]];
  const row = ['T:시골공용터미널', '시골', O.lat, O.lon];
  const register = (x, links = ['시골']) =>
    ['시골버스정류장', x, 0, 4, 2, 0, links, 0, [], ['시골공용터미널']];
  const code = (sources, rows) => terminalNames(point, sources, rows).codes;
  assert.equal(code([row], [register(60)]), 'A');
  assert.equal(code([row], [register(61)]), '@');
  assert.equal(code([row], [register(10, ['다른 곳'])]), '@');
  assert.equal(code([row, ['T:시골터미널', ...row.slice(1)]], [register(10)]), '@');
  assert.equal(code([[...row.slice(0, 3), O.lon + 0.01]], [register(10)]), '@');
});

test('plain searches preserve full-sort order, total, paging, rail and legacy results', () => {
  for (const text of ['', '버스', '역', '구례', 'ㄱ', 'ㅈㅈ', '무안', '영월역', '시외버스']) {
    const q = ui.norm(text), from = 15;
    const rank = s => !q || ui.norm(s.name) === q || ui.norm(s.label) === q ? 0 : 1;
    const ranked = list.filter(s => s.id !== from &&
      match(s.name + (s.icon === '🚆' ? '역' : '') + ' ' + s.label + ' ' + s.kind, q))
      .sort((a, b) => rank(a) - rank(b) || a.meters - b.meters);
    for (const count of [12, 24, list.length]) {
      const html = search(text, from, count);
      assert.deepEqual(ids(html), ranked.slice(0, count).map(s => s.id));
      assert.equal(html.includes('data-more'), ranked.length > count);
      if (ranked.length > count) assert.ok(html.includes('(' + count + '/' + ranked.length + ')'));
      assert.equal(html, picker(list, { text, count, from, pick: 'to' }, ui));
    }
  }
});
