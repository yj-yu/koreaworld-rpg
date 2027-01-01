// node --expose-gc scripts/bench-regional-planner.mjs <baseline commit>
// Keep walking and calendar code identical in both runs to isolate the scan.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { projectedX, projectedZ } from '../public/app-ext/regional-transit/planner-walk.js';
import { preparePack } from '../public/phone/transit/catalog.js';
import { calendar, withCalendar } from '../public/phone/transit/calendar.js';

// Append --all for nationwide correctness checks without timing or GC.
const all = process.argv.includes('--all');
const baseline = process.argv[2];
if (!/^[0-9a-f]{7,40}$/i.test(baseline ?? '') || (!all && !global.gc)) {
  throw Error('Run node --expose-gc scripts/bench-regional-planner.mjs <trusted baseline commit hash>');
}
const root = new URL('../', import.meta.url);
const path = 'public/app-ext/regional-transit/planner.js';
const original = execFileSync('git', ['show', baseline + ':' + path], {
  cwd: fileURLToPath(root), encoding: 'utf8'
}).replace(/from '(\.\/[^']+)'/g, (_, name) => "from '" + new URL(name, new URL(path, root)).href + "'");
const { createPlanner: oldPlanner } = await import('data:text/javascript;base64,' + Buffer.from(original).toString('base64'));

function load(id) {
  const raw = JSON.parse(readFileSync(new URL('public/data/regional-transit/' + id + '.json', root)));
  const pack = preparePack(raw, id, (lat, lon) => [projectedX({ lon }), projectedZ({ lat })]);
  if (id.startsWith('osm-')) return pack;
  return withCalendar(pack, calendar('2026-12-22'));
}

function queries({ routes }) {
  // A reproducible mixture of on-line and network-wide destinations,
  // resumed journeys, weekday runs, last buses and the midnight boundary.
  let seed = 4099;
  function draw(size) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return Math.floor(seed * size / 4294967296);
  }
  return Array.from({ length: 96 }, (_, i) => {
    const line = routes[draw(routes.length)].stops;
    const dest = i % 4 ? routes[draw(routes.length)].stops : line;
    const minute = [360, 480, 715, 1040, 1225, 1435][i % 6];
    const options = { maxTransfers: [0, 1, 2, 2, 4][i % 5] };
    if (i % 7 === 0) options.transferArrival = minute - 2;
    return [line[draw(line.length - 1)], dest[1 + draw(dest.length - 1)], minute, options];
  });
}

function memory() {
  global.gc();
  global.gc();
  const { heapUsed, arrayBuffers } = process.memoryUsage();
  return heapUsed + arrayBuffers;
}

function retained(factory, pack) {
  const before = memory();
  const copies = Array.from({ length: 16 }, () => factory(pack));
  const after = memory();
  assert.ok(copies.at(-1).offsets(0).length);
  return Math.round((after - before) / copies.length);
}

function measure(planner, inputs) {
  const start = performance.now();
  for (const args of inputs) planner.plan(...args);
  return performance.now() - start;
}

function compare(pack) {
  const inputs = queries(pack);
  const before = oldPlanner(pack), after = createPlanner(pack);
  for (let i = 0; i < pack.stops.length; i++) {
    assert.deepEqual(after.board(i, 487), before.board(i, 487), pack.id + ': board ' + i);
  }
  const statuses = {};
  for (const args of inputs) {
    const result = after.plan(...args);
    assert.deepEqual(result, before.plan(...args), pack.id + ': ' + JSON.stringify(args));
    statuses[result.status] = (statuses[result.status] || 0) + 1;
  }
  if (all) return inputs.length;
  const old = [], current = [];
  for (let i = 0; i < 9; i++) {
    if (i % 2) old.push(measure(before, inputs));
    current.push(measure(after, inputs));
    if (!(i % 2)) old.push(measure(before, inputs));
  }
  function median(sample) {
    return +sample.sort((a, b) => a - b)[sample.length >> 1].toFixed(3);
  }
  console.log(JSON.stringify({
    area: pack.id, stops: pack.stops.length, statuses,
    batchMs: [median(old), median(current)],
    retainedPlannerBytes: [retained(oldPlanner, pack), retained(createPlanner, pack)]
  }));
}

if (all) {
  const { regions } = JSON.parse(readFileSync(new URL('public/data/regional-transit/index.json', root)));
  let boards = 0, plans = 0;
  for (const { id } of regions) {
    const pack = load(id);
    boards += pack.stops.length;
    plans += compare(pack);
  }
  console.log('Matched baseline', baseline, { regions: regions.length, boards, plans });
} else {
  console.log('Node', process.version, '[baseline, current], median of 9 batches, post-GC heap + buffers before first query');
  for (const id of ['kr-gyeongbuk-bonghwa', 'kr-gangwon-pyeongchang', 'kr-gyeongbuk-andong',
    'kr-jeju-jeju', 'kr-gyeongbuk-daegu']) compare(load(id));
}
