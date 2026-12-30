// Run with node scripts/regional-services/audit-named-lines.mjs.
// Check complex labels on both municipal and OSM routes. A place-only
// label can be requested explicitly even when a nearby village shares it.
// This is a directory audit at service-pack level, not a count of daily trips.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { preparePack } from '../../public/phone/transit/catalog.js';
import { findStops } from '../../public/phone/transit/directory.js';

const root = new URL('../../public/data/regional-transit/', import.meta.url);
const project = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];
const normalize = s => String(s).toLowerCase().replace(/\s+/g, '');
const simple = /^[a-z]?\d{1,5}(?:-\d{1,4})?[a-z]?번?$/;
const totals = { packs: 0, affected: 0, routes: 0, named: 0, labels: 0, calls: 0, boarding: 0, exits: 0, fallbacks: 0 };
const labels = new Map();
for (const file of readdirSync(root)) {
  if (!/^(kr|osm)-.*\.json$/.test(file)) continue;
  const raw = JSON.parse(readFileSync(new URL(file, root)));
  const pack = preparePack(raw, raw.id, project);
  totals.packs++;
  totals.routes += raw.routes.length;
  totals.named += raw.routes.filter(r => !simple.test(normalize(r.name))).length;
  labels.clear();
  for (const route of pack.routes) {
    const q = normalize(route.name);
    if (!q || simple.test(q) || route.departures?.length === 0) continue;
    if (!labels.has(q)) labels.set(q, { board: new Set(), exit: new Set() });
    const group = labels.get(q);
    for (const [i, stop] of route.stops.entries()) {
      if (i) group.exit.add(stop);
      if (i + 1 < route.stops.length) group.board.add(stop);
    }
  }
  if (!labels.size) continue;
  totals.affected++;
  totals.labels += labels.size;
  for (const [q, group] of labels) {
    totals.calls += group.board.size;
    for (const role of ['board', 'exit']) {
      const valid = group[role], origin = pack.stops[valid.values().next().value];
      const search = text => findStops(pack, origin, text, s => s, (s, query) => normalize(s).includes(query), '', role, 480, true);
      const plain = !/\d|[가-힣][~_-][가-힣]|방면$|번$/.test(q);
      const hits = search(plain ? q + '번' : q);
      const context = [pack.id, q, role].join(' ');
      if (plain && role === 'board') {
        const bare = search(q);
        if (bare.some(([, , key]) => key === q)) {
          assert.deepEqual(bare, hits, context);
          totals.fallbacks++;
        }
      }
      assert.ok(hits.length <= 14 && hits.some(([s]) => valid.has(s.index)), context);
      for (const [s] of hits) {
        assert.ok(valid.has(s.index) || normalize(s.id) === q || normalize(s.name) === q, context + ': ' + s.name);
      }
      if (role === 'board') totals.boarding++;
      else totals.exits++;
    }
  }
}
assert.ok(totals.labels > 0, 'no regional packs found');
console.log('Regional named lines', totals);
