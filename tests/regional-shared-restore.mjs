import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPlanner, CHANGE_MINUTES } from '../public/app-ext/regional-transit/planner.js';
import { createRegional } from '../public/phone/transit/controller.js';
import { restoreSelection, serviceSelection, withCalendar } from '../public/phone/transit/calendar.js';
import { preparePack } from '../public/phone/transit/catalog.js';
import { joinAreas } from '../public/phone/transit/network.js';
import { checkpoint, pendingTransfer, restoreTransfer } from '../public/phone/transit/resume.js';
import { t } from '../public/phone/transit/labels.js';

// Real municipal aliases at Ancheon, with small deterministic service lists.
function area(city, ids, stops, time) {
  const id = 'kr-jeolla-' + city;
  const pack = JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url)));
  return {
    id, name: pack.name, source: pack.source,
    stops: ids.map(code => pack.stops.find(s => s.id === city + '-' + code)),
    routes: [{ id: city, name: '101', stops, offsets: [0, 10, 20], service: { wd: [time] } }]
  };
}
const a = area('jinan', ['TSB313000583', 'TSB313000159', 'TSB313000161', 'TSB313000587'], [0, 1, 3], '07:00');
const b = area('muju', ['TSB313000159', 'TSB313000161', 'TSB314000363'], [0, 1, 2], '07:12');
const project = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];
const monday = { date: '2026-12-28', yesterday: 0, today: 1, tomorrow: 2 };
const prepare = p => withCalendar(preparePack(p, p.id, project), monday);
const pack = joinAreas(prepare(a), prepare(b));
assert.equal(pack.stops.length, 5);
assert.equal(pack.views[1].stops[0].index, 1);
const journey = createPlanner(pack).plan(0, 2, 410);
assert.deepEqual(journey.legs.map(l => l.type), ['bus', 'bus']);
const first = journey.legs.shift();
assert.equal(first.arrive, 430);
const state = { pack, origin: first.to, originArea: a.id, targetArea: b.id,
  dest: 2, arrival: first.arrive, plannedAt: 410, journey, screen: 'plan' };

// Before sharing, v1 checkpoints stored each area's own stop ID.
const ref = (p, i) => {
  const { id, name, lat, lon } = p.stops[i];
  return { area: p.id, id, name, lat, lon };
};
const old = { version: 1, time: 1800000000000, plannedAt: 410, arrival: 430,
  areas: [a.id, b.id], serviceDate: monday.date,
  from: ref(a, 1), board: ref(b, 0), target: ref(b, 1) };
const regions = [a, b].map(p => ({ id: p.id, name: p.name, bbox: [127, 35, 128, 37],
  links: [{ id: p === a ? b.id : a.id, same: 2, walk: 0 }] }));
const sv = { pendingRegional: old, regional: { trips: [{ time: old.time, to: old.from.name }] } };
assert.deepEqual(JSON.parse(JSON.stringify(checkpoint(state, old.time))), old);
const restored = restoreTransfer(pack, pendingTransfer(sv, regions));
assert.equal(restored.origin, restored.transferStop);
assert.equal(restored.footpath, null);
assert.equal(restored.ready, 430 + CHANGE_MINUTES);
assert.equal(restored.dest, 2);
const resumed = createPlanner(pack).plan(restored.origin, restored.dest, 430, { transferArrival: 430 });
assert.deepEqual(resumed.legs, journey.legs);
assert.equal(resumed.legs[0].depart, 432, 'an obsolete alias walk would miss the only connection');

// The second area can also own the completed leg. A left-area ID under
// a right-area label is invalid even if both identify the same sign.
const reverse = { ...state, originArea: b.id, dest: 3,
  journey: { legs: [{ type: 'bus', route: 0, from: 1 }] } };
const other = checkpoint(reverse, old.time);
assert.deepEqual(other.from, ref(b, 0));
assert.deepEqual(other.board, ref(a, 1));
assert.equal(restoreTransfer(pack, other).originArea, b.id);
assert.equal(restoreTransfer(pack, { ...old, board: { ...old.board, id: old.from.id } }), null);
assert.equal(restoreTransfer(pack, { ...old, serviceDate: '2026-12-29' }), null);
assert.equal(restoreTransfer(pack, { ...old, target: old.board }), null);

