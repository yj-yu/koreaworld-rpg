// Run the real controller with an in-memory transport and real municipal
// hours. No browser, wall-clock sleeps or national pack preloading.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRegional } from '../public/phone/transit/controller.js';
import { calendar, currentService, restoreSelection, serviceSelection, withCalendar } from '../public/phone/transit/calendar.js';
import { joinAreas } from '../public/phone/transit/network.js';
import { t } from '../public/phone/transit/labels.js';
import { gameDay, addDays, setGameDay, loadKey } from '../public/lib/game-day.js';

const id = 'kr-gyeongnam-miryang';
const raw = JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url)));
const source = raw.routes.find(r => r.service.wd == null && r.service.sun?.[2] === 2);
assert.ok(source);
const a = raw.stops[source.stops[0]], b = raw.stops[source.stops.at(-1)];
const area = {
  id, name: raw.name, source: raw.source, stops: [a, b].map((s, index) => ({ ...s, index })),
  routes: [{ ...source, stops: [0, 1], offsets: [0, 20] }]
};

{
  const monday = calendar('2026-05-04');
  const normal = calendar('2026-05-04', 1);
  const day = withCalendar(area, monday);
  assert.equal(currentService(day, monday), true);
  assert.equal(currentService(day, calendar('2026-05-05')), false);
  // Same Monday, but tomorrow's holiday was explicitly overridden.
  assert.equal(currentService(day, normal), false);
  const other = { ...day, id: 'kr-other' };
  const both = joinAreas(day, other);
  assert.equal(currentService(both, monday), true);
  assert.equal(currentService(both, normal), false);
  const selected = serviceSelection({
    pack: both, origin: 0, dest: 3, originArea: id, targetArea: other.id, screen: 'plan'
  });
  const reordered = { ...other, stops: [...other.stops].reverse().map((s, index) => ({ ...s, index })) };
  const renewed = restoreSelection(joinAreas(day, reordered), selected);
  assert.equal(renewed.origin, 0);
  assert.equal(renewed.dest, 2, 'resolve the intended area even with coincident stop IDs');
  assert.equal(renewed.expired, false);
  reordered.stops[0].lat += 0.01;
  assert.equal(restoreSelection(joinAreas(day, reordered), selected).expired, true);
}

const original = globalThis.__game;
const events = new EventTarget();
const eventKeys = ['addEventListener', 'removeEventListener', 'dispatchEvent'];
const originals = eventKeys.map(key => globalThis[key]);
for (const key of eventKeys) globalThis[key] = events[key].bind(events);
globalThis.__game = { weekday: 0 };
let requests = 0, lastView = '', renders = 0, hold, release;
const buttons = new Map();
const passthrough = (...args) => args.join(' ');
const button = (label, action) => {
  buttons.set(label, action);
  return label;
};
const project = (lat, lon) => [(lon - a.lon) * 88237, (a.lat - lat) * 110950];
const controls = createRegional({
  G: { manifest: { origin: { lat: a.lat, lon: a.lon, kx: 88237, kz: 110950 } },
    clockH: () => 11, st: { mode: 'walk' } },
  P: { x: 0, z: 0 }, sv: {}, busy: () => false, toXZ: project,
  btn: button, row: (_, title, sub, text, action) => button(title, action) + ' ' + sub + ' ' + text,
  card: passthrough, note: passthrough, m: passthrough, arr: passthrough,
  esc: String, nm: String, dist: String, dir: () => '', match: (s, q) => s.includes(q),
  toast: () => {}, redraw() {
    renders++;
    buttons.clear();
    lastView = controls.render();
  },
  async json(path) {
    if (path.endsWith('index.json')) return { regions: [{ id, name: area.name, bbox: [127, 34, 130, 37] }] };
    if (path.endsWith('korea-bus-stops.json')) return { k: [] };
    assert.ok(path.endsWith(id + '.json'));
    requests++;
    if (hold) await hold;
    return structuredClone(area);
  }
});
async function press(label) {
  assert.ok(buttons.has(label), String(label) + ' missing in ' + lastView);
  await buttons.get(label)();
}
const settle = () => new Promise(resolve => setImmediate(resolve));
const initialDay = gameDay();
try {
  await controls.reload();
  await press(area.name);
  await press(a.name);
  assert.ok(lastView.includes('12:40'));
  assert.equal(requests, 1);
  await press(t('choose'));
  await press(b.name);
  await settle();
  assert.ok(buttons.has(t('board')));
  // Changing the game weekday between rendering the plan and tapping
  // Board must never start a service that is closed on the new day.
  globalThis.__game.weekday = 1;
  await press(t('board'));
  await settle();
  assert.ok(lastView.includes(t('ended')));
  assert.equal(buttons.has(t('board')), false);
  assert.equal(requests, 2);
  assert.ok(lastView.includes(t('endedShort')));
  await press(t('extend'));
  await settle();
  assert.ok(lastView.includes(t('ended')));
  assert.equal(buttons.has(t('extend')), false);
  assert.equal(buttons.has(t('board')), false);
  assert.equal(requests, 2, 'longer searches use the active timetable');
  // A reopened phone may be asked to draw twice before the network returns.
  controls.suspend();
  globalThis.__game.weekday = 0;
  assert.ok(controls.render().includes(t('loading')));
  assert.ok(controls.render().includes(t('loading')));
  await settle();
  assert.equal(requests, 3);
  assert.ok(buttons.has(t('board')));
  await press(t('board'));
  assert.ok(lastView.includes(t('stops')));
  setGameDay(addDays(initialDay, 1));
  await settle();
  assert.equal(requests, 3, 'active ride keeps its local timeline');
  await press(t('cancel'));
  await settle();
  assert.equal(requests, 4);
  assert.ok(lastView.includes(gameDay()));
  assert.ok(lastView.includes('12:40'));
  hold = new Promise(resolve => { release = resolve; });
  setGameDay(addDays(initialDay, 2));
  await settle();
  assert.equal(requests, 5);
  assert.ok(lastView.includes(t('loading')));
  controls.back();
  const home = lastView;
  release();
  await settle();
  assert.equal(lastView, home, 'late refresh cannot reopen the old board');
  controls.dispose();
  const count = renders;
  setGameDay(addDays(initialDay, 3));
  assert.equal(renders, count);
} finally {
  release?.();
  controls.dispose();
  loadKey(initialDay);
  if (original === undefined) delete globalThis.__game;
  else globalThis.__game = original;
  for (const [i, key] of eventKeys.entries()) {
    if (originals[i] === undefined) delete globalThis[key];
    else globalThis[key] = originals[i];
  }
}
console.log('[PASS] game-day calendar refresh, holiday closure, joined platforms, ride continuity and cancellation');
