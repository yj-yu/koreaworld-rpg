// node scripts/bench-regional-line-search.mjs <trusted baseline commit>
// Compare the two directory implementations with the same data and calendar.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { preparePack } from '../public/phone/transit/catalog.js';
import { calendar, withCalendar } from '../public/phone/transit/calendar.js';
import { findStops } from '../public/phone/transit/directory.js';

const base = process.argv[2];
if (!/^[0-9a-f]{7,40}$/i.test(base ?? '')) throw new Error('Expected a trusted baseline commit hash');
const root = new URL('../', import.meta.url);
const modulePath = 'public/phone/transit/directory.js';
const original = execFileSync('git', ['-c', 'gc.auto=0', '-c', 'maintenance.auto=false', 'show', base + ':' + modulePath], {
  cwd: fileURLToPath(root), encoding: 'utf8'
}).replace(/from '(\.\.?\/[^']+)'/g, (_, name) => "from '" + new URL(name, new URL(modulePath, root)).href + "'");
const { findStops: previous } = await import('data:text/javascript;base64,' + Buffer.from(original).toString('base64'));
const load = id => JSON.parse(readFileSync(new URL('public/data/regional-transit/' + id + '.json', root)));
const dates = calendar('2026-12-22');
const project = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];
const match = (name, q) => name.toLowerCase().replace(/\s+/g, '').includes(q);
const identity = value => value;
const measurements = [previous, findStops].map(search => ({ search, misses: 0, empty: 0, elapsed: [] }));
let areas = 0, queries = 0;

for (const { id } of load('index').regions) {
  const area = preparePack(load(id), id, project);
  const pack = id.startsWith('kr-') ? withCalendar(area, dates) : area;
  // Take at most five distinct numbered lines per area in feed order.
  // Include every branch with that number, excluding alighting-only bays.
  const lines = new Map();
  for (const { name, stops, departures } of pack.routes) {
    if (!/^\d{2,4}(?:-\d+)?$/.test(name) || departures?.length === 0) continue;
    if (!lines.has(name)) {
      if (lines.size >= 5) continue;
      lines.set(name, new Set());
    }
    for (let i = 0; i + 1 < stops.length; i++) lines.get(name).add(stops[i]);
  }
  if (!lines.size) continue;
  areas++;
  queries += lines.size;
  const probes = [...lines].map(([name, indices]) => ({
    indices, args: [pack, pack.stops[indices.values().next().value], name, identity, match, '', 'board', 480]
  }));
  for (const m of measurements) {
    for (const { args, indices } of probes) {
      const hits = m.search(...args);
      assert.ok(hits.length <= 14);
      if (!hits.length) m.empty++;
      if (!hits.some(([stop]) => indices.has(stop.index))) m.misses++;
    }
  }
  // Alternate execution order. Exclude index construction and file reads.
  for (let i = 0; i < 7; i++) {
    for (const k of [i % 2, 1 - i % 2]) {
      const m = measurements[k], start = performance.now();
      for (const { args } of probes) m.search(...args);
      m.elapsed[i] = (m.elapsed[i] || 0) + performance.now() - start;
    }
  }
}
const summarize = ({ misses, empty, elapsed }) => ({
  misses, empty, medianBatchMs: +elapsed.sort((a, b) => a - b)[3].toFixed(2)
});
console.log({ areas, queries, before: summarize(measurements[0]), after: summarize(measurements[1]) });
assert.ok(queries > 0);
assert.equal(measurements[1].misses, 0);