// A new release can reorder the local feed or move one of the shelters.
// Recompute the walk, never match by row, name or national code alone.
const refresh = structuredClone(b);
refresh.stops.reverse();
refresh.routes[0].stops = [2, 1, 0];
const [x, z] = project(old.board.lat, old.board.lon);
refresh.stops[2].shelter = [x + 12, z];
const split = joinAreas(prepare(a), prepare(refresh));
const changed = restoreTransfer(split, old);
assert.equal(changed.footpath.meters, 12);
assert.equal(changed.ready, restored.ready + 1);
assert.equal(split.stops[changed.transferStop].id, old.board.id);
const selection = serviceSelection({ ...state, originArea: b.id });
assert.equal(selection.origin.id, old.board.id);
assert.equal(selection.dest.id, old.target.id);
const day = restoreSelection(split, selection);
assert.equal(day.origin, changed.transferStop);
assert.equal(day.dest, changed.dest);
assert.equal(day.expired, false);
refresh.stops[2].lat += .001;
const moved = joinAreas(prepare(a), prepare(refresh));
assert.equal(restoreTransfer(moved, old), null);
assert.equal(restoreSelection(moved, selection).expired, true);

// Back out of a second area's destination picker at a shared stop. A
// subsequent direct ride from the first area must survive a day refresh.
const original = globalThis.__game;
globalThis.__game = { weekday: 1 };
const buttons = new Map(), notices = [];
const text = (...args) => args.join(' ');
const btn = (name, act) => { buttons.set(name, act); return name; };
let view;
const controls = createRegional({
  G: { manifest: { origin: { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 } },
    st: { mode: 'walk' }, clockH: () => 7 },
  sv: {}, P: { x, z }, busy: () => false, toXZ: project, btn,
  row: (_, title, sub, info, act) => text(btn(title, act), sub, info),
  card: text, note: text, m: text, arr: text, esc: String, nm: String,
  dist: String, dir: () => '', match: (s, q) => s.includes(q),
  toast: value => notices.push(value),
  redraw() { buttons.clear(); view = controls.render(); },
  async json(path) {
    if (path.endsWith('index.json')) return { regions };
    if (path.endsWith('korea-bus-stops.json')) return { k: [] };
    return structuredClone([a, b].find(p => path.endsWith(p.id + '.json')));
  }
});
const press = async title => {
  assert.ok(buttons.has(title), title + ' missing in ' + view);
  await buttons.get(title)();
};
try {
  await controls.reload();
  for (const title of [a.name, a.stops[1].name, t('choose'), t('cross'), b.name]) await press(title);
  controls.back();
  await press(a.name + ' 101 → ' + a.stops[3].name);
  await press(a.stops[3].name);
  globalThis.__game.weekday = 2;
  await press(t('board'));
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(buttons.has(t('board')), view);
  assert.ok(view.includes(a.stops[3].name) && view.includes('07:20'));
  assert.deepEqual(notices, []);
} finally {
  controls.dispose();
  if (original === undefined) delete globalThis.__game;
  else globalThis.__game = original;
}
// Both buses can belong to Asan even when the rider chose the Gongju sign.
{
  const read = city => JSON.parse(readFileSync(new URL(
    '../public/data/regional-transit/kr-chungcheong-' + city + '.json', import.meta.url)));
  const asan = prepare(read('asan')), gongju = read('gongju');
  const join = () => joinAreas(asan, prepare(gongju));
  const pack = join(), target = gongju.stops.find(s => s.id === 'gongju-CNB286000201');
  const dest = pack.views[1].stops.find(s => s.id === target.id).index;
  assert.equal(pack.stops[dest].id, 'asan-CNB286000201');
  const start = asan.stops.findIndex(s => s.id === 'asan-GOB286030059');
  const journey = createPlanner(pack).plan(start, dest, 435);
  const first = journey.legs.shift();
  assert.equal(pack.routes[journey.legs.at(-1).route].areaId, asan.id);
  const state = { pack, journey, origin: first.to, originArea: asan.id, targetArea: gongju.id,
    dest, plannedAt: 435, arrival: first.arrive, screen: 'plan' };
  const saved = checkpoint(state, old.time), live = serviceSelection(state);
  assert.equal(saved.target.id, target.id);

  const [x, z] = project(target.lat, target.lon);
  target.shelter = [x + 15, z];
  const split = join();
  const resumed = restoreTransfer(split, saved);
  assert.notEqual(resumed.dest, dest);
  assert.equal(resumed.dest, restoreSelection(split, live).dest);
  target.lat += .001;
  assert.equal(restoreTransfer(join(), saved), null);
}
console.log('PASS municipal aliases, v1 transfer recovery and direct route service refresh');
