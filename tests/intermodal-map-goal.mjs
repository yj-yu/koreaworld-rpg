import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { destinations } from '../public/phone/intermodal/map-goal.js';
import { nearGoal } from '../public/phone/intermodal/goal-search.js';
import { onward, compareBuses } from '../public/phone/intermodal/onward.js';
import { directory, calculate } from '../public/phone/intermodal/load.js';
import { create } from '../public/phone/intermodal/app.js';
import { REGIONS } from '../public/app-ext/regional/access/local-cells.js';

const goal = { label: '통일전망대', x: 126947, z: -105168 };
const nav = { name: goal.label, x: 1, z: 2, walkTo: goal, callback() {} };
assert.deepEqual(destinations([null, nav, goal, { ...nav, live: true, x: 10, walkTo: null },
  { name: 'invalid', x: NaN, z: 0 }]), [{ name: goal.label, x: goal.x, z: goal.z }]);
const mock = { stops: [['start', 0, 0], ['empty', 1, 0], ['edge', 30000, 0], ['outside', 30001, 0]],
  modes: [{ base: 0 }, { base: 4 }], walks: [] };
const service = { days: 127, runs: [1], line: 'X', flags: 0, base: 0, calls: [0, 0, 0, 2, 2, 2, 3, 4, 4] };
const query = { goal: { x: 0, z: 0 }, from: 0, minute: 0, weekday: 0, transfers: 0, mode: 'coach' };
assert.deepEqual(nearGoal(mock, [[service]], query).map(x => [x.to, x.meters]), [[2, 30000]]);
assert.throws(() => nearGoal(mock, [], { ...query, goal: { x: Infinity, z: 0 } }), RangeError);

// A late Friday departure arrives on Saturday. Do not show weekday-only
// services, nor imply a departure time from the regional daily totals.
const grid = { v: 2, grid: REGIONS.map((_, i) => [0, 0, 2, i ? 'AAAA' : '____']) };
const tile = { s: [[16000, 40000, 0, 0, 'A'], [64000, 40000, 0, 0, 'B']],
  r: [0, 1, 2].map(i => [String(i), 'line' + i, 4, '', '', 1, 0,
    ...[0, 1, 2].map(day => [480, 900, day === i ? 1 : 0]), [[0, 0, 0, 1]]]) };
globalThis.fetch = async url => new Response(JSON.stringify(String(url).endsWith('bus-cells.json') ? grid : tile));
const context = { signal: new AbortController().signal };
for (const [day, minute, expected] of [[4, 1439, 0], [4, 1440, 1], [5, 1441, 2], [6, 1441, 0]]) {
  const { rides } = await onward({ x: 1600, z: 4000 }, { x: 6400, z: 4000 }, day, minute, context);
  assert.deepEqual(rides.map(r => r.no), ['line' + expected]);
}

// After midnight the first twelve (weekday-only) candidates cannot crowd
// out weekend routes, even when they share boarding and alighting stops.
const saved = tile.r;
tile.r = Array.from({ length: 14 }, (_, i) =>
  [String(i), 'run' + i, ...saved[i < 12 ? 0 : 1].slice(2)]);
const weekend = await onward({ x: 1600, z: 4000 }, { x: 6400, z: 4000 }, 4, 1440, context);
assert.deepEqual(weekend.rides.map(r => r.no), ['run12', 'run13']);
assert.equal(weekend.partial, false);
const reverse = await onward({ x: 6400, z: 4000 }, { x: 1600, z: 4000 }, 4, 1440, context);
assert.deepEqual(reverse.rides, []);
tile.r = saved;

const origin = { x: 1600, z: 4000 };
const pair = { goal: { x: 6400, z: 4000 }, matches: [1440, 1439].map((arrive, to) =>
  ({ to, journey: { arrive }, meters: 4800 })) };
