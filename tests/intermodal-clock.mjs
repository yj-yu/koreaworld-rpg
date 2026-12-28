import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { create } from '../public/phone/intermodal/app.js';
import { calculate, directory } from '../public/phone/intermodal/load.js';

// Drive the retained phone app through its public methods, form bindings and
// rendered buttons. Use the packed timetable without a browser or network.
const files = [];
globalThis.fetch = async (url, { signal } = {}) => {
  signal?.throwIfAborted();
  files.push(url.pathname.split('/').pop());
  return new Response(readFileSync(url));
};
const data = await directory();
const station = (name, rail) => {
  const id = data.stops.findIndex(([n], i) => name === n && (i >= data.modes[1].base) === rail);
  assert.ok(id >= 0);
  return id;
};

function phone(id) {
  const [, x, z] = data.stops[id];
  const controls = ['weekday', 'transfers', 'maxWalk'].map(choice => ({ dataset: { choice } }));
  const field = {}, box = {}, time = {};
  const root = {
    querySelectorAll: () => controls,
    querySelector: key => ({ '[data-time]': time, '[data-station-search] input': html.includes('data-station-search') ? field : null,
      '[data-choices]': box })[key],
  };
  let date = '2026-12-27T14:30:00Z', hour = 23.5, active = true, html;
  const buttons = new Map();
  const button = (name, fn) => { buttons.set(name, fn); return name; };
  const draw = () => { buttons.clear(); html = app.render(); };
  const app = create({
    P: { x, z }, active: () => active, refresh: draw, date: () => date, gameHour: () => hour,
    view: { querySelector: key => key === '[data-intercity]' ? root : null },
    norm: s => s.trim(), match: (t, q) => t.includes(q), nm: s => s, note: s => s,
    m: s => s, esc: String, card: (title, body) => title + body, btn: button,
    row: (icon, name, detail, value, fn) => button(name, fn) + button(detail, fn) + value,
    A: fn => button('plan', fn),
  });
  return {
    draw, back: app.back, html: () => html,
    at(d, h) { date = d; hour = h; },
    close() { active = false; app.cancel(); },
    open() { active = true; draw(); },
    tap(name) {
      assert.ok(buttons.has(name), 'Missing action ' + name);
      buttons.get(name)();
    },
    pick(stop) { box.onclick({ target: { closest: () => ({ dataset: { stop }, hasAttribute: () => false }) } }); },
    set(key, value) {
      const element = key === 'time' ? time : controls.find(c => c.dataset.choice === key);
      element.value = String(value);
      element.onchange();
    },
    check(day, minute) {
      const weekday = html.split('data-choice="weekday">')[1]?.split('</select>')[0];
      assert.ok(weekday?.includes('value="' + day + '" selected>'), 'Expected weekday ' + day);
      assert.ok(html.includes('data-time value="' + minute + '"'), 'Expected ' + minute);
    },
    async wait(pattern) {
      for (let i = 0; i < 100 && !pattern.test(html); i++) await new Promise(resolve => setImmediate(resolve));
      assert.match(html, pattern);
      await Promise.resolve();
    },
  };
}

const app = phone(station('창원중앙', true));
app.open();
await app.wait(/data-time/);
app.check(6, '23:30');
app.set('transfers', 1);
app.set('maxWalk', 250);
app.tap('출발지 시간표');
await app.wait(/KTX 227/);
app.close();
app.at('2026-12-27T15:30:00Z', .5);
const before = files.length;
app.open();
assert.equal(files.length, before, 'returning should not fetch any timetable');
app.check(0, '00:30');
assert.doesNotMatch(app.html(), /KTX 227/);
assert.match(app.html(), /value="1" selected>최대 1회/);
assert.match(app.html(), /value="250" selected>250 m/);
app.tap('출발지 시간표');
await app.wait(/KTX 202/);
assert.match(app.html(), /KTX 20205:12/);

// Preserve an unchanged board across a brief pause. Reopening later on
// the same day must invalidate it, including a deep trip selection.
app.close();
app.open();
assert.match(app.html(), /KTX 202/);
app.tap('KTX 202');
assert.match(app.html(), /이후 정차 순서/);
app.close();
app.at('2026-12-27T20:30:00Z', 5.5);
app.open();
app.check(0, '05:30');
await Promise.resolve();
app.set('weekday', 5);
app.close();
app.at('2026-12-28T21:00:00Z', 6);
app.open();
app.check(5, '05:30');
app.tap('현재 시각');
app.check(1, '06:00');
await Promise.resolve();
app.set('time', '13:45');
app.close();
app.at('2026-12-28T23:00:00Z', 8);
app.open();
app.check(1, '13:45');
app.tap('현재 시각');
app.at('2026-12-28T23:30:00Z', 8.5);
app.draw();
app.check(1, '08:00'); // Redrawing the same form is not an app re-entry.
app.close();
app.open();
app.check(1, '08:30');

// The route has no direct mixed-mode journey but offers a nearby coach.
// A cancelled search must not relabel yesterday's alternative as today's.
const rural = phone(station('안동', true));
rural.open();
await rural.wait(/data-time/);
rural.set('transfers', 0);
rural.tap('역 또는 터미널 찾기');
await Promise.resolve();
rural.pick(station('청송', false));
rural.tap('plan');
await rural.wait(/5 km 이내 대체 경로/);
assert.match(rural.html(), /일 23:30/);
rural.tap('다음 날 첫차부터');
rural.back();
await new Promise(resolve => setImmediate(resolve));
assert.match(rural.html(), /일 23:30/);
rural.close();
rural.at('2026-12-27T15:30:00Z', .5);
rural.open();
rural.check(0, '00:30');
assert.doesNotMatch(rural.html(), /5 km 이내 대체 경로/);
assert.match(rural.html(), /안동역.*청송/);
rural.tap('plan');
await rural.wait(/5 km 이내 대체 경로/);
rural.tap('다음 날 첫차부터');
await rural.wait(/화 00:00/);
rural.close();
rural.at('2026-12-27T16:00:00Z', 1);
rural.open();
assert.match(rural.html(), /화 00:00/);
console.log('[PASS] intercity phone clock re-entry, pinned searches, cancellation and Sunday rollover');

