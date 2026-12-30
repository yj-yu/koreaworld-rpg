// Run with node tests/regional-train-rebind.mjs. Use real timetable paths
// as track fixtures, replacing run objects as the renderer does on travel.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createQueue, HOLD } from '../public/props-ext/timetable/queue.js';
import { createService } from '../public/props-ext/timetable/service.js';
import { keysNear, decodeTile } from '../public/props-ext/timetable/store.js';

function block() {
  const queue = createQueue();
  const old = { train: 7, t: 500, r: {} };
  const tick = (min, list, free = true) => queue.next(.25, list, {
    min, rate: 1, fast: false, lead: () => 0, free: () => free,
  });
  tick(499, [old]);
  tick(500, [old], false);
  assert.equal(queue.waiting, 1);
  queue.detach();
  return { queue, tick };
}

// Dispatch changes track and direction but keeps the original wait limit.
{
  const { queue, tick } = block();
  const replacement = { train: 7, t: 501, r: {}, dir: -1 };
  const list = [replacement];
  queue.rebind(list);
  assert.equal(tick(500.5, list), null, 'not due on the new approach');
  assert.equal(tick(501, list), replacement);
  assert.equal(queue.waiting, 0, 'the revised entry time must not add a second copy');
  assert.equal(tick(501.5, list), null);
}
{
  const { queue, tick } = block();
  const list = [{ train: 7, t: 501, r: {} }];
  queue.rebind(list);
  assert.equal(tick(500 + HOLD, list), null, 'rebuilding cannot reset the deadline');
}
{
  const { queue, tick } = block();
  const list = [{ train: 8, t: 500, r: {} }, { train: 7, t: 512, r: {} }];
  queue.rebind(list);
  assert.equal(queue.waiting, 0, 'different area or later visit');
  assert.equal(tick(500.25, list), null);
  assert.equal(tick(512, list), list[1], 'the later visit can still arrive');
}

const read = f => JSON.parse(fs.readFileSync(new URL('../public/' + f, import.meta.url)));
const index = read('data/regional-trains.json');
const names = ['부산', '동대구', '대전', '광주송정', '익산', '순천', '목포', '강릉', '여수EXPO', '안동'];
let departures = 0;
for (const name of names) {
  const [, px, pz] = index.stations.find(s => s[0] === name);
  const tiles = keysNear(px, pz).filter(k => index.tiles.includes(k))
    .map(k => decodeTile(read('korea/tt_' + k + '.json')));
  const runs = tiles.flatMap(t => t.ways.map(({ p, D, L }) => ({
    pts: Array.from(D, (_, i) => [p[2 * i], p[2 * i + 1]]), D, L,
  })));
  const service = createService({
    store: { index, near: () => tiles }, day: () => 20790,
    // Use a fixed berth halfway along each test track, without a terrain model.
    sitesOf: rs => rs.map(r => [r, [{ x: px, z: pz, s: r.L / 2 }]]),
  });
  let h = 8;
  function tick(free = false, dt = .25) {
    h += dt / 3600;
    return service.step(dt, { h, px, pz, free: () => free });
  }
  service.setRuns(runs);
  for (let k = 0; k < 400 && !service.list.length; k++) tick();
  assert(service.list.length, name);
  const before = departures;
  for (let round = 0; round < 24; round++) {
    // Occupy the tracks for 100 seconds until the next redraw.
    for (let j = 0; j < 20; j++) tick(false, 5);
    const current = runs.map(r => ({ ...r }));
    service.setRuns(current);
    assert.equal(service.list.length, 0, 'no retired platform passes while loading');
    assert.equal(service.calls.size, 0);
    for (let j = 0; j < 400; j++) {
      const order = tick(true);
      if (order) {
        assert(current.includes(order.r), name + ' must dispatch on the active track');
        assert(service.list.some(p => p.train === order.train && p.r === order.r && p.dir === order.dir));
        departures++;
      }
      if (service.list.length) break;
    }
    assert(service.list.length, name + ' rebuild completed');
  }
  assert(departures > before, name + ' must not silently drop all waiting trains');
}
console.log('Regional railway rebuilds', { stations: names.length, departures });