const shared = [];
globalThis.fetch = async url => {
  shared.push(String(url));
  return new Response(JSON.stringify(String(url).endsWith('bus-cells.json') ? grid : tile));
};
const { linked } = await compareBuses([origin, origin], pair, 4, context);
assert.deepEqual(linked.map(m => m.bus.rides[0].no), ['line0', 'line1']);
assert.equal(shared.length, 2);
await assert.rejects(compareBuses([], pair, 4, { signal: AbortSignal.abort() }), { name: 'AbortError' });

const files = [];
globalThis.fetch = async (url, { signal }) => {
  signal?.throwIfAborted();
  files.push(url.pathname.split('/').pop());
  return new Response(readFileSync(url));
};
const data = await directory();
const from = data.stops.findIndex(s => s[0] === '강릉');
const [, x, z] = data.stops[from];
const routes = await calculate(data, { ...query, goal, from, minute: 360, mode: 'any', transfers: 2 });
assert.equal(data.stops[routes[0].to][0], '간성');
assert.equal(routes[0].journey.arrive, 524);
assert.ok(routes.every((m, i) => !i || m.meters >= routes[i - 1].meters));

let html, target = goal, location, hour = 6;
const actions = new Map();
const button = (label, fn) => { actions.set(label, fn); return label; };
function draw() { actions.clear(); html = app.render(); }
function tap(label) {
  assert.ok(actions.has(label), label + ' missing from ' + html);
  actions.get(label)();
}
async function wait(pattern) {
  for (let i = 0; i < 150 && !pattern.test(html); i++) await new Promise(resolve => setTimeout(resolve, 5));
  assert.match(html, pattern);
}
const app = create({
  active: () => true, P: { x, z }, destinations: () => [target],
  date: () => '2026-12-27T21:00:00Z', gameHour: () => hour, refresh: draw, close() {},
  setNav: p => { location = p; }, view: { querySelector: () => null },
  esc: s => String(s).replaceAll('<', '&lt;'), nm: s => s, m: s => s,
  btn: button, A: fn => button('plan', fn), card: (title, body) => title + body,
  row: (icon, name, detail, right, fn) => button(name, fn) + detail + right,
});
draw();
await wait(/지도 목적지 주변 도착편/);
files.length = 0;
tap(goal.label);
await wait(/30 km 이내 도착편/);
assert.deepEqual(files.sort(), ['coach.bin', 'rail.bin']);
tap('도착순으로 보기');
tap('거리순으로 보기');
tap('지역버스 연결 비교');
await wait(/지역버스 연결편/);
assert.match(html, /1-2/);
files.length = 0;
tap('간성');
tap('목적지까지 지역버스');
await wait(/마차진리/);
assert.deepEqual(files, []);
app.back();
app.back();
assert.match(html, /지역버스 연결편/);
app.back();
assert.match(html, /30 km 이내 도착편/);
tap('간성');
assert.match(html, /data-journey/);
assert.equal(location, undefined);
tap('목적지까지 지역버스');
await wait(/간성버스터미널/);
assert.match(html, /마차진리/);
tap('최종 목적지 길 안내');
assert.deepEqual(location, { name: goal.label, x: goal.x, z: goal.z });
app.back();
assert.match(html, /data-journey/);
app.back();
tap('간성');
tap('이곳을 도착지로 설정');
assert.match(html, /data-pick="to">간성/);
target = { label: 'Far', x: 400000, z: 490000 };
draw();
files.length = 0;
tap('Far');
await wait(/24시간 이내/);
assert.deepEqual(files, []);
app.back();
target = goal;
draw();
tap(goal.label);
app.back();
await new Promise(resolve => setTimeout(resolve, 20));
assert.match(html, /data-time/);
globalThis.__i18n = { on: true };
draw();
tap(goal.label);
await wait(/Arrivals within 30 km/);
app.cancel();
hour = 7;
draw();
assert.match(html, /data-time/);
assert.doesNotMatch(html, /Arrivals within 30 km/);
console.log('[PASS] map goal, reachable stops, local bus days, cancellation and navigation');
