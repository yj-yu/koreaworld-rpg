// A saved district is already in progress while its route module is still loading.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { encode } from '../public/journey/save-code.js';
import { walkRows } from '../public/journey/district-walk-data.js';
import { districtRows } from '../public/journey/district-tour-data.js';

const events = [];
globalThis.mockPass = {
  active: true,
  open() { events.push('open'); },
  stop() { events.push('stop'); this.active = false; },
  step() { events.push('step'); },
};
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier !== './regional-pass/index.js') return next(specifier, context);
    events.push('load');
    return { shortCircuit: true, url: 'data:text/javascript,export function connect(){return globalThis.mockPass}' };
  },
});
const element = () => ({ style: {}, classList: { add() {}, remove() {}, contains: () => false },
  dataset: {}, appendChild() {}, setAttribute() {} });
globalThis.document = { head: element(), body: element(), createElement: element, getElementById: () => null };
globalThis.setInterval = () => ({ unref() {} });
const entry = { id: 'district:' + districtRows()[0][0], got: [0] };
const { createCityDiscovery, STORE_KEY } = await import('../public/journey/city-discovery.js');
let persisted;
function game(save) {
  globalThis.localStorage = {
    getItem: k => k === STORE_KEY ? JSON.stringify(save) : null,
    setItem(k, value) { if (k === STORE_KEY) persisted = JSON.parse(value); },
  };
  const toXZ = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
  return createCityDiscovery({ toXZ, G: { map: {} } });
}

const resumed = game({ tour: { active: entry }, passTrip: { id: 'prior' } });
assert.ok(resumed.tour.pending);
await resumed.tour.restore();
assert.equal(resumed.tour.active.id, entry.id);
assert.deepEqual(events, [], 'cold restore must not request the pass module');

const cd = game({});
const open = cd.tourCard(0, 0).btns[0][1];
const opening = open();
// A save import wins the race while connect() is still outstanding.
cd.tour.saved.active = structuredClone(entry);
await opening;
assert.deepEqual(events, ['load', 'stop'], 'a late pass cannot open over a pending tour');
assert.equal(cd.tour.active, null);
assert.ok(cd.tour.pending);
const restoring = cd.tour.restore();
cd.checkTour(0, 0);
await restoring;
assert.equal(cd.tour.active.id, entry.id);
cd.checkTour(0, 0);
assert.deepEqual(events, ['load', 'stop'], 'no pass step while pending or restored');

cd.stopTour();
await open();
globalThis.mockPass.active = true;
cd.checkTour(0, 0);
assert.equal(cd.startTour('invalid'), null);
assert.deepEqual(events.slice(2), ['open', 'step'], 'invalid start must preserve the pass');
assert.ok(cd.startTour(cd.tour.tours[0].id));
assert.deepEqual(events.slice(2), ['open', 'step', 'stop']);

// A local pass keeps navigation during merge. The other device's visited
// stops must remain resumable even when the district pack is offline.
const passTrip = { category:'bus', id:'bus-chungju-rowing', index:1 };
const [city, other] = cd.tour.tours;
const walkCity = walkRows()[0][0];
const fetchBefore = globalThis.fetch;
try {
  for (const id of [city.id, entry.id, 'district:walk:' + walkCity]) {
    globalThis.fetch = async url => ({ ok:true, json:async () => JSON.parse(readFileSync(url)) });
    const done = id.startsWith('district:walk:') ? { [walkCity]:101 } : {};
    const source = game({ tour:{ active:{ id, got:[0] }, done } });
    await source.tour.restore();
    const first = source.tour.active.stops[0].name;
    const code = await encode({ tour:source.tour.saved });
    let requests = 0;
    globalThis.fetch = async () => { requests++; throw Error('offline'); };
    const local = game({ passTrip });
    for (let n = 0; n < 2; n++) {
      assert.ok((await local.importCode(code, 'merge')).ok);
      assert.deepEqual(persisted.passTrip, passTrip);
      assert.equal(persisted.tour.active, null);
      assert.deepEqual(persisted.tour.paused?.[id], [first]);
      assert.deepEqual(local.tour.progress(id), [first]);
    }
    assert.equal(requests, 0);
  }
} finally {
  globalThis.fetch = fetchBefore;
}

const order = city.stops.map(s => s.name);
const incoming = await encode({ tour:{ active:{ id:city.id, order, got:[0] } } });
const ahead = game({ passTrip, tour:{ paused:{ [city.id]:order.slice(0, 2) } } });
assert.ok((await ahead.importCode(incoming, 'merge')).ok);
assert.deepEqual(persisted.tour.paused[city.id], order.slice(0, 2));
const busy = game({ tour:{ active:{ id:other.id, got:[0] } } });
assert.ok((await busy.importCode(incoming, 'merge')).ok);
assert.equal(persisted.tour.active.id, other.id);
assert.deepEqual(persisted.tour.paused[city.id], order.slice(0, 1));
const replace = game({ passTrip });
assert.ok((await replace.importCode(incoming, 'replace')).ok);
assert.equal(persisted.tour.active.id, city.id);
assert.equal(persisted.passTrip, undefined);
hooks.deregister();
console.log('[PASS] pending district restore, pass exclusion and imported tour progress');