// No transfer is allowed. The opposite network can still provide a
// direct service between two alternate endpoints at the same game time.
const direct = phone(station('황간', false));
direct.at('2026-12-27T22:00:00Z', 7);
direct.open();
await direct.wait(/data-time/);
direct.set('transfers', 0);
direct.tap('역 또는 터미널 찾기');
await Promise.resolve();
direct.pick(station('평택고속버스터미널', false));
files.length = 0;
direct.tap('plan');
await direct.wait(/다른 교통수단도 확인/);
assert.deepEqual(files.splice(0), ['coach.bin']);
direct.tap('다른 교통수단도 확인');
await direct.wait(/5 km 이내 대체 경로/);
assert.deepEqual(files, ['rail.bin']);
assert.match(direct.html(), /황간역.*평택역/s);
assert.match(direct.html(), /328 m .*278 m.*09:29/s);
direct.tap('황간역 → 평택역');
assert.match(direct.html(), /07:36/);
assert.match(direct.html(), /09:29/);
assert.doesNotMatch(direct.html(), /다른 교통수단도 확인/);
console.log('[PASS] Hwanggan to Pyeongtaek, optional rail timetable only on retry');

// A Monday deadline includes Sunday trains. The board remains independent.
const deadline = phone(station('강릉', true));
deadline.at('2026-12-27T15:30:00Z', .5);
deadline.open();
await deadline.wait(/data-time/);
deadline.set('maxWalk', 0);
deadline.tap('역 또는 터미널 찾기');
await Promise.resolve();
deadline.pick(station('부산', true));
files.length = 0;
deadline.tap('이 시각까지 도착');
await deadline.wait(/data-journey/);
assert.match(deadline.html(), /월 00:30까지 도착/);
assert.match(deadline.html(), /-1 \d\d:\d\d/);
assert.deepEqual(files, ['rail.bin']);
deadline.tap('조건 변경');
await Promise.resolve();
deadline.tap('plan');
await deadline.wait(/data-journey/);
assert.match(deadline.html(), /월 00:30 이후/);
assert.doesNotMatch(deadline.html(), /까지 도착/);
console.log('[PASS] arrival deadline to ordinary search on the same phone');

// Keep the deadline when there is no direct journey, including in English.
const empty = phone(station('안동', true));
empty.open();
await empty.wait(/data-time/);
empty.set('transfers', 0);
empty.tap('역 또는 터미널 찾기');
await Promise.resolve();
empty.pick(station('청송', false));
empty.tap('이 시각까지 도착');
await empty.wait(/이전 24시간/);
assert.doesNotMatch(empty.html(), /다음 날 첫차부터/);
assert.match(empty.html(), /5 km 이내 대체 경로.*안동 → 청송/s);
globalThis.__i18n = { on: true };
empty.draw();
assert.match(empty.html(), /Sun 23:30 arrival deadline/);
assert.match(empty.html(), /No trip leaving/);
assert.match(empty.html(), /Alternatives within 5 km/);
empty.tap('안동 → 청송');
assert.match(empty.html(), /Sun 23:30 arrival deadline/);
assert.match(empty.html(), /data-journey/);
empty.tap('Edit search');
assert.match(empty.html(), /Leave at or after/);
assert.match(empty.html(), /Arrive by/);
delete globalThis.__i18n;

const retry = phone(station('황간', false));
retry.at('2026-12-27T22:00:00Z', 7);
retry.open();
await retry.wait(/data-time/);
retry.set('transfers', 0);
retry.tap('역 또는 터미널 찾기');
await Promise.resolve();
retry.pick(station('평택고속버스터미널', false));
files.length = 0;
retry.tap('이 시각까지 도착');
await retry.wait(/다른 교통수단도 확인/);
assert.deepEqual(files, ['coach.bin']);
files.length = 0;
retry.tap('다른 교통수단도 확인');
await retry.wait(/5 km 이내 대체 경로/);
assert.deepEqual(files, ['rail.bin']);
assert.match(retry.html(), /월 07:00까지 도착/);
retry.tap('황간역 → 평택역');
assert.match(retry.html(), /월 07:00까지 도착/);
assert.match(retry.html(), /-1 \d\d:\d\d/);
console.log('[PASS] arrival deadline retained on nearby station and optional network retry');

// The opposite endpoint can be within both 5 km circles. The actual
// reverse trains are valid services but not substitutes for this journey.
for (const [origin, destination, rail] of [
  ['지탄', '심천', true], ['민둥산', '별어곡', true], ['건국대', '충주', false],
]) {
  const from = station(origin, rail), to = station(destination, rail);
  const result = await calculate(data, {
    from, to, weekday: 0, minute: 720, transfers: 0, maxWalk: 750,
    mode: rail ? 'rail' : 'coach', arriveBy: true,
  });
  assert.equal(result.journeys.length, 0);
  for (const option of result.options) {
    assert.notEqual(option.from, to, 'cannot start at the requested destination');
    assert.notEqual(option.to, from, 'cannot arrive at the requested origin');
  }
  if (!rail) assert.ok(result.options.some(o => o.from === station('교통대', false) && o.to === to));
}
console.log('[PASS] nearby arrival alternatives keep the requested direction');
