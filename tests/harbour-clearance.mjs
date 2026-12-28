// node tests/harbour-clearance.mjs [--require-terrain]
// The terrain pass needs rendered tiles or network access. Offline rendering
// has a separate cover cache and must run in a separate process.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { PORTS } from '../public/harbours/ports.js';
import { LANES } from '../public/harbours/lanes.js';
import { survey, samples, dimensions, surveyHarbour } from '../scripts/lib/harbour-survey.mjs';
import { turnClear } from '../scripts/lib/harbour-turn.mjs';

const beach = (a, b) => (x, z) => x !== a || z !== b;
assert.ok(!turnClear(2, 1, 23, 5.5, beach(30, 0)), 'A pixel edge reaches inside the turning circle');
assert.ok(turnClear(0, 0, 23, 5.5, beach(30, 0)));
assert.ok(!turnClear(-2, -1, 23, 5.5, beach(-30, 0)));
assert.ok(turnClear(0, 0, 23, 5.5, beach(30, 20)), 'Ignore the corners of the bounding square');
assert.ok(!turnClear(0, 0, 174, 21, beach(180, 0)), 'A long ship sweeps more than its centreline');
assert.ok(turnClear(0, 0, 174, 21, beach(190, 0)));

const route = { T: .6, at: t => ({ x: 0, z: t === .25 ? 20 : 0, out: 0, back: 0 }) };
const hit = survey(route, [[0, 0]], (x, z) => z ? 3 : 8);
assert.equal(hit.probes, 8, 'Check both headings and include the non-integral endpoint');
assert.equal(hit.dock, 2);
assert.equal(hit.contacts, 4, 'Re-entering a quay pixel counts as ground contact');
assert.equal(hit.first.time, .5);
const reverse = { T: 1, at: t => ({ x: 0, z: 0, out: 0, back: t * Math.PI / 2 }) };
assert.ok(survey(reverse, [[10, 0]], x => x > 9 ? 8 : 3).contacts > 0);
assert.throws(() => survey(route, [[0, 0]], () => -1), /Missing/);
assert.deepEqual(Object.keys(LANES).sort(), Object.keys(PORTS).sort());
// Centres of the first sand pixels reached while manoeuvring in eb26398b63.
// These keep the regression runnable without fetching a terrain tile in CI.
// Jangbong is dry in both modes. The two Jeju cruise ports failed offline,
// and the remaining three ports failed with online sea polygons.
const sand = {
  jangbong: [-52320, 3910],
  yeondo: [72770, 345430],
  cbusan: [185570, 275940],
  cincheon: [-32040, 24780],
  cseogwipo: [-44830, 481490],
  cjeju: [-38140, 448020],
};
for (const [id, port] of Object.entries(PORTS)) {
  const [l, w] = dimensions(port);
  const offsets = [...samples(l, w)];
  assert.ok(offsets.some(([a, b]) => a === l && b === w));
  assert.ok(offsets.some(([a, b]) => !a && !b));
  const [x, z] = LANES[id].path;
  if (sand[id]) assert.ok(turnClear(x, z, l, w, beach(...sand[id])), id + ': turns over a known sand cell');
  const across = Math.abs((x - port.at[0]) * Math.cos(LANES[id].f) - (z - port.at[1]) * Math.sin(LANES[id].f));
  assert.ok(Math.abs(across - LANES[id].off) < .2, id + ': pivot does not match sideways travel');
}
console.log('Harbour sweep geometry passed');

if (process.argv.includes('--require-terrain')) {
  const offline = process.argv.includes('--offline');
  if (!offline) execFileSync(process.execPath, [import.meta.filename, '--require-terrain', '--offline'], { stdio: 'inherit' });
  const { renderTerrain } = await import('../scripts/lib/render-terrain.mjs');
  const terrain = await renderTerrain({ offline });
  const { checkLanding } = await import('./helpers/cruise-landing.mjs');
  await checkLanding(terrain);
  const reports = [];
  for (const id of Object.keys(PORTS)) reports.push(await surveyHarbour(id, terrain));
  console.table(reports, ['id', 'clear', 'probes', 'dock', 'contacts']);
  const sum = key => reports.reduce((n, r) => n + r[key], 0);
  console.log(offline ? 'Offline' : 'Online', sum('probes'), 'probes,', sum('dock'), 'fixed quay contacts,', sum('contacts'), 'underway');
  assert.deepEqual(reports.filter(r => !r.clear || r.contacts), []);
  process.exit(0);
}
